import {
  COMMAND_TIMEOUT_MS, Irrigation, NO_DATA_MS, WIFI_TIMEOUT_MS,
  parsePumpState, parseSensor, parseWifiResult, validateSettings,
} from './irrigation.js'

const HEARTBEAT_MS = 3000   // gửi lại lệnh mỗi 3 giây để Uno không tự tắt bơm (Uno chờ tối đa 8 giây)

let counter = 0
export const newId = prefix => `${prefix}${Date.now().toString(36)}${(counter++ % 1296).toString(36)}`

export function settingsFromRow(row) {
  return validateSettings({
    mode: row.mode, soilLow: row.soil_low, soilHigh: row.soil_high, autoPower: row.auto_power, tempMax: row.temp_max,
  })
}

// Mọi thứ liên quan đến MỘT thiết bị: trạng thái, lệnh đang chờ phản hồi, yêu cầu đổi Wi-Fi.
export class DeviceRuntime {
  constructor({ row, repo, publish, onChange = () => {}, now = Date.now, log = console }) {
    this.id = row.device_id
    this.name = row.name
    this.repo = repo
    this.publish = publish        // publish(subtopic, objectPayload, qos)
    this.onChange = onChange
    this.now = now
    this.log = log
    this.irrigation = new Irrigation(settingsFromRow(row) ?? undefined, now)
    this.broker = false
    this.statusOnline = null      // null: chưa biết, true/false: theo topic status
    this.statusAt = 0
    this.lastSensorAt = 0
    this.lastSeenAt = row.last_seen ? new Date(row.last_seen).getTime() : null
    this.wifiSsid = row.wifi_ssid ?? null
    this.cmd = null
    this.wifi = null
    this.manualUserId = null
    this.persistedState = row.status === 'online' ? 'online' : 'offline'
  }

  get state() {
    if (this.irrigation.online) return 'online'
    if (this.statusOnline === true) {
      return this.now() - Math.max(this.lastSensorAt, this.statusAt) >= NO_DATA_MS ? 'nodata' : 'connecting'
    }
    return 'offline'
  }

  fail(error) {
    this.log.error(`[${this.id}]`, error?.message ?? error)
  }

  setBroker(connected) {
    this.broker = connected
    this.irrigation.setBroker(connected)
    if (!connected) this.statusOnline = null
    this.refresh()
  }

  onStatus(payload) {
    const text = payload.toString()
    if (text !== 'online' && text !== 'offline') return
    this.statusOnline = text === 'online'
    this.statusAt = this.now()
    if (!this.statusOnline) this.irrigation.disconnectDevice()
    this.refresh()
  }

  onSensor(payload) {
    const reading = parseSensor(payload)
    if (!reading) return
    const decision = this.irrigation.receive(reading)
    if (!decision) return
    const now = this.now()
    this.lastSensorAt = now
    this.lastSeenAt = now
    if (decision.record) this.repo.insertReading(this.id, reading, now).catch(error => this.fail(error))
    this.dispatch(decision)
    this.refresh()
  }

  // Gửi lệnh xuống thiết bị. Lệnh mới có cmdId mới; lệnh cũ được gửi lại định kỳ làm tín hiệu "còn sống".
  dispatch({ pwm, led }) {
    const now = this.now()
    let cmd = this.cmd
    if (!cmd || cmd.pwm !== pwm || cmd.led !== led) {
      const userId = this.manualUserId
      this.manualUserId = null
      const source = userId ? 'manual' : this.irrigation.settings.mode === 'AUTO' ? 'auto' : 'safety'
      const previous = cmd
      cmd = this.cmd = {
        cmdId: newId('c'), pwm, led, source, userId, createdAt: now, status: 'pending', detail: null, sentAt: 0,
        logged: !previous || previous.pwm !== pwm || userId !== null,
      }
      if (cmd.logged) {
        this.repo.insertCommand({ ...cmd, deviceId: this.id }).catch(error => this.fail(error))
      }
    }
    if (cmd.sentAt === 0 || now - cmd.sentAt >= HEARTBEAT_MS) {
      cmd.sentAt = now
      this.publish('pump/set', { cmdId: cmd.cmdId, pwm: cmd.pwm, led: cmd.led }, 0)
    }
  }

  resolve(cmd, status, detail) {
    cmd.status = status
    cmd.detail = detail
    if (cmd.logged) this.repo.resolveCommand(cmd.cmdId, status, detail).catch(error => this.fail(error))
  }

  onPumpState(payload) {
    const state = parsePumpState(payload)
    const cmd = this.cmd
    if (!state || !cmd || state.cmdId !== cmd.cmdId) return
    if (cmd.status !== 'pending' && cmd.status !== 'timeout') return
    const matches = state.ok && Math.abs(state.pwm - cmd.pwm) <= 1
    if (matches) this.resolve(cmd, 'confirmed', cmd.status === 'timeout' ? 'Phản hồi muộn' : null)
    else if (cmd.status === 'pending') this.resolve(cmd, 'failed', state.reason ?? 'Thiết bị không thực hiện được lệnh')
    this.refresh()
  }

