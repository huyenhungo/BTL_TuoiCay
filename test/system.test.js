import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { Http, fakeEsp, sleep, startSystem, until } from './helpers.js'

let system
let esp
let admin
let viewer
let anonymous

before(async () => {
  system = await startSystem()
  esp = await fakeEsp(system.broker.url)
  admin = new Http(system.base)
  viewer = new Http(system.base)
  anonymous = new Http(system.base)
  assert.equal((await admin.login('quantri', 'matkhau-admin-1')).status, 200)
  assert.equal((await viewer.login('xemthoi', 'matkhau-user-01')).status, 200)
})
after(async () => {
  await esp.stop()
  await system.close()
})

const status = async () => (await admin.get('/api/status')).data
const runtime = () => system.app.runtimes.get('tuoicay03')

describe('R10 đăng nhập và phân quyền', () => {
  it('chưa đăng nhập thì bị chặn API và chuyển sang trang đăng nhập', async () => {
    assert.equal((await anonymous.get('/api/status')).status, 401)
    assert.equal((await anonymous.get('/api/history')).status, 401)
    const page = await anonymous.get('/')
    assert.equal(page.status, 302)
    assert.equal(page.headers.get('location'), '/login')
    assert.equal((await anonymous.get('/login')).status, 200)
  })
  it('sai mật khẩu thì 401, không tiết lộ tài khoản có tồn tại hay không', async () => {
    const a = await new Http(system.base).login('quantri', 'sai-mat-khau-1')
    const b = await new Http(system.base).login('khongco', 'sai-mat-khau-1')
    assert.equal(a.status, 401)
    assert.equal(b.status, 401)
    assert.equal(a.data.error, b.data.error)
  })
  it('cookie phiên là HttpOnly và SameSite', async () => {
    const response = await fetch(`${system.base}/api/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'quantri', password: 'matkhau-admin-1' }),
    })
    const cookie = response.headers.get('set-cookie')
    assert.match(cookie, /HttpOnly/i)
    assert.match(cookie, /SameSite=Strict|SameSite=Lax/i)
  })
  it('user chỉ xem được, mọi thao tác thay đổi trả về 403', async () => {
    assert.equal((await viewer.get('/api/status')).status, 200)
    assert.equal((await viewer.get('/api/stats?range=24h')).status, 200)
    assert.equal((await viewer.put('/api/pump', { power: 50 })).status, 403)
    assert.equal((await viewer.put('/api/settings', { mode: 'AUTO', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })).status, 403)
    assert.equal((await viewer.post('/api/devices/tuoicay03/wifi', { ssid: 'abc', pass: '12345678' })).status, 403)
    assert.equal((await viewer.get('/api/users')).status, 403)
    assert.equal((await viewer.post('/api/users', { username: 'khac', password: 'matkhau-moi-1', role: 'user' })).status, 403)
    assert.equal((await viewer.post('/api/devices', { deviceId: 'x1', name: 'X' })).status, 403)
  })
  it('đăng xuất thì phiên cũ hết hiệu lực', async () => {
    const other = new Http(system.base)
    await other.login('xemthoi', 'matkhau-user-01')
    assert.equal((await other.get('/api/me')).status, 200)
    await other.post('/api/logout')
    other.cookie = ''
    assert.equal((await other.get('/api/me')).status, 401)
  })
  it('mật khẩu trong DB chỉ là bản băm', async () => {
    const { rows } = await system.app.repo.listUsers().then(users => ({ rows: users }))
    assert.ok(rows.length >= 2)
    assert.equal(JSON.stringify(rows).includes('matkhau'), false)
  })
  it('khoá tài khoản thì phiên đang mở bị cắt ngay', async () => {
    assert.equal((await admin.post('/api/users', { username: 'tam', password: 'matkhau-tam-1', role: 'user' })).status, 201)
    const tam = new Http(system.base)
    await tam.login('tam', 'matkhau-tam-1')
    const id = (await admin.get('/api/users')).data.users.find(u => u.username === 'tam').id
    assert.equal((await admin.patch(`/api/users/${id}`, { active: false })).status, 200)
    assert.equal((await tam.get('/api/me')).status, 401)
    assert.equal((await new Http(system.base).login('tam', 'matkhau-tam-1')).status, 401)
  })
  it('không tự hạ quyền mình và luôn còn một admin', async () => {
    const me = (await admin.get('/api/me')).data.user
    assert.equal((await admin.patch(`/api/users/${me.id}`, { role: 'user' })).status, 409)
    assert.equal((await admin.patch(`/api/users/${me.id}`, { active: false })).status, 409)
  })
  it('xoá tài khoản thì đăng nhập không được nữa', async () => {
    await system.repo.createUser('xoadi', await (await import('../server/auth.js')).hashPassword('matkhau-xoa-01'), 'user')
    const id = (await system.repo.listUsers()).find(u => u.username === 'xoadi').id
    assert.equal(await system.repo.deleteUser(id), true)
    assert.equal((await new Http(system.base).login('xoadi', 'matkhau-xoa-01')).status, 401)
    assert.equal(await system.repo.deleteUser(id), false)
  })
  it('chặn đăng nhập sai liên tục', async () => {
    const attacker = new Http(system.base)
    let last
    for (let i = 0; i < 7; i += 1) last = await attacker.login('quantri', 'sai-roi-nhe-1')
    assert.equal(last.status, 429)
  })
  it('/healthz không cần đăng nhập', async () => {
    const response = await anonymous.get('/healthz')
    assert.equal(response.status, 200)
    assert.equal(response.data.broker, true)
  })
})

describe('R1 R3 R5 số đo, trạng thái online, lưu DB', () => {
  it('khi chưa có số đo thiết bị hiển thị offline', async () => {
    const s = await status()
    assert.equal(s.state === 'online', false)
  })
  it('nhận số đo, hiện online và lưu kèm mã thiết bị và thời gian', async () => {
    esp.soil = 42; esp.raw = 610; esp.temp = 28.5
    esp.sensor()
    await until(async () => (await status()).state === 'online')
    const s = await status()
    assert.equal(s.reading.soil, 42)
    assert.equal(s.reading.temp, 28.5)
    assert.equal(s.esp, true)
    assert.equal(s.uno, true)
    await until(async () => (await admin.get('/api/history')).data.readings.length >= 1)
    const { readings } = (await admin.get('/api/history')).data
    assert.equal(readings[0].soil, 42)
    assert.ok(!Number.isNaN(Date.parse(readings[0].time)))
    const { rows } = await system.app.repo.recentReadings('tuoicay03').then(r => ({ rows: r }))
    assert.equal(rows.length >= 1, true)
  })
  it('bỏ qua số đo sai định dạng hoặc ngoài phạm vi', async () => {
    const before = (await system.app.repo.recentReadings('tuoicay03')).length
    for (const payload of ['không phải json', '{"soil":999,"raw":1,"temp":1,"pwm":0,"led":2,"uno":true}', '{"soil":50}', '{"soil":50,"raw":600,"temp":300,"pwm":0,"led":2,"uno":true}']) {
      esp.client.publish('btl/tuoicay03/sensor', payload)
    }
    await sleep(300)
    assert.equal(runtime().status().reading.soil, 42)
    assert.equal((await system.app.repo.recentReadings('tuoicay03')).length, before)
  })
  it('thiết bị mất kết nối đột ngột (Last Will) thì offline nhưng vẫn giữ giá trị cuối', async () => {
    const dying = await fakeEsp(system.broker.url, { id: 'tuoicay03' })
    dying.sensor()
    await sleep(100)
    dying.kill()
    await dying.stop().catch(() => {})
    await esp.stop()
    await sleep(200)
    await until(async () => (await status()).state === 'offline')
    const s = await status()
    assert.equal(s.reading, null)
    assert.ok(s.lastKnown)
    assert.ok(s.lastSeen)
    esp = await fakeEsp(system.broker.url)
    esp.sensor()
    await until(async () => (await status()).state === 'online')
  })
})

describe('R4 điều khiển bơm có phản hồi', () => {
  it('chế độ Auto thì lệnh thủ công bị từ chối', async () => {
    await admin.put('/api/settings', { mode: 'AUTO', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })
    assert.equal((await admin.put('/api/pump', { power: 50 })).status, 409)
    await admin.put('/api/settings', { mode: 'MANUAL', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })
  })
  it('dữ liệu PWM sai bị từ chối', async () => {
    for (const power of [-1, 101, 1.5, '50', null]) {
      assert.equal((await admin.put('/api/pump', { power })).status, 400, String(power))
    }
  })
  it('lệnh bơm được thiết bị xác nhận bằng cmdId', async () => {
    esp.commands.length = 0
    esp.sensor()
    await sleep(100)
    const res = await admin.put('/api/pump', { power: 80 })
    assert.equal(res.status, 202)
    await until(() => esp.commands.some(c => c.pwm === 80))
    const sent = esp.commands.find(c => c.pwm === 80)
    assert.ok(sent.cmdId)
    await until(async () => (await status()).command?.status === 'confirmed')
    assert.equal((await status()).command.cmdId, sent.cmdId)
    esp.sensor()
    await until(async () => (await status()).reading?.pwm === 80)
    const history = (await admin.get('/api/history')).data.commands
    assert.equal(history[0].pwm, 80)
    assert.equal(history[0].source, 'manual')
    assert.equal(history[0].by, 'quantri')
    assert.equal(history[0].status, 'confirmed')
  })
  it('bơm bị gửi lại định kỳ để Uno không tự tắt', async () => {
    const before = esp.commands.length
    for (let i = 0; i < 4; i += 1) { esp.sensor(); await sleep(1000) }
    assert.ok(esp.commands.length > before, 'phải có ít nhất một lần gửi lại')
    assert.equal(new Set(esp.commands.slice(-2).map(c => c.cmdId)).size, 1, 'gửi lại cùng cmdId')
  })
  it('thiết bị từ chối lệnh thì báo failed kèm lý do', async () => {
    esp.client.removeAllListeners('message')
    esp.client.on('message', (topic, payload) => {
      if (topic.endsWith('pump/set')) {
        const body = JSON.parse(payload.toString())
        esp.client.publish('btl/tuoicay03/pump/state', JSON.stringify({ cmdId: body.cmdId, pwm: 0, ok: false, reason: 'Uno không phản hồi' }))
      }
    })
    esp.sensor()
    await admin.put('/api/pump', { power: 0 })
    await sleep(100)
    await admin.put('/api/pump', { power: 30 })
    await until(async () => (await status()).command?.status === 'failed')
    assert.equal((await status()).command.detail, 'Uno không phản hồi')
  })
  it('quá 5 giây không phản hồi thì báo lỗi timeout', { timeout: 15000 }, async () => {
    esp.client.removeAllListeners('message')   // thiết bị im lặng
    await admin.put('/api/pump', { power: 0 })
    await sleep(100)
    esp.sensor()
    await admin.put('/api/pump', { power: 55 })
    const started = Date.now()
    await until(async () => (await status()).command?.status === 'timeout', { timeout: 9000 })
    const waited = Date.now() - started
    assert.ok(waited >= 4000 && waited <= 8000, `mất ${waited} ms`)
    assert.match((await status()).command.detail, /5 giây/)
  })
})

describe('R2 đẩy dữ liệu thời gian thực (SSE)', () => {
  it('web nhận số đo mới trong 2 giây mà không cần tải lại trang', async () => {
    const controller = new AbortController()
    const response = await fetch(`${system.base}/api/events`, { headers: { Cookie: admin.cookie }, signal: controller.signal })
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /text\/event-stream/)
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = ''
    const readUntil = async check => {
      const end = Date.now() + 3000
      while (Date.now() < end) {
        const { value } = await Promise.race([reader.read(), sleep(3000).then(() => ({ value: undefined }))])
        if (value) text += decoder.decode(value)
        if (check(text)) return true
      }
      return false
    }
    await readUntil(t => t.includes('event: status'))
    esp.soil = 37
    const sentAt = Date.now()
    esp.sensor()
    assert.ok(await readUntil(t => t.includes('"soil":37')), 'không thấy số đo mới')
    assert.ok(Date.now() - sentAt < 2000)
    controller.abort()
  })
  it('SSE cần đăng nhập', async () => {
    assert.equal((await anonymous.get('/api/events')).status, 401)
  })
})

describe('Chế độ Auto chạy trên server', () => {
  it('đất khô thì bật bơm, đủ ẩm thì tắt', async () => {
    esp.client.removeAllListeners('message')
    esp.commands = []
    esp.client.on('message', (topic, payload) => {
      if (!topic.endsWith('pump/set')) return
      const body = JSON.parse(payload.toString())
      esp.commands.push(body)
      esp.pwm = body.pwm
      esp.led = body.led
      esp.client.publish('btl/tuoicay03/pump/state', JSON.stringify({ cmdId: body.cmdId, pwm: body.pwm, ok: true }))
    })
    esp.soil = 20; esp.raw = 900; esp.pwm = 0
    esp.sensor()
    await sleep(100)
    const save = await admin.put('/api/settings', { mode: 'AUTO', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })
    assert.equal(save.status, 200)
    runtime().irrigation.soakUntil = 0   // bỏ thời gian nghỉ 60 giây do đổi chế độ khi bơm thủ công ở test trước
    esp.sensor()
    await until(() => esp.commands.some(c => c.pwm === 80 && c.led === 1))
    esp.sensor()
    await until(async () => (await status()).command?.source === 'auto' && (await status()).command.status === 'confirmed')
    esp.soil = 70; esp.raw = 350
    esp.sensor()
    await until(() => esp.commands.some(c => c.pwm === 0 && c.led === 3))
  })
  it('ngưỡng sai bị từ chối', async () => {
    assert.equal((await admin.put('/api/settings', { mode: 'AUTO', soilLow: 70, soilHigh: 60, autoPower: 80, tempMax: 35 })).status, 400)
    assert.equal((await admin.put('/api/settings', { mode: 'KHAC', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })).status, 400)
    assert.equal((await admin.put('/api/settings', { mode: 'AUTO', soilLow: 30, soilHigh: 60, autoPower: 0, tempMax: 35 })).status, 400)
  })
  it('thiết lập được lưu vào DB', async () => {
    await admin.put('/api/settings', { mode: 'AUTO', soilLow: 25, soilHigh: 65, autoPower: 70, tempMax: 33 })
    const row = (await system.app.repo.listDevices())[0]
    assert.equal(row.soil_low, 25)
    assert.equal(row.soil_high, 65)
    assert.equal(row.auto_power, 70)
    assert.equal(row.temp_max, 33)
    await admin.put('/api/settings', { mode: 'MANUAL', soilLow: 30, soilHigh: 60, autoPower: 80, tempMax: 35 })
  })
})

describe('R6 thống kê theo khoảng thời gian', () => {
  it('trả về thấp nhất, cao nhất, trung bình và số lần bơm', async () => {
    const { repo } = system
    const now = Date.now()
    for (const [offsetH, soil, temp] of [[30, 90, 20], [3, 30, 24], [3, 50, 26], [2, 70, 30]]) {
      await repo.insertReading('tuoicay03', { soil, raw: 500, temp, pwm: 0 }, now - offsetH * 3600000)
    }
    await repo.insertCommand({ cmdId: 'cx1', deviceId: 'tuoicay03', userId: null, pwm: 80, led: 1, source: 'auto', createdAt: now - 20 * 60000 })
    await repo.resolveCommand('cx1', 'confirmed', null)
    await repo.insertCommand({ cmdId: 'cx2', deviceId: 'tuoicay03', userId: null, pwm: 0, led: 2, source: 'auto', createdAt: now - 20 * 60000 + 25000 })
    await repo.resolveCommand('cx2', 'confirmed', null)
    const day = (await viewer.get('/api/stats?range=24h')).data
    assert.equal(day.bucket, 'hour')
    assert.ok(day.rows.length >= 3)
    assert.equal(day.summary.soilMax >= 70, true)
    assert.equal(day.summary.soilMin <= 30, true)
    assert.equal(day.rows.some(r => r.t.length === 19), true)
    assert.equal(day.pump.length >= 1, true)
    assert.equal(day.pump.reduce((s, r) => s + r.starts, 0) >= 1, true)
    assert.equal(day.pump.reduce((s, r) => s + r.seconds, 0) >= 20, true)
    const week = (await viewer.get('/api/stats?range=7d')).data
    assert.equal(week.bucket, 'day')
    assert.equal(week.summary.soilMax >= 90, true)   // mẫu 30 giờ trước chỉ nằm trong 7 ngày
    assert.ok(week.summary.samples > day.summary.samples)
  })
  it('khoảng không hợp lệ bị từ chối', async () => {
    assert.equal((await viewer.get('/api/stats?range=1y')).status, 400)
    assert.equal((await viewer.get('/api/stats?device=khongco')).status, 404)
  })
})

describe('R7 đổi Wi-Fi từ web', () => {
  it('thiết bị đổi thành công thì ghi lại Wi-Fi mới, không lưu mật khẩu', async () => {
    esp.client.removeAllListeners('message')
    esp.wifiFeedback = true
    esp.wifiOk = true
    esp.wifiRequests = []
    esp.client.on('message', (topic, payload) => {
      if (topic.endsWith('wifi/set')) {
        const body = JSON.parse(payload.toString())
        esp.wifiRequests.push(body)
        esp.client.publish('btl/tuoicay03/wifi/result', JSON.stringify({ cmdId: body.cmdId, ok: esp.wifiOk, ...(esp.wifiOk ? {} : { reason: 'Không vào được mạng mới' }) }))
      }
    })
    esp.sensor()
    await until(async () => (await status()).state === 'online')
    const res = await admin.post('/api/devices/tuoicay03/wifi', { ssid: 'WifiMoi', pass: 'matkhauwifi99' })
    assert.equal(res.status, 202)
    await until(() => esp.wifiRequests.length === 1)
    assert.equal(esp.wifiRequests[0].ssid, 'WifiMoi')
    assert.equal(esp.wifiRequests[0].pass, 'matkhauwifi99')
    await until(async () => (await status()).wifi?.status === 'ok')
    assert.equal((await status()).wifiSsid, 'WifiMoi')
    const stored = await system.app.repo.recentWifi('tuoicay03')
    assert.equal(stored[0].status, 'ok')
    assert.equal(JSON.stringify(stored).includes('matkhauwifi99'), false)
    const all = await system.app.repo.listDevices()
    assert.equal(JSON.stringify(all).includes('matkhauwifi99'), false)
    assert.equal(JSON.stringify(await admin.get('/api/status')).includes('matkhauwifi99'), false)
  })
  it('mạng mới lỗi thì báo thất bại và vẫn dùng mạng cũ', async () => {
    esp.wifiOk = false
    const res = await admin.post('/api/devices/tuoicay03/wifi', { ssid: 'MangHong', pass: 'khongvaoduoc1' })
    assert.equal(res.status, 202)
    await until(async () => (await status()).wifi?.status === 'failed')
    assert.equal((await status()).wifiSsid, 'WifiMoi')
    assert.match((await status()).wifi.detail, /mạng mới/)
  })
  it('dữ liệu Wi-Fi sai bị từ chối', async () => {
    assert.equal((await admin.post('/api/devices/tuoicay03/wifi', { ssid: '', pass: '12345678' })).status, 400)
    assert.equal((await admin.post('/api/devices/tuoicay03/wifi', { ssid: 'ok', pass: 'ngan' })).status, 400)
    assert.equal((await admin.post('/api/devices/tuoicay03/wifi', { ssid: 'a'.repeat(33), pass: '12345678' })).status, 400)
    assert.equal((await admin.post('/api/devices/khongco/wifi', { ssid: 'ok', pass: '12345678' })).status, 404)
  })
  it('thiết bị offline thì không đổi Wi-Fi được', async () => {
    await esp.stop()
    await until(async () => (await status()).state === 'offline')
    const res = await admin.post('/api/devices/tuoicay03/wifi', { ssid: 'WifiKhac', pass: '12345678' })
    assert.equal(res.status, 409)
    esp = await fakeEsp(system.broker.url)
    esp.sensor()
    await until(async () => (await status()).state === 'online')
  })
})

describe('R9 tự kết nối lại', () => {
  it('broker mất rồi trở lại thì server tự đăng ký lại và nhận dữ liệu', { timeout: 20000 }, async () => {
    const result = await new Promise(resolve => {
      system.app.mqtt.once('close', () => resolve('closed'))
      system.app.mqtt.stream.destroy()
    })
    assert.equal(result, 'closed')
    assert.equal(runtime().status().broker, false)
    await until(() => runtime().status().broker, { timeout: 10000 })
    esp.soil = 44
    esp.sensor()
    await until(async () => (await status()).reading?.soil === 44)
  })
})

describe('Quản lý thiết bị và tài khoản', () => {
  it('thêm thiết bị mới trả về danh sách topic', async () => {
    const res = await admin.post('/api/devices', { deviceId: 'tuoicay04', name: 'Vườn 4' })
    assert.equal(res.status, 201)
    assert.ok(res.data.topics.includes('btl/tuoicay04/sensor'))
    assert.equal((await admin.post('/api/devices', { deviceId: 'tuoicay04', name: 'Trùng' })).status, 409)
    assert.equal((await admin.post('/api/devices', { deviceId: 'SAI ID', name: 'x' })).status, 400)
    assert.equal((await viewer.get('/api/devices')).data.devices.length, 2)
  })
  it('thiết bị không khai báo thì số đo bị bỏ qua', async () => {
    esp.client.publish('btl/laduoi/sensor', JSON.stringify({ soil: 50, raw: 500, temp: 20, pwm: 0, led: 2, uno: true, limited: false }))
    await sleep(200)
    assert.equal(system.app.runtimes.has('laduoi'), false)
  })
  it('tạo tài khoản kiểm tra tên và mật khẩu', async () => {
    assert.equal((await admin.post('/api/users', { username: 'AB', password: 'matkhau-ok-12', role: 'user' })).status, 400)
    assert.equal((await admin.post('/api/users', { username: 'hopley', password: 'ngan', role: 'user' })).status, 400)
    assert.equal((await admin.post('/api/users', { username: 'hopley', password: 'matkhau-ok-12', role: 'chua' })).status, 400)
    assert.equal((await admin.post('/api/users', { username: 'hopley', password: 'matkhau-ok-12', role: 'user' })).status, 201)
    assert.equal((await admin.post('/api/users', { username: 'hopley', password: 'matkhau-ok-12', role: 'user' })).status, 409)
  })
  it('giao diện có header bảo mật và không dùng script nội tuyến', async () => {
    const page = await admin.get('/')
    assert.equal(page.status, 200)
    assert.match(page.headers.get('content-security-policy'), /script-src 'self'/)
    assert.equal(/<script(?![^>]*src=)/i.test(page.data), false)
    assert.equal(page.headers.get('x-frame-options'), 'DENY')
  })
})
