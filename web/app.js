const $ = id => document.getElementById(id)
const state = { me: null, devices: new Map(), current: null, sse: false, charts: {} }
const COMMAND_TEXT = {
  pending: 'Đang chờ thiết bị phản hồi…', confirmed: 'Thiết bị đã xác nhận',
  failed: 'Thiết bị từ chối lệnh', timeout: 'Lỗi: quá 5 giây không có phản hồi',
}
const SOURCE_TEXT = { manual: 'Thủ công', auto: 'Tự động', safety: 'An toàn' }
const WIFI_TEXT = { pending: 'Đang thử mạng mới…', ok: 'Đổi thành công', failed: 'Thất bại, đã quay về mạng cũ', timeout: 'Quá thời gian chờ' }

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined) continue
    if (key === 'text') node.textContent = value
    else if (key === 'data') Object.assign(node.dataset, value)
    else if (key === 'on') for (const [name, handler] of Object.entries(value)) node.addEventListener(name, handler)
    else node.setAttribute(key, value)
  }
  node.append(...children.filter(child => child !== null && child !== undefined))
  return node
}
const cells = (...values) => values.map(value => el('td', { text: value === null || value === undefined ? '—' : String(value) }))
const tag = (status, text) => el('span', { class: 'tag', data: { s: status }, text })
const clock = iso => new Date(iso).toLocaleString('vi-VN', { hour12: false })
const ago = iso => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return `${seconds} giây trước`
  if (seconds < 3600) return `${Math.round(seconds / 60)} phút trước`
  return clock(iso)
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })
  if (response.status === 401) {
    location.assign('/login')
    throw new Error('Cần đăng nhập.')
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error ?? 'Có lỗi xảy ra.')
  return body
}
const say = (id, text, level = 'bad') => {
  const node = $(id)
  delete node.dataset.auto
  node.textContent = text
  node.dataset.level = level
}
const isAdmin = () => state.me?.role === 'admin'
const status = () => state.devices.get(state.current)
const q = path => `${path}${path.includes('?') ? '&' : '?'}device=${encodeURIComponent(state.current)}`

// ---------- hiển thị trạng thái ----------
const badge = (node, label, ok, text) => {
  node.textContent = `${label} · ${text}`
  node.dataset.ok = ok === null ? '' : String(ok)
}