  // ---- thao tác của quản trị viên ----
  setManual(power, userId) {
    const error = this.irrigation.setManualPower(power)
    if (error) return error
    this.manualUserId = userId
    if (this.irrigation.lastReading) this.dispatch(this.irrigation.reevaluate())
    this.refresh()
    return null
  }

  saveSettings(input) {
    const settings = validateSettings(input)
    if (!settings) return { error: 'Kiểm tra chế độ, ngưỡng và công suất tự động.' }
    this.irrigation.saveSettings(settings)
    this.repo.saveSettings(this.id, settings).catch(error => this.fail(error))
    if (this.irrigation.lastReading) this.dispatch(this.irrigation.reevaluate())
    this.refresh()
    return { settings }
  }

  requestWifi(ssid, pass, userId) {
    if (this.state !== 'online') return { error: 'Thiết bị đang offline, chưa thể đổi Wi-Fi.' }
    if (this.wifi?.status === 'pending') return { error: 'Đang có một yêu cầu đổi Wi-Fi chưa xong.' }
    const cmdId = newId('w')
    this.wifi = { cmdId, ssid, status: 'pending', detail: null, createdAt: this.now() }
    this.repo.insertWifi({ cmdId, deviceId: this.id, userId, ssid, createdAt: this.now() }).catch(error => this.fail(error))
    // Mật khẩu chỉ đi qua đây rồi gửi đi, không được lưu hay ghi log ở đâu.
    this.publish('wifi/set', { cmdId, ssid, pass }, 1)
    this.refresh('wifi')
    return { cmdId }
  }

  onWifiResult(payload) {
    const result = parseWifiResult(payload)
    const wifi = this.wifi
    if (!result || !wifi || wifi.status !== 'pending' || result.cmdId !== wifi.cmdId) return
    wifi.status = result.ok ? 'ok' : 'failed'
    wifi.detail = result.ok ? null : result.reason ?? 'Không vào được mạng mới, thiết bị đã quay về mạng cũ'
    this.repo.resolveWifi(wifi.cmdId, wifi.status, wifi.detail).catch(error => this.fail(error))
    if (result.ok) {
      this.wifiSsid = wifi.ssid
      this.repo.setWifiSsid(this.id, wifi.ssid).catch(error => this.fail(error))
    }
    this.refresh('wifi')
  }

  // Chạy mỗi giây: phát hiện mất kết nối, lệnh quá hạn, đổi Wi-Fi quá hạn.
  tick() {
    const now = this.now()
    let changed = false
    if (this.irrigation.lastReading && !this.irrigation.online) {
      this.irrigation.disconnectDevice()
      changed = true
    }
    if (this.cmd?.status === 'pending' && now - this.cmd.createdAt >= COMMAND_TIMEOUT_MS) {
      this.resolve(this.cmd, 'timeout', 'Quá 5 giây không có phản hồi từ thiết bị')
      changed = true
    }
    let event = 'status'
    if (this.wifi?.status === 'pending' && now - this.wifi.createdAt >= WIFI_TIMEOUT_MS) {
      this.wifi.status = 'timeout'
      this.wifi.detail = 'Quá 90 giây không có kết quả từ thiết bị'
      this.repo.resolveWifi(this.wifi.cmdId, 'timeout', this.wifi.detail).catch(error => this.fail(error))
      event = 'wifi'
      changed = true
    }
    if (changed || this.state !== this.persistedState) this.refresh(event)
  }

  refresh(event = 'status') {
    const online = this.state === 'online' ? 'online' : 'offline'
    if (online !== this.persistedState) {
      this.persistedState = online
      this.repo.setDeviceStatus(this.id, online, this.lastSeenAt).catch(error => this.fail(error))
    }
    this.onChange(this, event)
  }

  summary(item) {
    if (!item) return null
    return {
      cmdId: item.cmdId, pwm: item.pwm, led: item.led, ssid: item.ssid, source: item.source,
      status: item.status, detail: item.detail, time: new Date(item.createdAt).toISOString(),
    }
  }

  status() {
    const { irrigation } = this
    const reading = irrigation.lastReading
    const known = irrigation.lastKnown
    const state = this.state
    return {
      deviceId: this.id,
      name: this.name,
      state,
      broker: this.broker,
      esp: state !== 'offline',
      uno: state === 'online' && reading.uno,
      ready: irrigation.ready,
      reading: reading && {
        soil: reading.soil, raw: reading.raw, temp: reading.temp, pwm: reading.pwm, led: reading.led,
        limited: reading.limited, uno: reading.uno, time: new Date(reading.receivedAt).toISOString(),
      },
      lastKnown: known && {
        soil: known.soil, temp: known.temp, time: new Date(known.receivedAt).toISOString(),
      },
      lastSeen: this.lastSeenAt ? new Date(this.lastSeenAt).toISOString() : null,
      settings: irrigation.settings,
      targetPwm: irrigation.targetPwm,
      soakSeconds: irrigation.soakSeconds(),
      hot: reading?.temp != null && reading.temp >= irrigation.settings.tempMax,
      command: this.summary(this.cmd),
      wifi: this.wifi && { ...this.summary(this.wifi), ssid: this.wifi.ssid },
      wifiSsid: this.wifiSsid,
    }
  }
}
