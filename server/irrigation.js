// Logic tưới cho MỘT thiết bị. Không đụng tới mạng hay database, nên kiểm thử được độc lập.
// Đơn vị PWM trong toàn bộ server và topic MQTT là PHẦN TRĂM (0 đến 100).

export const DEFAULT_SETTINGS = {
  mode: 'MANUAL',
  soilLow: 30,
  soilHigh: 60,
  autoPower: 80,
  tempMax: 35,
}

export const TELEMETRY_TIMEOUT_MS = 7000   // quá 7 giây không có số đo: coi là offline
export const NO_DATA_MS = 30000            // ESP còn kết nối broker nhưng 30 giây không có số đo: cảnh báo
export const MAX_RUN_MS = 45000            // một đợt bơm tối đa 45 giây
export const SOAK_MS = 60000               // nghỉ 60 giây sau mỗi đợt
export const COMMAND_TIMEOUT_MS = 5000     // R4: quá 5 giây không phản hồi thì báo lỗi
export const WIFI_TIMEOUT_MS = 90000       // R7: chờ kết quả đổi Wi-Fi tối đa 90 giây

const integerBetween = (value, min, max) => Number.isInteger(value) && value >= min && value <= max

export function validateSettings(value) {
  if (!value || !['MANUAL', 'AUTO'].includes(value.mode) ||
      !integerBetween(value.soilLow, 0, 99) || !integerBetween(value.soilHigh, 1, 100) ||
      value.soilLow >= value.soilHigh || !integerBetween(value.autoPower, 1, 100) ||
      !integerBetween(value.tempMax, 0, 80)) return null
  const { mode, soilLow, soilHigh, autoPower, tempMax } = value
  return { mode, soilLow, soilHigh, autoPower, tempMax }
}

// Bản tin ESP gửi lên: {"soil":42,"raw":610,"temp":28.5,"pwm":0,"led":2,"uno":true,"limited":false}
// Giá trị lỗi luôn là null (R1): không bao giờ để lỗi lọt vào thành số liệu thật.
export function parseSensor(payload) {
  let data
  try {
    data = JSON.parse(payload)
  } catch {
    return null
  }
  if (!data || typeof data !== 'object' || typeof data.uno !== 'boolean' || typeof data.limited !== 'boolean' ||
      !(data.temp === null || (Number.isFinite(data.temp) && data.temp >= -40 && data.temp <= 100))) return null

  if (data.uno) {
    if (!(data.soil === null || integerBetween(data.soil, 0, 100)) || !integerBetween(data.raw, 0, 1023) ||
        !integerBetween(data.pwm, 0, 100) || !integerBetween(data.led, 0, 3)) return null
  } else if ([data.soil, data.raw, data.pwm, data.led, data.temp].some(value => value !== null)) {
    return null
  }
  const { soil, raw, temp, pwm, led, limited, uno } = data
  return { soil, raw, temp, pwm, led, limited, uno }
}

// Bản tin ESP báo đã áp lệnh: {"cmdId":"a1","pwm":80,"ok":true} hoặc {"cmdId":"a1","pwm":0,"ok":false,"reason":"..."}
export function parsePumpState(payload) {
  let data
  try {
    data = JSON.parse(payload)
  } catch {
    return null
  }
  if (!data || typeof data.cmdId !== 'string' || !/^[A-Za-z0-9_-]{1,24}$/.test(data.cmdId) ||
      !integerBetween(data.pwm, 0, 100) || typeof data.ok !== 'boolean') return null
  const reason = typeof data.reason === 'string' ? data.reason.slice(0, 80) : null
  return { cmdId: data.cmdId, pwm: data.pwm, ok: data.ok, reason }
}

export function parseWifiResult(payload) {
  let data
  try {
    data = JSON.parse(payload)
  } catch {
    return null
  }
  if (!data || typeof data.cmdId !== 'string' || !/^[A-Za-z0-9_-]{1,24}$/.test(data.cmdId) ||
      typeof data.ok !== 'boolean') return null
  const reason = typeof data.reason === 'string' ? data.reason.slice(0, 80) : null
  return { cmdId: data.cmdId, ok: data.ok, reason }
}