function render() {
  const s = status()
  if (!s) return
  badge($('serverBadge'), 'Server', state.sse, state.sse ? 'Trực tiếp' : 'Mất kết nối')
  badge($('mqttBadge'), 'MQTT', s.broker, s.broker ? 'Đã kết nối' : 'Mất kết nối')
  badge($('espBadge'), 'ESP32', s.esp, s.esp ? 'Đã kết nối' : 'Mất kết nối')
  badge($('unoBadge'), 'Uno', s.uno, s.uno ? 'Đã kết nối' : 'Mất kết nối')

  const banner = $('banner')
  const when = s.lastSeen ? ` Thấy lần cuối ${ago(s.lastSeen)}.` : ''
  if (!s.broker) [banner.dataset.level, banner.textContent] = ['bad', 'Server chưa nối được broker MQTT.']
  else if (s.state === 'online' && !s.uno) [banner.dataset.level, banner.textContent] = ['warn', 'ESP32 online nhưng chưa đọc được Arduino Uno. Kiểm tra dây I²C (A4, A5) và GND chung.']
  else if (s.state === 'online') [banner.dataset.level, banner.textContent] = ['ok', `Thiết bị ${s.name} đang online.`]
  else if (s.state === 'connecting') [banner.dataset.level, banner.textContent] = ['info', 'ESP32 vừa kết nối, đang chờ số đo đầu tiên…']
  else if (s.state === 'nodata') [banner.dataset.level, banner.textContent] = ['warn', `ESP32 online nhưng không gửi số đo.${when}`]
  else [banner.dataset.level, banner.textContent] = ['bad', `Thiết bị ${s.name} đang offline.${when}`]

  const r = s.reading
  const known = s.lastKnown
  const live = Boolean(r)
  $('soilValue').textContent = live ? (r.soil === null ? '—' : `${r.soil}%`) : known?.soil != null ? `${known.soil}%` : '—'
  $('soilValue').classList.toggle('stale', !live)
  $('rawValue').textContent = live ? `ADC · ${r.raw}` : known ? `Giá trị cuối ${ago(known.time)}` : 'ADC · —'
  const temp = live ? r.temp : known?.temp
  $('tempValue').textContent = temp === null || temp === undefined ? '—' : `${temp.toFixed(1)} °C`
  $('tempValue').classList.toggle('stale', !live)
  $('tempAlert').textContent = s.hot ? `Vượt ngưỡng cảnh báo ${s.settings.tempMax} °C` : ''
  $('pumpValue').textContent = live ? `${r.pwm}%` : '—'
  $('pumpNotice').textContent = s.soakSeconds ? `Đang nghỉ ${s.soakSeconds} giây` : r?.limited ? 'Uno đang giới hạn thời gian chạy bơm' : 'PWM thực do Arduino Uno báo về'
  $('lampDry').dataset.on = String(live && r.led === 1)
  $('lampNormal').dataset.on = String(live && r.led === 2)
  $('lampWet').dataset.on = String(live && r.led === 3)

  const c = s.command
  $('commandLine').replaceChildren(...(c ? [
    tag(c.status, COMMAND_TEXT[c.status]), ` PWM ${c.pwm}% · ${SOURCE_TEXT[c.source] ?? c.source} · ${ago(c.time)}`,
    ...(c.detail ? [` · ${c.detail}`] : []),
  ] : ['Chưa có lệnh.']))

  const manual = s.settings.mode === 'MANUAL'
  $('startPump').disabled = !isAdmin() || !manual || !s.ready || Boolean(s.soakSeconds) || Boolean(r?.limited)
  $('stopPump').disabled = !isAdmin() || !manual
  $('power').disabled = !isAdmin() || !manual
  const auto = text => { say('pumpMessage', text, 'info'); $('pumpMessage').dataset.auto = '1' }
  if (!isAdmin()) auto('Chỉ quản trị viên mới được điều khiển bơm.')
  else if (!manual) auto('Đang ở chế độ Tự động. Muốn bơm tay, đổi sang Thủ công ở mục Thiết lập.')
  else if (s.soakSeconds) auto(`Bơm đang nghỉ, chạy lại sau ${s.soakSeconds} giây.`)
  else if (!s.ready) auto('Chưa có số đo hợp lệ nên chưa chạy bơm được.')
  else if ($('pumpMessage').dataset.auto) { say('pumpMessage', '', 'info'); delete $('pumpMessage').dataset.auto }

  fillSettings(s)
  const w = s.wifi
  if (w) say('wifiMessage', `${WIFI_TEXT[w.status] ?? w.status}${w.detail ? ': ' + w.detail : ''}`, w.status === 'ok' ? 'ok' : w.status === 'pending' ? 'info' : 'bad')
  $('wifiCurrent').textContent = s.wifiSsid ? `Wi-Fi hiện tại của thiết bị: ${s.wifiSsid}` : ''
}

let settingsFilledFor = ''
function fillSettings(s) {
  const form = $('settingsForm')
  const stamp = `${s.deviceId}:${JSON.stringify(s.settings)}`
  if (stamp === settingsFilledFor || form.contains(document.activeElement)) return
  settingsFilledFor = stamp
  for (const [key, value] of Object.entries(s.settings)) form.elements[key].value = value
  for (const control of form.elements) control.disabled = !isAdmin()
  $('saveSettings').disabled = !isAdmin()
  if (!isAdmin()) say('settingsMessage', 'Chỉ quản trị viên mới được thay đổi thiết lập.', 'info')
}

