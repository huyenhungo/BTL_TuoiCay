import { createServer } from 'node:net'
import { PGlite } from '@electric-sql/pglite'
import Aedes from 'aedes'
import { connect } from 'mqtt'
import { startServer } from '../server/app.js'
import { hashPassword } from '../server/auth.js'
import { createRepo, wrapClient } from '../server/db.js'

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
export async function until(check, { timeout = 4000, step = 25 } = {}) {
  const end = Date.now() + timeout
  for (;;) {
    const value = await check()
    if (value) return value
    if (Date.now() > end) throw new Error('Hết thời gian chờ điều kiện')
    await sleep(step)
  }
}

export async function startBroker() {
  const aedes = new Aedes()
  const tcp = createServer(aedes.handle)
  await new Promise(resolve => tcp.listen(0, '127.0.0.1', resolve))
  return {
    url: `mqtt://127.0.0.1:${tcp.address().port}`,
    close: () => new Promise(resolve => aedes.close(() => tcp.close(resolve))),
  }
}

export async function startSystem({ topicRoot = 'btl' } = {}) {
  const broker = await startBroker()
  const db = wrapClient(new PGlite())
  const quiet = { log() {}, error() {}, warn() {} }
  const app = await startServer({
    port: 0, host: '127.0.0.1', topicRoot, secureCookie: false, trustProxy: false,
    seedDevice: { id: 'tuoicay03', name: 'Vườn nhóm 3' },
    mqtt: { url: broker.url, user: '', password: '' },
  }, { db, log: quiet })
  const repo = createRepo(db)
  await repo.createUser('quantri', await hashPassword('matkhau-admin-1'), 'admin')
  await repo.createUser('xemthoi', await hashPassword('matkhau-user-01'), 'user')
  await until(() => app.runtimes.get('tuoicay03').status().broker)
  return {
    app, broker, repo, base: `http://127.0.0.1:${app.port}`,
    async close() { await app.close(); await broker.close() },
  }
}

// ESP32 giả: gửi số đo, nhận lệnh bơm và phản hồi như thiết bị thật.
export async function fakeEsp(brokerUrl, { id = 'tuoicay03', root = 'btl', answer = true } = {}) {
  const topic = sub => `${root}/${id}/${sub}`
  const client = connect(brokerUrl, {
    will: { topic: topic('status'), payload: 'offline', qos: 1, retain: true },
  })
  await new Promise(resolve => client.once('connect', resolve))
  await new Promise(resolve => client.subscribe([topic('pump/set'), topic('wifi/set')], { qos: 1 }, resolve))
  const esp = {
    client, pwm: 0, soil: 40, raw: 600, temp: 28, led: 2, commands: [], wifiRequests: [], answer, wifiOk: true,
    online: () => client.publish(topic('status'), 'online', { qos: 1, retain: true }),
    sensor() {
      client.publish(topic('sensor'), JSON.stringify({
        soil: esp.soil, raw: esp.raw, temp: esp.temp, pwm: esp.pwm, led: esp.led, uno: true, limited: false }), { qos: 0 })
    },
    wifiFeedback: true,
    stop: () => new Promise(resolve => client.end(true, {}, resolve)),
    kill: () => client.stream.destroy(),   // mất kết nối đột ngột -> broker phát Last Will
  }
  client.on('message', (t, payload) => {
    const body = JSON.parse(payload.toString())
    if (t === topic('pump/set')) {
      esp.commands.push(body)
      esp.pwm = body.pwm
      esp.led = body.led ?? esp.led
      if (esp.answer) client.publish(topic('pump/state'), JSON.stringify({ cmdId: body.cmdId, pwm: body.pwm, ok: true }), { qos: 1 })
    }
    if (t === topic('wifi/set')) {
      esp.wifiRequests.push(body)
      if (esp.wifiFeedback) client.publish(topic('wifi/result'), JSON.stringify({ cmdId: body.cmdId, ok: esp.wifiOk, ...(esp.wifiOk ? {} : { reason: 'Không vào được mạng mới' }) }), { qos: 1 })
    }
  })
  esp.online()
  return esp
}

export class Http {
  constructor(base) { this.base = base; this.cookie = '' }
  async request(method, path, body) {
    const response = await fetch(this.base + path, {
      method, redirect: 'manual',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const set = response.headers.get('set-cookie')
    if (set) this.cookie = set.split(';')[0]
    const text = await response.text()
    let data
    try { data = JSON.parse(text) } catch { data = text }
    return { status: response.status, data, headers: response.headers }
  }
  get(path) { return this.request('GET', path) }
  post(path, body = {}) { return this.request('POST', path, body) }
  put(path, body) { return this.request('PUT', path, body) }
  patch(path, body) { return this.request('PATCH', path, body) }
  async login(username, password) { return this.post('/api/login', { username, password }) }
}