export class Irrigation {
  constructor(settings = DEFAULT_SETTINGS, now = Date.now) {
    this.now = now
    this.settings = validateSettings(settings) ?? { ...DEFAULT_SETTINGS }
    this.broker = false
    this.lastReading = null     // số đo còn hiệu lực
    this.lastKnown = null       // số đo cuối cùng, giữ lại để hiển thị khi offline
    this.manualPower = 0
    this.runStartedAt = null
    this.soakUntil = 0
    this.targetPwm = 0
    this.lastHistoryAt = -Infinity
    this.lastObservedPwm = null
  }

  get online() {
    return this.broker && this.lastReading !== null &&
      this.now() - this.lastReading.receivedAt < TELEMETRY_TIMEOUT_MS
  }

  get ready() {
    return this.online && this.lastReading.uno && this.lastReading.soil !== null
  }

  stop(cooldown = false) {
    if (cooldown && this.runStartedAt !== null) this.soakUntil = this.now() + SOAK_MS
    this.runStartedAt = null
    this.manualPower = 0
    this.targetPwm = 0
  }

  disconnectDevice() {
    this.stop(true)
    this.lastReading = null
    this.lastObservedPwm = null
  }

  setBroker(connected) {
    this.broker = connected
    if (!connected) this.disconnectDevice()
  }

  saveSettings(settings) {
    if (settings.mode !== this.settings.mode) this.stop(true)
    this.settings = settings
  }

  setManualPower(power) {
    if (!integerBetween(power, 0, 100)) return 'PWM phải là số nguyên từ 0 đến 100.'
    if (this.settings.mode !== 'MANUAL') return 'Chuyển sang chế độ thủ công để điều khiển bơm.'
    if (power === 0) {
      this.stop()
      return null
    }
    if (!this.ready) return 'Chưa nhận được dữ liệu hợp lệ từ Arduino Uno.'
    if (this.now() < this.soakUntil) return 'Bơm đang trong thời gian nghỉ.'
    if (this.lastReading.limited) return 'Arduino đang giới hạn thời gian chạy bơm.'
    this.manualPower = power
    return null
  }

  // Tính mục tiêu {pwm, led} từ số đo hiện có.
  decide() {
    const now = this.now()
    const reading = this.lastReading
    if (!reading) return { pwm: 0, led: 0 }
    const { soilLow, soilHigh, mode, autoPower } = this.settings
    const led = !this.ready ? 0 : reading.soil < soilLow ? 1 : reading.soil > soilHigh ? 3 : 2

    if (!this.ready || reading.limited ||
        (this.runStartedAt !== null && now - this.runStartedAt >= MAX_RUN_MS)) this.stop(true)

    const power = mode === 'AUTO' ? (led === 1 ? autoPower : 0) : this.manualPower
    if (power === 0 && this.runStartedAt !== null) this.stop(mode === 'AUTO')
    if (this.ready && !reading.limited && now >= this.soakUntil && power > 0) {
      this.runStartedAt ??= now
      this.targetPwm = power
    }
    return { pwm: this.targetPwm, led }
  }

  // Gọi khi có số đo mới. Trả về mục tiêu và có nên ghi vào database hay không.
  receive(reading) {
    if (!this.broker) return null
    const now = this.now()
    if (!this.online) this.disconnectDevice()
    this.lastReading = { ...reading, receivedAt: now }
    this.lastKnown = this.lastReading
    const decision = this.decide()
    const record = reading.uno && (now - this.lastHistoryAt >= 30000 || this.lastObservedPwm !== reading.pwm)
    if (record) this.lastHistoryAt = now
    this.lastObservedPwm = reading.pwm
    return { ...decision, record }
  }

  // Tính lại mục tiêu ngay sau thao tác của người dùng, không cần chờ số đo mới.
  reevaluate() {
    return this.lastReading ? this.decide() : { pwm: 0, led: 0 }
  }

  soakSeconds() {
    return Math.max(0, Math.ceil((this.soakUntil - this.now()) / 1000))
  }
}