// ---------- biểu đồ ----------
function drawChart(canvas, rows, { min: yMin, max: yMax, unit }) {
  const ratio = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  canvas.width = width * ratio
  canvas.height = height * ratio
  const g = canvas.getContext('2d')
  g.scale(ratio, ratio)
  g.clearRect(0, 0, width, height)
  g.font = '12px system-ui, sans-serif'
  const left = 42, right = 10, top = 10, bottom = 28
  const w = width - left - right
  const h = height - top - bottom
  const values = rows.flatMap(row => [row.min, row.max, row.avg]).filter(v => v !== null && v !== undefined)
  if (!values.length) {
    g.fillStyle = '#64748b'
    g.fillText('Chưa có dữ liệu trong khoảng này', left, top + h / 2)
    return
  }
  let lo = yMin ?? Math.floor(Math.min(...values) - 1)
  let hi = yMax ?? Math.ceil(Math.max(...values) + 1)
  if (hi - lo < 4) { lo -= 2; hi += 2 }
  const x = i => left + (rows.length === 1 ? w / 2 : (w * i) / (rows.length - 1))
  const y = v => top + h - ((v - lo) / (hi - lo)) * h
  g.strokeStyle = '#e2e8f0'
  g.fillStyle = '#64748b'
  g.textAlign = 'right'
  for (let i = 0; i <= 4; i += 1) {
    const value = lo + ((hi - lo) * i) / 4
    g.beginPath(); g.moveTo(left, y(value)); g.lineTo(width - right, y(value)); g.stroke()
    g.fillText(`${Math.round(value * 10) / 10}${unit}`, left - 6, y(value) + 4)
  }
  g.textAlign = 'center'
  for (const i of new Set([0, Math.floor((rows.length - 1) / 2), rows.length - 1])) g.fillText(rows[i].label, Math.min(Math.max(x(i), left + 20), width - 24), height - 8)

  // vùng thấp nhất đến cao nhất
  g.fillStyle = 'rgba(37, 99, 235, 0.15)'
  g.beginPath()
  let started = false
  rows.forEach((row, i) => { if (row.max !== null && row.max !== undefined) { started ? g.lineTo(x(i), y(row.max)) : g.moveTo(x(i), y(row.max)); started = true } })
  for (let i = rows.length - 1; i >= 0; i -= 1) if (rows[i].min !== null && rows[i].min !== undefined) g.lineTo(x(i), y(rows[i].min))
  g.closePath(); g.fill()
  // đường trung bình
  g.strokeStyle = '#1d4ed8'; g.lineWidth = 2; g.beginPath()
  let drawing = false
  rows.forEach((row, i) => {
    if (row.avg === null || row.avg === undefined) { drawing = false; return }
    drawing ? g.lineTo(x(i), y(row.avg)) : g.moveTo(x(i), y(row.avg))
    drawing = true
  })
  g.stroke()
  if (rows.length <= 40) { g.fillStyle = '#1d4ed8'; rows.forEach((row, i) => { if (row.avg !== null && row.avg !== undefined) { g.beginPath(); g.arc(x(i), y(row.avg), 2.5, 0, 7); g.fill() } }) }
}

// ---------- tải dữ liệu từng trang ----------
const fmt = value => (value === null || value === undefined ? '—' : value)

async function loadStats() {
  try {
    const data = await api(q(`/api/stats?range=${$('rangeSelect').value}`))
    state.charts.stats = data
    const { summary: m } = data
    $('summary').replaceChildren(
      ...[['Ẩm đất thấp nhất', m.soilMin, '%'], ['Ẩm đất trung bình', m.soilAvg, '%'], ['Ẩm đất cao nhất', m.soilMax, '%'],
        ['Nhiệt thấp nhất', m.tempMin, ' °C'], ['Nhiệt trung bình', m.tempAvg, ' °C'], ['Nhiệt cao nhất', m.tempMax, ' °C'],
        ['Số mẫu', m.samples, '']].map(([label, value, unit]) => el('article', { class: 'card' },
        el('h3', { text: label }), el('div', { class: 'value', text: value === null ? '—' : `${value}${unit}` }))))
    say('statsMessage', m.samples ? '' : 'Chưa có số đo nào trong khoảng thời gian này.', 'info')
    const label = row => (data.bucket === 'day' ? row.t.slice(5, 10).split('-').reverse().join('/') : `${row.t.slice(11, 13)}h`)
    const rows = key => data.rows.map(row => ({ label: label(row), min: row[`${key}Min`], max: row[`${key}Max`], avg: row[`${key}Avg`] }))
    drawChart($('soilChart'), rows('soil'), { min: 0, max: 100, unit: '%' })
    drawChart($('tempChart'), rows('temp'), { unit: '°' })
    $('statRows').replaceChildren(...data.rows.map(row => el('tr', {}, ...cells(row.t.replace('T', ' '), row.soilMin, row.soilAvg, row.soilMax, row.tempMin, row.tempAvg, row.tempMax, row.samples))))
    $('pumpRows').replaceChildren(...data.pump.map(row => el('tr', {}, ...cells(row.day, row.starts, row.seconds))))
    if (!data.pump.length) $('pumpRows').replaceChildren(el('tr', {}, el('td', { colspan: '3', text: 'Chưa có lần bơm nào trong khoảng này.' })))
  } catch (error) {
    say('statsMessage', error.message)
  }
}

