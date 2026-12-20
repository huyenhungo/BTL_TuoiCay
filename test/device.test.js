import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DeviceRuntime } from '../server/device.js'

const row = { device_id: 'tuoicay03', name: 'Test', mode: 'MANUAL', soil_low: 30, soil_high: 60, auto_power: 80, temp_max: 35, status: 'offline' }
const repo = new Proxy({}, { get: () => async () => {} })
const quiet = { log() {}, error() {} }
const sensor = (o = {}) => Buffer.from(JSON.stringify({ soil: 40, raw: 600, temp: 27, pwm: 0, led: 2, uno: true, limited: false, ...o }))

function make() {
  let t = 1_000_000
  const sent = []
  const rt = new DeviceRuntime({ row, repo, publish: (sub, body) => sent.push({ sub, body }), now: () => t, log: quiet })
  rt.setBroker(true)
  return { rt, sent, advance: ms => { t += ms } }
}

describe('thời hạn chờ phản hồi', () => {
  it('đổi Wi-Fi quá 90 giây không có kết quả thì báo timeout', () => {
    const { rt, advance } = make()
    rt.onStatus('online'); rt.onSensor(sensor())
    assert.ok(rt.requestWifi('Mang', '12345678', 1).cmdId)
    advance(89_000); rt.onSensor(sensor()); rt.tick()
    assert.equal(rt.status().wifi.status, 'pending')
    advance(2_000); rt.onSensor(sensor()); rt.tick()
    assert.equal(rt.status().wifi.status, 'timeout')
  })
  it('kết quả Wi-Fi cũ (sai cmdId) bị bỏ qua', () => {
    const { rt } = make()
    rt.onStatus('online'); rt.onSensor(sensor())
    rt.requestWifi('Mang', '12345678', 1)
    rt.onWifiResult(Buffer.from(JSON.stringify({ cmdId: 'khac', ok: true })))
    assert.equal(rt.status().wifi.status, 'pending')
  })
  it('không nhận số đo thì sau 7 giây chuyển offline và tắt bơm', () => {
    const { rt, advance } = make()
    rt.onStatus('online'); rt.onSensor(sensor())
    assert.equal(rt.status().state, 'online')
    advance(8_000); rt.tick()
    assert.equal(rt.status().state === 'online', false)
    assert.equal(rt.status().targetPwm, 0)
  })
  it('ESP online nhưng im lặng quá 30 giây thì báo nodata', () => {
    const { rt, advance } = make()
    rt.onStatus('online')
    assert.equal(rt.status().state, 'connecting')
    advance(31_000); rt.tick()
    assert.equal(rt.status().state, 'nodata')
  })
  it('Last Will offline thì offline ngay', () => {
    const { rt } = make()
    rt.onStatus('online'); rt.onSensor(sensor())
    rt.onStatus('offline')
    assert.equal(rt.status().state, 'offline')
  })
})
