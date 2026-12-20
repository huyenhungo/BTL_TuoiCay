import pg from 'pg'

// Lỗi mạng tạm thời giữa server và Supabase (kết nối rảnh bị cổng pooler hoặc mạng ngắt).
const TRANSIENT = /Connection terminated|ECONNRESET|ETIMEDOUT|EPIPE|ECONNREFUSED|terminating connection|timeout exceeded when trying to connect/i
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Bọc client để dùng chung cho PostgreSQL thật (Supabase) và bản giả lập dùng khi kiểm thử.
export function wrapClient(client, { retries = 0 } = {}) {
  return {
    async query(text, params = []) {
      for (let attempt = 0; ; attempt += 1) {
        try {
          const result = await client.query(text, params)
          return { rows: result.rows, rowCount: result.rowCount ?? result.affectedRows ?? result.rows.length }
        } catch (error) {
          const transient = TRANSIENT.test(`${error?.message ?? ''} ${error?.code ?? ''}`)
          if (!transient || attempt >= retries) throw error
          await sleep(300 * (attempt + 1))   // kết nối hỏng đã bị bỏ, lần sau pool tự mở kết nối mới
        }
      }
    },
    async end() {
      if (client.end) await client.end()
      else if (client.close) await client.close()
    },
  }
}

export function createPgDb(connectionString, { ssl = true } = {}) {
  const pool = new pg.Pool({
    connectionString,
    ssl: ssl ? { rejectUnauthorized: false } : false,
    max: 5,
    idleTimeoutMillis: 10000,        // bỏ kết nối rảnh sớm, trước khi Supabase hoặc mạng tự cắt
    connectionTimeoutMillis: 10000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  })
  pool.on('error', error => console.error('Database (kết nối rảnh bị ngắt, sẽ tự mở lại):', error.message))
  return wrapClient(pool, { retries: 2 })
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id serial PRIMARY KEY,
     username text UNIQUE NOT NULL,
     password_hash text NOT NULL,
     role text NOT NULL CHECK (role IN ('admin', 'user')),
     active boolean NOT NULL DEFAULT true,
     created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id text PRIMARY KEY,
     user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS devices (
     device_id text PRIMARY KEY,
     name text NOT NULL,
     status text NOT NULL DEFAULT 'offline',
     last_seen timestamptz,
     wifi_ssid text,
     mode text NOT NULL DEFAULT 'MANUAL',
     soil_low integer NOT NULL DEFAULT 30,
     soil_high integer NOT NULL DEFAULT 60,
     auto_power integer NOT NULL DEFAULT 80,
     temp_max integer NOT NULL DEFAULT 35,
     created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS readings (
     id bigserial PRIMARY KEY,
     device_id text NOT NULL REFERENCES devices(device_id),
     soil integer,
     soil_raw integer,
     temp real,
     pwm integer NOT NULL,
     recorded_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS readings_by_device_time ON readings (device_id, recorded_at)`,
  `CREATE TABLE IF NOT EXISTS pump_commands (
     cmd_id text PRIMARY KEY,
     device_id text NOT NULL REFERENCES devices(device_id),
     user_id integer REFERENCES users(id) ON DELETE SET NULL,
     pwm integer NOT NULL,
     led integer NOT NULL,
     source text NOT NULL,
     status text NOT NULL DEFAULT 'pending',
     detail text,
     created_at timestamptz NOT NULL DEFAULT now(),
     resolved_at timestamptz)`,
  `CREATE INDEX IF NOT EXISTS pump_commands_by_device_time ON pump_commands (device_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS wifi_requests (
     cmd_id text PRIMARY KEY,
     device_id text NOT NULL REFERENCES devices(device_id),
     user_id integer REFERENCES users(id) ON DELETE SET NULL,
     ssid text NOT NULL,
     status text NOT NULL DEFAULT 'pending',
     detail text,
     created_at timestamptz NOT NULL DEFAULT now(),
     resolved_at timestamptz)`,
  // Supabase mở API công khai cho bảng trong schema public. Bật RLS và không tạo policy nào
  // để chỉ backend (kết nối trực tiếp bằng tài khoản postgres) mới đọc ghi được.
  ...['users', 'sessions', 'devices', 'readings', 'pump_commands', 'wifi_requests']
    .map(table => `ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`),
]

export async function migrate(db) {
  for (const statement of SCHEMA) await db.query(statement)
}

const iso = value => (value instanceof Date ? value.toISOString() : value)
const user = row => row && ({ id: row.id, username: row.username, role: row.role, active: row.active, createdAt: iso(row.created_at) })

export function createRepo(db) {
  return {
    // ---- tài khoản và phiên đăng nhập ----
    async countUsers() {
      return (await db.query('SELECT count(*)::int AS n FROM users')).rows[0].n
    },
    async findUserForLogin(username) {
      const { rows } = await db.query('SELECT id, username, password_hash, role, active FROM users WHERE username = $1', [username])
      return rows[0] ?? null
    },
    async createUser(username, passwordHash, role) {
      const { rows } = await db.query(
        `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING RETURNING id, username, role, active, created_at`,
        [username, passwordHash, role])
      return user(rows[0]) ?? null
    },
    async listUsers() {
      const { rows } = await db.query('SELECT id, username, role, active, created_at FROM users ORDER BY id')
      return rows.map(user)
    },
    async updateUser(id, { role, active, passwordHash }) {
      const { rows } = await db.query(
        `UPDATE users SET role = COALESCE($2, role), active = COALESCE($3, active),
                password_hash = COALESCE($4, password_hash)
         WHERE id = $1 RETURNING id, username, role, active, created_at`,
        [id, role ?? null, active ?? null, passwordHash ?? null])
      return user(rows[0]) ?? null
    },
    async deleteUser(id) {
      const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [id])
      return rowCount > 0
    },
    async countActiveAdmins() {
      return (await db.query("SELECT count(*)::int AS n FROM users WHERE role = 'admin' AND active")).rows[0].n
    },
    async createSession(idHash, userId, expiresAt) {
      await db.query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3::timestamptz)',
        [idHash, userId, expiresAt.toISOString()])
    },
    async findSessionUser(idHash) {
      const { rows } = await db.query(
        `SELECT u.id, u.username, u.role, u.active, u.created_at FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.id = $1 AND s.expires_at > now()`, [idHash])
      return user(rows[0]) ?? null
    },
    async deleteSession(idHash) {
      await db.query('DELETE FROM sessions WHERE id = $1', [idHash])
    },
    async deleteUserSessions(userId) {
      await db.query('DELETE FROM sessions WHERE user_id = $1', [userId])
    },
    async purgeOld() {
      await db.query('DELETE FROM sessions WHERE expires_at < now()')
      await db.query("DELETE FROM readings WHERE recorded_at < now() - interval '90 days'")
      await db.query("DELETE FROM pump_commands WHERE created_at < now() - interval '90 days'")
    },

    // ---- thiết bị ----
    async listDevices() {
      return (await db.query('SELECT * FROM devices ORDER BY created_at, device_id')).rows
    },
    async createDevice(deviceId, name) {
      const { rows } = await db.query(
        `INSERT INTO devices (device_id, name) VALUES ($1, $2)
         ON CONFLICT (device_id) DO NOTHING RETURNING *`, [deviceId, name])
      return rows[0] ?? null
    },
    async saveSettings(deviceId, s) {
      await db.query(
        `UPDATE devices SET mode = $2, soil_low = $3, soil_high = $4, auto_power = $5, temp_max = $6
         WHERE device_id = $1`, [deviceId, s.mode, s.soilLow, s.soilHigh, s.autoPower, s.tempMax])
    },
    async setDeviceStatus(deviceId, status, lastSeen) {
      await db.query(
        'UPDATE devices SET status = $2, last_seen = COALESCE($3::timestamptz, last_seen) WHERE device_id = $1',
        [deviceId, status, lastSeen ? new Date(lastSeen).toISOString() : null])
    },
    async setWifiSsid(deviceId, ssid) {
      await db.query('UPDATE devices SET wifi_ssid = $2 WHERE device_id = $1', [deviceId, ssid])
    },

    // ---- số đo (R5: luôn kèm thời gian và mã thiết bị) ----
    async insertReading(deviceId, r, at) {
      await db.query(
        'INSERT INTO readings (device_id, soil, soil_raw, temp, pwm, recorded_at) VALUES ($1, $2, $3, $4, $5, $6::timestamptz)',
        [deviceId, r.soil, r.raw, r.temp, r.pwm, new Date(at).toISOString()])
    },
    async recentReadings(deviceId, limit = 60) {
      const { rows } = await db.query(
        `SELECT recorded_at, soil, soil_raw, temp, pwm FROM readings
         WHERE device_id = $1 ORDER BY recorded_at DESC, id DESC LIMIT $2`, [deviceId, limit])
      return rows.map(row => ({ time: iso(row.recorded_at), soil: row.soil, raw: row.soil_raw, temp: row.temp, pwm: row.pwm }))
    },
    // R6: thấp nhất, cao nhất, trung bình theo giờ hoặc ngày (giờ Việt Nam).
    async stats(deviceId, from, to, bucket) {
      const { rows } = await db.query(
        `SELECT to_char(date_trunc($4, recorded_at AT TIME ZONE 'Asia/Ho_Chi_Minh'), 'YYYY-MM-DD"T"HH24:MI:SS') AS t,
                min(soil) AS soil_min, max(soil) AS soil_max, round(avg(soil)::numeric, 1)::float AS soil_avg,
                min(temp) AS temp_min, max(temp) AS temp_max, round(avg(temp)::numeric, 1)::float AS temp_avg,
                count(*)::int AS samples
         FROM readings
         WHERE device_id = $1 AND recorded_at >= $2::timestamptz AND recorded_at < $3::timestamptz
         GROUP BY 1 ORDER BY 1`,
        [deviceId, from.toISOString(), to.toISOString(), bucket])
      return rows.map(row => ({
        t: row.t, soilMin: row.soil_min, soilMax: row.soil_max, soilAvg: row.soil_avg,
        tempMin: row.temp_min, tempMax: row.temp_max, tempAvg: row.temp_avg, samples: row.samples,
      }))
    },
    // Số lần bơm và tổng thời gian bơm mỗi ngày, tính từ bảng lệnh.
    async pumpDaily(deviceId, from, to) {
      const { rows } = await db.query(
        `SELECT to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day,
                count(*) FILTER (WHERE coalesce(prev_pwm, 0) = 0)::int AS starts,
                round(sum(least(extract(epoch FROM (next_at - created_at)), 60))::numeric)::int AS seconds
         FROM (SELECT created_at, pwm, status,
                      lag(pwm) OVER w AS prev_pwm, lead(created_at) OVER w AS next_at
               FROM pump_commands
               WHERE device_id = $1 AND created_at >= $2::timestamptz AND created_at < $3::timestamptz
                     AND status <> 'failed'
               WINDOW w AS (ORDER BY created_at)) c
         WHERE pwm > 0
         GROUP BY 1 ORDER BY 1`, [deviceId, from.toISOString(), to.toISOString()])
      return rows.map(row => ({ day: row.day, starts: row.starts, seconds: row.seconds ?? 0 }))
    },

    // ---- lệnh bơm (R4) ----
    async insertCommand(c) {
      await db.query(
        `INSERT INTO pump_commands (cmd_id, device_id, user_id, pwm, led, source, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::timestamptz)`,
        [c.cmdId, c.deviceId, c.userId ?? null, c.pwm, c.led, c.source, new Date(c.createdAt).toISOString()])
    },
    async resolveCommand(cmdId, status, detail) {
      await db.query(
        'UPDATE pump_commands SET status = $2, detail = $3, resolved_at = now() WHERE cmd_id = $1',
        [cmdId, status, detail ?? null])
    },
    async recentCommands(deviceId, limit = 30) {
      const { rows } = await db.query(
        `SELECT c.cmd_id, c.pwm, c.led, c.source, c.status, c.detail, c.created_at, u.username
         FROM pump_commands c LEFT JOIN users u ON u.id = c.user_id
         WHERE c.device_id = $1 ORDER BY c.created_at DESC LIMIT $2`, [deviceId, limit])
      return rows.map(row => ({
        cmdId: row.cmd_id, pwm: row.pwm, led: row.led, source: row.source, status: row.status,
        detail: row.detail, time: iso(row.created_at), by: row.username,
      }))
    },

    // ---- đổi Wi-Fi (R7). Không bao giờ lưu mật khẩu Wi-Fi. ----
    async insertWifi(w) {
      await db.query(
        'INSERT INTO wifi_requests (cmd_id, device_id, user_id, ssid, created_at) VALUES ($1, $2, $3, $4, $5::timestamptz)',
        [w.cmdId, w.deviceId, w.userId ?? null, w.ssid, new Date(w.createdAt).toISOString()])
    },
    async resolveWifi(cmdId, status, detail) {
      await db.query(
        'UPDATE wifi_requests SET status = $2, detail = $3, resolved_at = now() WHERE cmd_id = $1',
        [cmdId, status, detail ?? null])
    },
    async recentWifi(deviceId, limit = 10) {
      const { rows } = await db.query(
        `SELECT w.cmd_id, w.ssid, w.status, w.detail, w.created_at, u.username
         FROM wifi_requests w LEFT JOIN users u ON u.id = w.user_id
         WHERE w.device_id = $1 ORDER BY w.created_at DESC LIMIT $2`, [deviceId, limit])
      return rows.map(row => ({
        cmdId: row.cmd_id, ssid: row.ssid, status: row.status, detail: row.detail,
        time: iso(row.created_at), by: row.username,
      }))
    },
  }
}