async function loadHistory() {
  try {
    const { readings, commands } = await api(q('/api/history'))
    const ordered = [...readings].reverse()
    drawChart($('recentChart'), ordered.map(row => ({
      label: new Date(row.time).toLocaleTimeString('vi-VN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      min: row.soil, max: row.soil, avg: row.soil,
    })), { min: 0, max: 100, unit: '%' })
    $('sensorRows').replaceChildren(...readings.map(row => el('tr', {}, ...cells(clock(row.time), row.soil === null ? '—' : `${row.soil}%`, row.raw, row.temp === null ? '—' : `${row.temp.toFixed(1)} °C`, `${row.pwm}%`))))
    $('commandRows').replaceChildren(...commands.map(row => el('tr', {}, ...cells(clock(row.time), `${row.pwm}%`, SOURCE_TEXT[row.source] ?? row.source, row.by),
      el('td', {}, tag(row.status, COMMAND_TEXT[row.status] ?? row.status), row.detail ? ` ${row.detail}` : ''))))
    say('historyMessage', readings.length ? '' : 'Chưa có số đo nào được lưu.', 'info')
  } catch (error) {
    say('historyMessage', error.message)
  }
}

async function loadAdmin() {
  if (!isAdmin()) return
  try {
    const [{ users }, { requests }] = await Promise.all([api('/api/users'), api(q('/api/wifi-requests'))])
    $('userRows').replaceChildren(...users.map(user => {
      const self = user.id === state.me.id
      const patch = async body => {
        try {
          await api(`/api/users/${user.id}`, { method: 'PATCH', body })
          say('userMessage', 'Đã cập nhật.', 'ok')
          loadAdmin()
        } catch (error) { say('userMessage', error.message) }
      }
      return el('tr', {}, ...cells(user.username + (self ? ' (bạn)' : ''), user.role, user.active ? 'Đang hoạt động' : 'Đã khoá'),
        el('td', { class: 'row' },
          el('button', { class: 'ghost small', type: 'button', disabled: self ? '' : null, text: user.role === 'admin' ? 'Hạ xuống user' : 'Nâng lên admin',
            on: { click: () => patch({ role: user.role === 'admin' ? 'user' : 'admin' }) } }),
          el('button', { class: 'ghost small', type: 'button', disabled: self ? '' : null, text: user.active ? 'Khoá' : 'Mở khoá', on: { click: () => patch({ active: !user.active }) } }),
          el('button', { class: 'ghost small', type: 'button', text: 'Đặt lại mật khẩu', on: { click: () => {
            const password = prompt(`Mật khẩu mới cho ${user.username} (từ 8 ký tự):`)
            if (password) patch({ password })
          } } })))
    }))
    $('wifiRows').replaceChildren(...requests.map(row => el('tr', {}, ...cells(clock(row.time), row.ssid, row.by), el('td', {}, tag(row.status, WIFI_TEXT[row.status] ?? row.status), row.detail ? ` ${row.detail}` : ''))))
  } catch (error) {
    say('userMessage', error.message)
  }
}

// ---------- điều hướng ----------
let page = 'dashboard'
function show(name) {
  page = name
  for (const section of ['dashboard', 'stats', 'history', 'settings', 'admin']) $(section).hidden = section !== name
  for (const button of document.querySelectorAll('nav button[data-page]')) {
    if (button.dataset.page === name) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  }
  if (name === 'stats') loadStats()
  if (name === 'history') loadHistory()
  if (name === 'admin') loadAdmin()
}

// ---------- kết nối thời gian thực (R2): server đẩy dữ liệu ngay khi có ----------
let poller = 0
function connectEvents() {
  const source = new EventSource('/api/events')
  source.addEventListener('open', () => {
    state.sse = true
    clearInterval(poller)
    poller = 0
    render()
  })
  source.addEventListener('status', event => {
    const data = JSON.parse(event.data)
    state.devices.set(data.deviceId, data)
    if (!state.current) {
      state.current = data.deviceId
      refreshPicker()
    }
    if (data.deviceId === state.current) render()
  })
  source.addEventListener('error', () => {
    state.sse = false
    render()
    // Dự phòng: nếu kết nối đẩy bị ngắt, tạm thời hỏi server mỗi 2 giây.
    if (!poller) {
      poller = setInterval(async () => {
        try {
          if (state.current) { const data = await api(q('/api/status')); state.devices.set(data.deviceId, data); render() }
        } catch { /* đợi lần sau */ }
      }, 2000)
    }
  })
}

function refreshPicker() {
  const select = $('deviceSelect')
  select.replaceChildren(...[...state.devices.values()].map(device => el('option', { value: device.deviceId, text: device.name })))
  select.value = state.current
  $('devicePicker').hidden = state.devices.size < 2
}

// ---------- thao tác (chỉ quản trị viên) ----------
$('pumpForm').addEventListener('submit', async event => {
  event.preventDefault()
  try {
    await api('/api/pump', { method: 'PUT', body: { device: state.current, power: Number($('power').value) } })
    say('pumpMessage', 'Đã gửi lệnh, đang chờ thiết bị xác nhận.', 'info')
  } catch (error) { say('pumpMessage', error.message) }
})
$('stopPump').addEventListener('click', async () => {
  try {
    await api('/api/pump', { method: 'PUT', body: { device: state.current, power: 0 } })
    say('pumpMessage', 'Đã gửi lệnh tắt bơm.', 'info')
  } catch (error) { say('pumpMessage', error.message) }
})
$('settingsForm').addEventListener('submit', async event => {
  event.preventDefault()
  const f = event.target.elements
  try {
    const data = await api('/api/settings', { method: 'PUT', body: {
      device: state.current, mode: f.mode.value, soilLow: Number(f.soilLow.value), soilHigh: Number(f.soilHigh.value),
      autoPower: Number(f.autoPower.value), tempMax: Number(f.tempMax.value) } })
    state.devices.set(data.deviceId, data)
    settingsFilledFor = ''
    render()
    say('settingsMessage', 'Đã lưu thiết lập.', 'ok')
  } catch (error) { say('settingsMessage', error.message) }
})
$('wifiForm').addEventListener('submit', async event => {
  event.preventDefault()
  const f = event.target.elements
  try {
    await api(`/api/devices/${state.current}/wifi`, { method: 'POST', body: { ssid: f.ssid.value, pass: f.pass.value } })
    f.pass.value = ''
    say('wifiMessage', 'Đã gửi cấu hình, thiết bị đang thử mạng mới…', 'info')
    setTimeout(loadAdmin, 1500)
  } catch (error) { say('wifiMessage', error.message) }
})
$('userForm').addEventListener('submit', async event => {
  event.preventDefault()
  const f = event.target.elements
  try {
    await api('/api/users', { method: 'POST', body: { username: f.username.value, password: f.password.value, role: f.role.value } })
    event.target.reset()
    say('userMessage', 'Đã tạo tài khoản.', 'ok')
    loadAdmin()
  } catch (error) { say('userMessage', error.message) }
})
$('deviceForm').addEventListener('submit', async event => {
  event.preventDefault()
  const f = event.target.elements
  try {
    const data = await api('/api/devices', { method: 'POST', body: { deviceId: f.deviceId.value, name: f.name.value } })
    $('deviceTopics').textContent = `Topic của thiết bị ${data.deviceId}:\n${data.topics.join('\n')}`
    say('deviceMessage', 'Đã thêm thiết bị. Điền mã này vào DEVICE_ID trong firmware ESP32.', 'ok')
    event.target.reset()
    const list = await api('/api/devices')
    for (const device of list.devices) state.devices.set(device.deviceId, device)
    refreshPicker()
  } catch (error) { say('deviceMessage', error.message) }
})
$('deviceSelect').addEventListener('change', event => {
  state.current = event.target.value
  settingsFilledFor = ''
  render()
  show(page)
})
$('rangeSelect').addEventListener('change', loadStats)
$('refreshHistory').addEventListener('click', loadHistory)
$('logout').addEventListener('click', async () => {
  try { await api('/api/logout', { method: 'POST', body: {} }) } finally { location.assign('/login') }
})
for (const button of document.querySelectorAll('nav button[data-page]')) button.addEventListener('click', () => show(button.dataset.page))
window.addEventListener('resize', () => { if (page === 'stats') loadStats(); if (page === 'history') loadHistory() })
setInterval(() => { if (status()) render() }, 5000)   // cập nhật dòng "x giây trước"

function renderRole() {
  const card = $('roleCard')
  card.dataset.role = state.me.role
  const links = $('roleLinks')
  links.replaceChildren()
  if (isAdmin()) {
    $('roleText').replaceChildren(el('strong', { text: 'Bạn là quản trị viên.' }), ' Bạn có thể:')
    for (const [page, label] of [['dashboard', 'Chạy / tắt bơm'], ['settings', 'Đổi chế độ và ngưỡng'], ['admin', 'Đổi Wi-Fi thiết bị'], ['admin', 'Quản lý tài khoản và thiết bị']]) {
      links.append(el('button', { class: 'chip', type: 'button', text: label, on: { click: () => show(page) } }))
    }
  } else {
    $('roleText').replaceChildren(el('strong', { text: 'Bạn chỉ được xem.' }), ' Cần thay đổi hãy nhờ quản trị viên.')
  }
}

// ---------- khởi động ----------
const { user } = await api('/api/me')
state.me = user
$('userBadge').textContent = `${user.username} · ${user.role}`
$('adminTab').hidden = !isAdmin()
renderRole()
const { devices, default: first } = await api('/api/devices')
for (const device of devices) state.devices.set(device.deviceId, device)
state.current = first
refreshPicker()
render()
connectEvents()
