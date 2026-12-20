import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { connect } from 'mqtt'
import {
  LoginLimiter, SESSION_HOURS, USERNAME_PATTERN, checkLogin, hashPassword, newSessionId,
  parseCookies, sessionCookie, sessionHash, validPassword,
} from './auth.js'
import { DeviceRuntime, settingsFromRow } from './device.js'
import { createRepo, migrate } from './db.js'

const STATIC = {
  '/login': ['login.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/login.js': ['login.js', 'text/javascript; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
}
const DEVICE_ID = /^[a-z0-9-]{1,20}$/
const SECURITY_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
}

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function startServer(config, { db, mqttUrl = config.mqtt.url, log = console } = {}) {
  await migrate(db)
  const repo = createRepo(db)
  const root = config.topicRoot
  const files = Object.fromEntries(Object.entries(STATIC).map(([path, [name, type]]) => [
    path, { body: readFileSync(new URL(`../web/${name}`, import.meta.url)), type }]))
  const index = readFileSync(new URL('../web/index.html', import.meta.url))
  const limiter = new LoginLimiter()
  const clients = new Set()

  // ---- thiết bị ----
  const runtimes = new Map()
  let mqtt
  const publishFor = id => (sub, payload, qos) => {
    if (mqtt?.connected) mqtt.publish(`${root}/${id}/${sub}`, JSON.stringify(payload), { qos, retain: false })
  }
  const statusOf = runtime => runtime.status()
  const broadcast = runtime => {
    const data = `event: status\ndata: ${JSON.stringify(statusOf(runtime))}\n\n`
    for (const client of clients) client.res.write(data)
  }
  const addRuntime = row => {
    const runtime = new DeviceRuntime({ row, repo, publish: publishFor(row.device_id), onChange: broadcast, log })
    runtime.setBroker(Boolean(mqtt?.connected && subscribed))
    runtimes.set(row.device_id, runtime)
    return runtime
  }
  let subscribed = false

  for (const row of await repo.listDevices()) addRuntime(row)
  if (runtimes.size === 0 && config.seedDevice) {
    const row = await repo.createDevice(config.seedDevice.id, config.seedDevice.name)
    if (row) addRuntime(row)
  }
  const firstDevice = () => runtimes.keys().next().value

  // ---- MQTT ----
  mqtt = connect(mqttUrl, {
    username: config.mqtt.user,
    password: config.mqtt.password,
    clean: true,
    reconnectPeriod: 3000,
    resubscribe: false,   // tự đăng ký lại trong sự kiện connect để biết chắc broker đã nhận
    queueQoSZero: false,
    ...(config.mqtt.caFile ? { ca: readFileSync(config.mqtt.caFile) } : {}),
  })
  mqtt.on('connect', () => {
    const topics = ['sensor', 'pump/state', 'wifi/result', 'status'].map(sub => `${root}/+/${sub}`)
    mqtt.subscribe(topics, { qos: 1 }, (error, grants) => {
      subscribed = !error && grants?.length === topics.length && grants.every(grant => grant.qos <= 2)
      for (const runtime of runtimes.values()) runtime.setBroker(Boolean(subscribed && mqtt.connected))
      if (!subscribed) log.error('MQTT từ chối đăng ký topic.', error?.message ?? '')
    })
  })
  mqtt.on('close', () => {
    subscribed = false
    for (const runtime of runtimes.values()) runtime.setBroker(false)
  })
  mqtt.on('error', error => log.error('MQTT:', error.message))
  mqtt.on('message', (topic, payload) => {
    if (!topic.startsWith(`${root}/`)) return
    const [id, ...rest] = topic.slice(root.length + 1).split('/')
    const runtime = runtimes.get(id)
    if (!runtime) return
    try {
      switch (rest.join('/')) {
        case 'sensor': runtime.onSensor(payload); break
        case 'pump/state': runtime.onPumpState(payload); break
        case 'wifi/result': runtime.onWifiResult(payload); break
        case 'status': runtime.onStatus(payload); break
      }
    } catch (error) {
      runtime.irrigation.disconnectDevice()
      log.error('Xử lý bản tin MQTT:', error.message)
    }
  })

  const tick = setInterval(() => { for (const runtime of runtimes.values()) runtime.tick() }, 1000)
  const heartbeat = setInterval(() => { for (const client of clients) client.res.write(': ping\n\n') }, 15000)
  const purge = setInterval(() => repo.purgeOld().catch(error => log.error('Dọn dữ liệu:', error.message)), 3600000)
  repo.purgeOld().catch(() => {})
  for (const timer of [tick, heartbeat, purge]) timer.unref()

  // ---- HTTP ----
  const send = (res, status, body, type = 'application/json; charset=utf-8', headers = {}) => {
    res.writeHead(status, { 'Content-Type': type, ...headers })
    res.end(body)
  }
  const json = (res, status, value, headers) => send(res, status, JSON.stringify(value), undefined, headers)

  async function readJson(req) {
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) throw new HttpError(415, 'Yêu cầu dữ liệu JSON.')
    const chunks = []
    let length = 0
    for await (const chunk of req) {
      length += chunk.length
      if (length > 4096) throw new HttpError(413, 'Dữ liệu vượt quá giới hạn.')
      chunks.push(chunk)
    }
    try {
      const value = JSON.parse(Buffer.concat(chunks).toString())
      if (!value || typeof value !== 'object') throw new Error()
      return value
    } catch {
      throw new HttpError(400, 'Dữ liệu JSON không hợp lệ.')
    }
  }

  const clientKey = req => (config.trustProxy
    ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() : '') || req.socket.remoteAddress || 'unknown'

  async function authenticate(req) {
    const sid = parseCookies(req.headers.cookie).sid
    if (!sid || !/^[a-f0-9]{64}$/.test(sid)) return null
    const hash = sessionHash(sid)
    const user = await repo.findSessionUser(hash)
    return user?.active ? { user, hash } : null
  }

  const needAdmin = auth => {
    if (auth.user.role !== 'admin') throw new HttpError(403, 'Chỉ quản trị viên mới được thay đổi.')
  }
  const pick = (url, body) => {
    const id = body?.device ?? url.searchParams.get('device') ?? firstDevice()
    const runtime = runtimes.get(id)
    if (!runtime) throw new HttpError(404, 'Không tìm thấy thiết bị.')
    return runtime
  }

  function closeClients(predicate) {
    for (const client of clients) {
      if (predicate(client)) {
        client.res.end()
        clients.delete(client)
      }
    }
  }

  async function login(req, res) {
    const key = clientKey(req)
    if (limiter.blocked(key)) throw new HttpError(429, 'Đăng nhập sai quá nhiều lần. Thử lại sau 5 phút.')
    const body = await readJson(req)
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const user = username && password.length <= 100 ? await checkLogin(repo, username, password) : null
    if (!user) {
      limiter.fail(key)
      throw new HttpError(401, 'Sai tên đăng nhập hoặc mật khẩu.')
    }
    limiter.clear(key)
    const sid = newSessionId()
    await repo.createSession(sessionHash(sid), user.id, new Date(Date.now() + SESSION_HOURS * 3600000))
    json(res, 200, { user }, { 'Set-Cookie': sessionCookie(sid, { secure: config.secureCookie, maxAgeSeconds: SESSION_HOURS * 3600 }) })
  }

  async function stats(url, runtime) {
    const range = url.searchParams.get('range') ?? '24h'
    if (!['24h', '7d'].includes(range)) throw new HttpError(400, 'Khoảng xem chỉ nhận 24h hoặc 7d.')
    const to = new Date()
    const from = new Date(to.getTime() - (range === '7d' ? 7 * 24 : 24) * 3600000)
    const bucket = range === '7d' ? 'day' : 'hour'
    const [rows, pump] = await Promise.all([
      repo.stats(runtime.id, from, to, bucket),
      repo.pumpDaily(runtime.id, from, to),
    ])
    const total = rows.reduce((sum, row) => sum + row.samples, 0)
    const weighted = key => {
      const items = rows.filter(row => row[key] !== null)
      const n = items.reduce((sum, row) => sum + row.samples, 0)
      return n ? Math.round(items.reduce((sum, row) => sum + row[key] * row.samples, 0) / n * 10) / 10 : null
    }
    const extreme = (key, fn) => {
      const values = rows.map(row => row[key]).filter(value => value !== null)
      return values.length ? fn(...values) : null
    }
    return {
      deviceId: runtime.id, range, bucket, from: from.toISOString(), to: to.toISOString(), rows, pump,
      summary: {
        samples: total,
        soilMin: extreme('soilMin', Math.min), soilMax: extreme('soilMax', Math.max), soilAvg: weighted('soilAvg'),
        tempMin: extreme('tempMin', Math.min), tempMax: extreme('tempMax', Math.max), tempAvg: weighted('tempAvg'),
      },
    }
  }

  async function api(req, res, url) {
    const { pathname: path } = url
    const method = req.method

    if (method === 'POST' && path === '/api/login') return login(req, res)
    const auth = await authenticate(req)
    if (!auth) throw new HttpError(401, 'Cần đăng nhập.')
    const { user } = auth

    if (method === 'GET' && path === '/api/me') return json(res, 200, { user })
    if (method === 'POST' && path === '/api/logout') {
      await repo.deleteSession(auth.hash)
      closeClients(client => client.hash === auth.hash)
      return json(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie('', { secure: config.secureCookie, maxAgeSeconds: 0 }) })
    }
    if (method === 'GET' && path === '/api/devices') {
      return json(res, 200, { devices: [...runtimes.values()].map(statusOf), default: firstDevice() })
    }
    if (method === 'GET' && path === '/api/status') return json(res, 200, statusOf(pick(url)))
    if (method === 'GET' && path === '/api/history') {
      const runtime = pick(url)
      const [readings, commands] = await Promise.all([repo.recentReadings(runtime.id), repo.recentCommands(runtime.id)])
      return json(res, 200, { readings, commands })
    }
    if (method === 'GET' && path === '/api/stats') return json(res, 200, await stats(url, pick(url)))

    if (method === 'GET' && path === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
      })
      res.write('retry: 3000\n\n')
      for (const runtime of runtimes.values()) res.write(`event: status\ndata: ${JSON.stringify(statusOf(runtime))}\n\n`)
      const client = { res, userId: user.id, hash: auth.hash }
      clients.add(client)
      req.on('close', () => clients.delete(client))
      return undefined
    }

    // ---- từ đây chỉ quản trị viên ----
    if (method === 'PUT' && path === '/api/pump') {
      needAdmin(auth)
      const body = await readJson(req)
      const runtime = pick(url, body)
      if (!Number.isInteger(body.power) || body.power < 0 || body.power > 100) throw new HttpError(400, 'PWM phải là số nguyên từ 0 đến 100.')
      const error = runtime.setManual(body.power, user.id)
      if (error) throw new HttpError(409, error)
      return json(res, 202, statusOf(runtime))
    }
    if (method === 'PUT' && path === '/api/settings') {
      needAdmin(auth)
      const body = await readJson(req)
      const runtime = pick(url, body)
      const result = runtime.saveSettings(body)
      if (result.error) throw new HttpError(400, result.error)
      return json(res, 200, statusOf(runtime))
    }
    if (method === 'POST' && path === '/api/devices') {
      needAdmin(auth)
      const body = await readJson(req)
      if (typeof body.deviceId !== 'string' || !DEVICE_ID.test(body.deviceId) ||
          typeof body.name !== 'string' || !body.name.trim() || body.name.length > 60) {
        throw new HttpError(400, 'Mã thiết bị gồm chữ thường, số, gạch ngang (tối đa 20 ký tự) và phải có tên.')
      }
      const row = await repo.createDevice(body.deviceId, body.name.trim())
      if (!row) throw new HttpError(409, 'Mã thiết bị đã tồn tại.')
      addRuntime(row)
      const topics = ['sensor', 'pump/set', 'pump/state', 'wifi/set', 'wifi/result', 'status'].map(sub => `${root}/${row.device_id}/${sub}`)
      return json(res, 201, { deviceId: row.device_id, topics })
    }
    if (method === 'POST' && /^\/api\/devices\/[a-z0-9-]{1,20}\/wifi$/.test(path)) {
      needAdmin(auth)
      const runtime = runtimes.get(path.split('/')[3])
      if (!runtime) throw new HttpError(404, 'Không tìm thấy thiết bị.')
      const body = await readJson(req)
      const { ssid, pass } = body
      if (typeof ssid !== 'string' || ssid.length < 1 || ssid.length > 32 || /[\u0000-\u001f]/.test(ssid) ||
          typeof pass !== 'string' || !(pass === '' || (pass.length >= 8 && pass.length <= 63))) {
        throw new HttpError(400, 'Tên Wi-Fi 1 đến 32 ký tự. Mật khẩu 8 đến 63 ký tự (để trống nếu mạng không có mật khẩu).')
      }
      const result = runtime.requestWifi(ssid, pass, user.id)
      if (result.error) throw new HttpError(409, result.error)
      return json(res, 202, { cmdId: result.cmdId, status: 'pending' })
    }
    if (method === 'GET' && path === '/api/wifi-requests') {
      needAdmin(auth)
      return json(res, 200, { requests: await repo.recentWifi(pick(url).id) })
    }
    if (method === 'GET' && path === '/api/users') {
      needAdmin(auth)
      return json(res, 200, { users: await repo.listUsers() })
    }
    if (method === 'POST' && path === '/api/users') {
      needAdmin(auth)
      const body = await readJson(req)
      const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
      if (!USERNAME_PATTERN.test(username)) throw new HttpError(400, 'Tên đăng nhập gồm 3 đến 32 ký tự: chữ thường, số, . _ -')
      if (!validPassword(body.password)) throw new HttpError(400, 'Mật khẩu phải từ 8 ký tự.')
      if (!['admin', 'user'].includes(body.role)) throw new HttpError(400, 'Vai trò chỉ nhận admin hoặc user.')
      const created = await repo.createUser(username, await hashPassword(body.password), body.role)
      if (!created) throw new HttpError(409, 'Tên đăng nhập đã tồn tại.')
      return json(res, 201, { user: created })
    }
    const match = path.match(/^\/api\/users\/(\d{1,9})$/)
    if (method === 'PATCH' && match) {
      needAdmin(auth)
      const id = Number(match[1])
      const body = await readJson(req)
      const changes = {}
      if (body.role !== undefined) {
        if (!['admin', 'user'].includes(body.role)) throw new HttpError(400, 'Vai trò chỉ nhận admin hoặc user.')
        changes.role = body.role
      }
      if (body.active !== undefined) {
        if (typeof body.active !== 'boolean') throw new HttpError(400, 'active phải là true hoặc false.')
        changes.active = body.active
      }
      if (body.password !== undefined) {
        if (!validPassword(body.password)) throw new HttpError(400, 'Mật khẩu phải từ 8 ký tự.')
        changes.passwordHash = await hashPassword(body.password)
      }
      const losesAdmin = (changes.role === 'user' || changes.active === false)
      if (losesAdmin && id === user.id) throw new HttpError(409, 'Không thể tự hạ quyền hoặc khoá chính mình.')
      if (losesAdmin && (await repo.countActiveAdmins()) <= 1 && (await repo.listUsers()).find(u => u.id === id)?.role === 'admin') {
        throw new HttpError(409, 'Phải còn ít nhất một quản trị viên đang hoạt động.')
      }
      const updated = await repo.updateUser(id, changes)
      if (!updated) throw new HttpError(404, 'Không tìm thấy tài khoản.')
      if (changes.active === false || changes.passwordHash || changes.role) {
        await repo.deleteUserSessions(id)
        closeClients(client => client.userId === id)
      }
      return json(res, 200, { user: updated })
    }
    throw new HttpError(404, 'Không tìm thấy đường dẫn.')
  }

  const server = createServer(async (req, res) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value)
    try {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const { pathname: path } = url
      if (req.method === 'GET' && path === '/healthz') {
        return json(res, mqtt.connected && subscribed ? 200 : 503, { broker: Boolean(mqtt.connected && subscribed) })
      }
      if (req.method === 'GET' && path === '/favicon.ico') return send(res, 204, '', 'text/plain')
      if (req.method === 'GET' && files[path]) {
        if (path === '/login' && await authenticate(req)) return send(res, 302, '', 'text/plain', { Location: '/' })
        return send(res, 200, files[path].body, files[path].type)
      }
      if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
        if (!(await authenticate(req))) return send(res, 302, '', 'text/plain', { Location: '/login' })
        return send(res, 200, index, 'text/html; charset=utf-8')
      }
      if (path.startsWith('/api/')) return await api(req, res, url)
      return json(res, 404, { error: 'Không tìm thấy đường dẫn.' })
    } catch (error) {
      if (res.headersSent) return res.end()
      if (error instanceof HttpError) return json(res, error.status, { error: error.message })
      log.error('Lỗi backend:', error)
      return json(res, 500, { error: 'Lỗi backend.' })
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(config.port, config.host, resolve)
  })
  const { port } = server.address()

  return {
    port, server, runtimes, repo, mqtt,
    async close() {
      clearInterval(tick); clearInterval(heartbeat); clearInterval(purge)
      closeClients(() => true)
      await new Promise(resolve => mqtt.end(true, {}, resolve))
      server.closeAllConnections?.()
      await new Promise(resolve => server.close(resolve))
      await db.end()
    },
  }
}

export { settingsFromRow }
