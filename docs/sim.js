/* Mô phỏng chạy trên trình duyệt: Uno, ESP32, EMQX, server, DB và web ảo, dùng đồng hồ ảo.
   Các hằng số lấy đúng từ server/irrigation.js và firmware (7 s, 5 s, 45 s, 60 s, 90 s, 22 s ...). */
(function () {
  const C = { STALE: 7, CMD_TIMEOUT: 5, MAX_RUN: 45, SOAK: 60, WIFI_TIMEOUT: 90, RECORD: 30, HEARTBEAT: 3,
    PUB: 2, UNO_TIMEOUT: 8, UNO_MAX_RUN: 60, LWT: 22, AP_AFTER: 60, AP_FOR: 300, JOIN: 20 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad = (n) => String(n).padStart(2, '0');
  const mmss = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60));
  const NODE_IDS = ['sensors', 'uno', 'esp', 'mqtt', 'srv', 'db', 'web'];
  const LINKS = [ // 0 sensors-uno, 1 uno-esp, 2 esp-mqtt, 3 mqtt-srv, 4 srv-db, 5 srv-web
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]];
  const POS = [[16, 20], [246, 20], [476, 20], [706, 20], [936, 20], [936, 156], [706, 156]];
  const NW = 150, NH = 64;
  const NAMES = ['Cảm biến và bơm', 'Arduino Uno', 'ESP32', 'EMQX', 'Server', 'Supabase', 'Giao diện web'];
  const COLORS = ['#0284c7', '#0d9488', '#2563eb', '#ea580c', '#7c3aed', '#16a34a', '#db2777'];

  function initSim(root) {
    root.innerHTML = `
    <div class="card"><div class="row between"><h3 style="margin:0">Đường đi của dữ liệu (chấm màu là một tin nhắn đang chạy)</h3>
          <div class="btns"><button id="sRun" type="button">Tạm dừng</button>
          <button class="chip on" data-sp="1" type="button">×1</button><button class="chip" data-sp="5" type="button">×5</button><button class="chip" data-sp="10" type="button">×10</button>
          <button id="sReset" type="button" class="ghost">Làm lại</button></div></div>
          <p class="hint">Đồng hồ ảo: <b id="sClock">00:00</b>. Chấm màu là một bản tin MQTT hoặc lệnh đi qua.</p>
          <svg id="sFlow" viewBox="0 0 1100 256" style="width:100%;height:auto;display:block" role="img" aria-label="Sơ đồ luồng với gói tin chạy"></svg></div>
    <div class="simgrid">
      <div class="col">
        <div class="card"><h3>Vườn ảo</h3>
          <svg id="sGarden" class="garden" viewBox="0 0 560 230" role="img" aria-label="Vườn ảo: đất, cây, bơm và đèn"></svg></div>
        <div class="card"><h3>Nhật ký MQTT</h3><div id="sLog" class="log" role="log"></div></div>
      </div>
      <div class="col">
        <div class="card"><h3>Chỉnh môi trường và tình huống</h3>
          <div class="ctl"><label for="sSoil">Độ ẩm đất thật</label><input id="sSoil" type="range" min="0" max="100" value="35"><output id="oSoil">35%</output>
          <label for="sTemp">Nhiệt độ</label><input id="sTemp" type="range" min="10" max="45" step="0.5" value="28.5"><output id="oTemp">28.5 °C</output></div>
          <label style="display:flex;gap:8px;margin:8px 0;font-size:.9rem"><input id="sUnplug" type="checkbox"> Rút dây cảm biến độ ẩm (số đo lỗi)</label>
          <div class="scen">
            <button data-sc="wifiOff" class="ghost" type="button">Mất Wi-Fi</button>
            <button data-sc="wifiOn" class="ghost" type="button">Có Wi-Fi lại</button>
            <button data-sc="noAck" class="ghost" type="button" id="bNoAck">ESP32 không trả lời lệnh: tắt</button>
            <button data-sc="brokerOff" class="ghost" type="button">EMQX dừng 20 s</button>
            <button data-sc="wifiGood" class="ghost" type="button">Đổi sang Wi-Fi đúng</button>
            <button data-sc="wifiBad" class="ghost" type="button">Đổi sang Wi-Fi sai</button></div>
          <div id="sScen" class="msgline">Chọn một tình huống để xem hệ thống phản ứng.</div></div>
        <div class="card"><h3>Giao diện web (bản thu nhỏ)</h3>
          <div class="row"><label for="sRole" style="font-weight:600">Đăng nhập là</label><select id="sRole"><option value="admin">admin</option><option value="user">user (chỉ xem)</option></select></div>
          <div id="sBadges" class="badges"></div>
          <div class="minidash"><div class="stat"><small>Độ ẩm đất</small><b id="dSoil">-</b></div><div class="stat"><small>Nhiệt độ</small><b id="dTemp">-</b></div><div class="stat"><small>Bơm</small><b id="dPump">-</b></div></div>
          <canvas id="sChart" width="520" height="150" aria-label="Biểu đồ độ ẩm đất theo thời gian"></canvas>
          <div class="row" style="margin-top:10px"><span style="font-weight:600">Chế độ</span>
            <button id="mManual" class="chip on" type="button">Thủ công</button><button id="mAuto" class="chip" type="button">Tự động</button></div>
          <div class="ctl"><label for="sPower">Công suất bơm</label><input id="sPower" type="range" min="1" max="100" value="80"><output id="oPower">80%</output></div>
          <div class="btns" style="margin-top:8px"><button id="bOn" type="button">Chạy bơm</button><button id="bOff" type="button" class="danger">Tắt bơm</button></div>
          <div class="ctl" style="margin-top:10px"><label for="sLow">Ngưỡng thấp</label><input id="sLow" type="range" min="5" max="60" value="30"><output id="oLow">30%</output>
          <label for="sHigh">Ngưỡng cao</label><input id="sHigh" type="range" min="40" max="95" value="60"><output id="oHigh">60%</output>
          <label for="sAP">Công suất tự động</label><input id="sAP" type="range" min="10" max="100" value="80"><output id="oAP">80%</output></div>
          <div id="sMsg" class="msgline" role="status">Chưa có lệnh nào.</div></div>
        <div class="card"><h3>Database (Supabase)</h3>
          <div class="chips" id="dbTabs" style="margin:6px 0"><button class="chip on" data-db="readings" type="button">readings</button><button class="chip" data-db="cmds" type="button">pump_commands</button><button class="chip" data-db="wifi" type="button">wifi_requests</button></div>
          <div class="dbrows table-box"><table class="tbl"><thead id="dbHead"></thead><tbody id="dbBody"></tbody></table></div></div>
      </div>
    </div>`;
    const $ = (s) => root.querySelector(s);
    const all = (s) => [...root.querySelectorAll(s)];

    // ---------- trạng thái ----------
    let S, speed = 1, running = true, evq, packets = [], idc = 0, dbTab = 'readings', dirty = true;
    function fresh() {
      return {
        T: 0, acc: 0,
        phys: { soil: 35, temp: 28.5, sensorOk: true },
        uno: { pwm: 0, led: 0, lastCmdAt: -99, runStart: null, limited: false, nextSample: 0.5, sample: { soil: 255, raw: 0, temp: 0 }, seq: 0 },
        esp: { wifi: true, joining: false, lostAt: null, ap: false, apUntil: 0, mqtt: false, retryAt: 1, nextPub: 0, noAck: false, cmdId: '', cmdPwm: 0, ack: null, ssid: 'Wifi_Nhom3', unoReady: false, wifiReq: null, lwtToken: 0 },
        broker: { up: true, esp: 'offline' },
        srv: { mode: 'MANUAL', low: 30, high: 60, autoPower: 80, manualPower: 0, last: null, lastSeen: -99, cmd: null, sent: null, lastSendAt: -99, soakUntil: 0, runStart: null, target: 0, led: 0, nextRecord: 0, lastRecPwm: -1, wifi: null, brokerOk: true, lastSec: -1 },
        db: { readings: [], cmds: [], wifi: [] },
        role: 'admin', flags: {}, logs: [], sensorHist: [], msg: ['', ''], scen: '',
      };
    }
    function reset() { S = fresh(); evq = []; packets = []; $('#sLog').innerHTML = ''; setMsg('Chưa có lệnh nào.', ''); $('#sScen').textContent = 'Chọn một tình huống để xem hệ thống phản ứng.'; syncControls(); dirty = true; }

    // ---------- tiện ích ----------
    function sched(delay, fn) { evq.push({ at: S.T + delay, fn }); }
    function log(cls, text) {
      const d = document.createElement('div');
      d.innerHTML = `<span class="t">${mmss(S.T)}</span> <span class="${cls}"></span>`;
      d.lastChild.textContent = text;
      const box = $('#sLog'); box.appendChild(d);
      while (box.childNodes.length > 160) box.removeChild(box.firstChild);
      box.scrollTop = box.scrollHeight;
    }
    function setMsg(text, kind) { const m = $('#sMsg'); m.textContent = text; m.className = 'msgline ' + (kind || ''); }
    function packet(link, dir, color) { packets.push({ link, dir, color, born: performance.now() }); }
    function pctToRaw(p) { return Math.round(p * 255 / 100); }
    function rawToPct(r) { return Math.round(r * 100 / 255); }
    const espLink = () => S.esp.wifi && !S.esp.joining && S.esp.mqtt && S.broker.up;
    function newId() { return 'c' + (++idc).toString(36) + Math.floor(S.T); }

    // ---------- Uno ----------
    function unoCmd(rawPwm, led) {
      const u = S.uno, p = rawToPct(rawPwm);
      u.lastCmdAt = S.T; u.led = led;
      if (p > 0 && u.pwm === 0) u.runStart = S.T;
      if (p === 0) { u.runStart = null; u.limited = false; }
      u.pwm = p;
    }
    function unoStep() {
      const u = S.uno;
      if (u.pwm > 0 && S.T - u.lastCmdAt > C.UNO_TIMEOUT) { u.pwm = 0; u.runStart = null; log('er', 'Uno: 8 giây không có lệnh, tự tắt bơm'); }
      if (u.pwm > 0 && u.runStart !== null && S.T - u.runStart >= C.UNO_MAX_RUN) { u.pwm = 0; u.runStart = null; u.limited = true; log('er', 'Uno: bơm chạy quá 60 giây, tự cắt'); }
      if (S.T >= u.nextSample) {
        u.nextSample += 2; u.seq = (u.seq + 1) & 255;
        const ph = S.phys;
        u.sample = { soil: ph.sensorOk ? Math.round(ph.soil) : 255, raw: ph.sensorOk ? Math.round(950 - ph.soil / 100 * 650) : 1023, temp: ph.temp };
      }
    }

    // ---------- ESP32 ----------
    function pubESP(topic, payload, qos, retain) {
      if (!espLink()) return;
      const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
      log('up', `↑ ${topic} ${text}`);
      packet(2, 1, topic.endsWith('sensor') ? '#f59e0b' : '#16a34a');
      sched(0.1, () => { packet(3, 1, topic.endsWith('sensor') ? '#f59e0b' : '#16a34a'); sched(0.1, () => srvReceive(topic, text)); });
    }
    function brokerStatus(v) { S.broker.esp = v; dirty = true; }
    function espConnect() {
      const e = S.esp; e.mqtt = true; e.lwtToken++;
      if (S.flags.lostWifi) S.flags.recovered = true; if (S.flags.brokerDown) S.flags.brokerBack = true;
      log('ok', 'ESP32: đã nối MQTT (TLS 8883), subscribe pump/set và wifi/set');
      brokerStatus('online'); log('up', '↑ btl/tuoicay03/status online (retained)');
    }
    function espConnectionLost(why) {
      const e = S.esp; if (!e.mqtt) return;
      e.mqtt = false; const tk = ++e.lwtToken;
      sched(C.LWT, () => { if (e.lwtToken === tk && S.broker.esp === 'online') { brokerStatus('offline'); log('dn', '↓ btl/tuoicay03/status offline (Last Will từ EMQX, sau 22 s)'); } });
    }
    function espStep() {
      const e = S.esp, T = S.T;
      // Wi-Fi mất
      if (!e.wifi && !e.joining) {
        if (e.lostAt === null) { S.flags.lostWifi = true; e.lostAt = T; unoCmd(0, 0); espConnectionLost(); log('er', 'ESP32: mất Wi-Fi, tắt bơm, tự nối lại'); }
        if (!e.ap && T - e.lostAt >= C.AP_AFTER) { e.ap = true; S.flags.apSeen = true; e.apUntil = T + C.AP_FOR; log('ok', 'ESP32: mở Wi-Fi tên TuoiCay-ESP32 để cấu hình tại chỗ (5 phút)'); }
        if (e.ap && T >= e.apUntil) { e.ap = false; e.lostAt = T; log('', 'ESP32: hết 5 phút, thử lại mạng cũ'); }
        return;
      }
      if (e.joining) return;
      if (e.wifi && e.lostAt !== null) { e.lostAt = null; e.ap = false; e.retryAt = T + 1; log('ok', 'ESP32: Wi-Fi trở lại'); }
      // MQTT
      if (!e.mqtt) { if (S.broker.up && T >= e.retryAt) espConnect(); else if (T >= e.retryAt) e.retryAt = T + 5; return; }
      if (!S.broker.up) { espConnectionLost(); e.retryAt = T + 5; return; }
      // phát số đo
      if (T >= e.nextPub) {
        e.nextPub = T + C.PUB;
        const u = S.uno, s = u.sample;
        e.unoReady = s.soil <= 100;
        if (!e.unoReady) unoCmd(0, 0);
        pubESP('btl/tuoicay03/sensor', { soil: e.unoReady ? s.soil : null, raw: s.raw, temp: +s.temp.toFixed(1), pwm: u.pwm, led: u.led, uno: true, limited: u.limited });
      }
      // xác nhận lệnh bơm
      const a = e.ack;
      if (a && T >= a.at) {
        if (Math.abs(u2pct() - a.pwm) <= 1) { e.ack = null; pubESP('btl/tuoicay03/pump/state', { cmdId: a.cmdId, pwm: a.pwm, ok: true }); }
        else if (T >= a.deadline) { e.ack = null; pubESP('btl/tuoicay03/pump/state', { cmdId: a.cmdId, pwm: u2pct(), ok: false, reason: 'Uno không làm theo lệnh (cảm biến lỗi hoặc Uno giới hạn bơm)' }); }
        else a.at = T + 0.25;
      }
      // đổi Wi-Fi
      if (e.wifiReq) {
        const r = e.wifiReq; e.wifiReq = null;
        unoCmd(0, 0); e.joining = true; espConnectionLost();
        log('', `ESP32: tắt bơm, thử mạng mới "${r.ssid}" (tối đa 20 s)`);
        const good = r.good;
        sched(good ? 6 : C.JOIN, () => {
          e.joining = false; e.wifi = true; e.retryAt = S.T + 1;
          if (good) e.ssid = r.ssid; else log('er', 'ESP32: không vào được mạng mới, nối lại mạng cũ ' + e.ssid);
          sched(2, () => { const res = { cmdId: r.cmdId, ok: good }; for (const d of [0, 1.5]) sched(d, () => pubESP('btl/tuoicay03/wifi/result', res)); });
        });
      }
    }
    function u2pct() { return S.uno.pwm; }
    function espReceive(topic, text) {
      const e = S.esp; let d; try { d = JSON.parse(text); } catch { return; }
      if (topic.endsWith('/pump/set')) {
        const { cmdId, pwm, led } = d;
        if (!cmdId || pwm < 0 || pwm > 100 || led < 0 || led > 3) return;
        const isNew = cmdId !== e.cmdId;
        unoCmd(e.unoReady ? pctToRaw(pwm) : 0, e.unoReady ? led : 0);
        if (isNew) { e.cmdId = cmdId; e.cmdPwm = pwm; if (!e.noAck) e.ack = { cmdId, pwm, at: S.T + 0.25, deadline: S.T + 2.5 }; }
      } else if (topic.endsWith('/wifi/set')) {
        e.wifiReq = { cmdId: d.cmdId, ssid: d.ssid, good: !/sai/i.test(d.ssid) };
      }
    }

    // ---------- Server ----------
    function srvSend(topic, obj) {
      if (!S.broker.up || !S.srv.brokerOk) return;
      const text = JSON.stringify(obj);
      log('dn', `↓ ${topic} ${text}`);
      packet(3, -1, '#3b82f6');
      sched(0.1, () => { packet(2, -1, '#3b82f6'); sched(0.1, () => { if (espLink()) { packet(1, -1, '#3b82f6'); espReceive(topic, text); } }); });
    }
    function srvReceive(topic, text) {
      const v = S.srv; let d; try { d = JSON.parse(text); } catch { return; }
      if (topic.endsWith('/sensor')) {
        const ok = (d.soil === null || (d.soil >= 0 && d.soil <= 100)) && typeof d.uno === 'boolean';
        if (!ok) { log('er', 'Server: bản tin sensor sai, bỏ'); return; }
        v.last = d; v.lastSeen = S.T; packet(5, 1, '#f59e0b'); if (d.soil === null) S.flags.nullSeen = true;
        if (d.soil !== null) S.sensorHist.push({ t: S.T, soil: d.soil });
        if (S.sensorHist.length > 400) S.sensorHist.shift();
        if (S.T >= v.nextRecord || d.pwm !== v.lastRecPwm) { v.nextRecord = S.T + C.RECORD; v.lastRecPwm = d.pwm;
          S.db.readings.push({ at: S.T, soil: d.soil, temp: d.temp, pwm: d.pwm }); packet(4, 1, '#16a34a'); if (S.db.readings.length > 200) S.db.readings.shift(); }
        decideAndSend(); dirty = true;
      } else if (topic.endsWith('/pump/state')) {
        const c = v.cmd; if (!c || c.cmdId !== d.cmdId || c.status !== 'pending') return;
        c.status = d.ok ? 'confirmed' : 'failed'; c.detail = d.ok ? 'Thiết bị đã xác nhận' : (d.reason || 'Thiết bị báo lỗi');
        if (c.record) { c.row.status = c.status; }
        setMsg(c.detail + ` (${c.pwm}%)`, d.ok ? 'ok' : 'bad'); dirty = true;
      } else if (topic.endsWith('/wifi/result')) {
        const w = v.wifi; if (!w || w.cmdId !== d.cmdId || w.status !== 'pending') return;
        w.status = d.ok ? 'ok' : 'failed'; w.row.status = w.status;
        setMsg(d.ok ? 'Đổi Wi-Fi thành công' : 'Đổi Wi-Fi thất bại, thiết bị đã quay về mạng cũ', d.ok ? 'ok' : 'bad'); dirty = true;
      }
    }
    const devFresh = () => S.T - S.srv.lastSeen < C.STALE;
    const ready = () => { const l = S.srv.last; return devFresh() && l && l.soil !== null && l.uno && !l.limited; };
    function stop(soak) { const v = S.srv; v.target = 0; v.runStart = null; if (soak) v.soakUntil = S.T + C.SOAK; }
    function decide() {
      const v = S.srv, r = v.last, now = S.T; if (!r) return { pwm: 0, led: 0 };
      const rd = ready();
      const led = !rd ? 0 : r.soil < v.low ? 1 : r.soil > v.high ? 3 : 2;
      if (!rd || r.limited || (v.runStart !== null && now - v.runStart >= C.MAX_RUN)) { if (v.runStart !== null && now - v.runStart >= C.MAX_RUN) S.flags.maxRun = true; if (v.runStart !== null || v.target > 0) stop(true); }
      const power = v.mode === 'AUTO' ? (led === 1 ? v.autoPower : 0) : v.manualPower;
      if (power === 0 && v.runStart !== null) stop(v.mode === 'AUTO');
      if (rd && !r.limited && now >= v.soakUntil && power > 0) { if (v.runStart === null) v.runStart = now; v.target = power; }
      return { pwm: v.target, led };
    }
    function decideAndSend(force) {
      const v = S.srv; if (!devFresh()) { decide(); return; }
      const d = decide(); const changed = !v.sent || v.sent.pwm !== d.pwm || v.sent.led !== d.led;
      if (changed || force || S.T - v.lastSendAt >= C.HEARTBEAT) {
        let cmdId = v.sent && !changed ? v.sent.cmdId : newId();
        if (changed) {
          const pwmChanged = !v.sent || v.sent.pwm !== d.pwm;
          const c = { cmdId, pwm: d.pwm, led: d.led, at: S.T, status: 'pending', record: pwmChanged };
          if (pwmChanged) { c.row = { id: cmdId, pwm: d.pwm, source: v.mode === 'AUTO' ? 'auto' : 'manual', status: 'pending', at: S.T }; S.db.cmds.push(c.row); packet(4, 1, '#16a34a'); }
          v.cmd = c; if (pwmChanged) setMsg(`Đã gửi lệnh bơm ${d.pwm}%, chờ thiết bị xác nhận (tối đa 5 giây)...`, 'warn');
        }
        v.sent = { cmdId, pwm: d.pwm, led: d.led }; v.lastSendAt = S.T;
        srvSend('btl/tuoicay03/pump/set', { cmdId, pwm: d.pwm, led: d.led });
      }
    }
    function srvStep() {
      const v = S.srv, sec = Math.floor(S.T);
      if (sec === v.lastSec) return; v.lastSec = sec;
      if (v.cmd && v.cmd.status === 'pending' && S.T - v.cmd.at >= C.CMD_TIMEOUT) {
        v.cmd.status = 'timeout'; if (v.cmd.row) v.cmd.row.status = 'timeout';
        if (v.cmd.record) setMsg('Quá 5 giây không có phản hồi từ thiết bị', 'bad'); dirty = true;
        log('er', 'Server: lệnh ' + v.cmd.cmdId + ' quá 5 giây, đánh dấu timeout');
      }
      if (v.wifi && v.wifi.status === 'pending' && S.T - v.wifi.at >= C.WIFI_TIMEOUT) { v.wifi.status = 'timeout'; v.wifi.row.status = 'timeout'; setMsg('Quá 90 giây không có kết quả Wi-Fi', 'bad'); }
      if (v.last) decideAndSend();
      dirty = true;
    }

    // ---------- bước thời gian ----------
    function physics(dt) {
      const ph = S.phys; const pump = S.uno.pwm;
      ph.soil = clamp(ph.soil - 0.08 * dt + 0.5 * (pump / 100) * dt, 0, 100);
    }
    function step() {
      const dt = 0.1; S.T += dt;
      physics(dt);
      for (let i = evq.length - 1; i >= 0; i--) if (evq[i].at <= S.T) { const e = evq.splice(i, 1)[0]; e.fn(); }
      unoStep(); espStep(); srvStep();
      if (!S.broker.up) { S.srv.brokerOk = false; } else if (!S.srv.brokerOk && Math.random() >= 0) { S.srv.brokerOk = true; }
    }

    // ---------- giao diện ----------
    const flowSvg = $('#sFlow'); let nodeEls = [], subEls = [], linkEls = [];
    function buildFlow() {
      let h = '';
      h += `<rect x="4" y="2" width="648" height="116" rx="14" class="zone"/><text x="16" y="18" class="zlabel">TẠI VƯỜN</text><rect x="664" y="2" width="432" height="250" rx="14" class="zone"/><text x="676" y="18" class="zlabel">INTERNET</text>`;
      LINKS.forEach(([a, b], i) => {
        const [x1, y1, x2, y2] = linkPts(i);
        h += `<path id="L${i}" class="link" d="M${x1} ${y1} L${x2} ${y2}"/>`;
      });
      NODE_IDS.forEach((id, i) => {
        const [x, y] = POS[i];
        h += `<g id="N${i}"><rect class="box" x="${x}" y="${y + 20}" width="${NW}" height="${NH}" rx="12" fill="#fff" stroke="${COLORS[i]}" stroke-width="3"/>
        <text x="${x + NW / 2}" y="${y + 46}" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a">${NAMES[i]}</text>
        <text id="NS${i}" x="${x + NW / 2}" y="${y + 68}" text-anchor="middle" font-size="12" fill="#475569"></text></g>`;
      });
      h += `<g id="pk"></g>`;
      const ln = ['analog|+ PWM', 'I²C|(nhị phân)', 'MQTT|TLS 8883', 'MQTT|TLS 8883', 'SQL', 'HTTP|+ SSE'];
      LINKS.forEach((l, i) => { const [x1, y1, x2, y2] = linkPts(i); const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2, vert = i >= 4, ls = ln[i].split('|'); h += `<text class="ltxt" text-anchor="${vert ? 'start' : 'middle'}">${ls.map((t, k) => `<tspan x="${tx + (vert ? 12 : 0)}" y="${vert ? ty - 4 + k * 14 : y1 - 8 - (ls.length - 1 - k) * 14}">${t}</tspan>`).join('')}</text>`; });
      flowSvg.innerHTML = h;
      nodeEls = NODE_IDS.map((_, i) => flowSvg.querySelector('#N' + i + ' rect'));
      subEls = NODE_IDS.map((_, i) => flowSvg.querySelector('#NS' + i));
    }
    function linkPts(i) {
      const [a, b] = LINKS[i]; const [xa, ya] = POS[a], [xb, yb] = POS[b];
      if (i === 4) return [xa + NW / 2, ya + 20 + NH, xb + NW / 2, yb + 20];
      if (i === 5) return [xa + 30, ya + 20 + NH, xb + NW - 30, yb + 20];
      return [xa + NW, ya + 20 + NH / 2, xb, yb + 20 + NH / 2];
    }
    function drawPackets() {
      const g = flowSvg.querySelector('#pk'); if (!g) return; const now = performance.now(); let h = '';
      packets = packets.filter((p) => now - p.born < 520);
      for (const p of packets) { const k = (now - p.born) / 520; const [x1, y1, x2, y2] = linkPts(p.link); const t = p.dir > 0 ? k : 1 - k;
        h += `<circle cx="${x1 + (x2 - x1) * t}" cy="${y1 + (y2 - y1) * t}" r="8" fill="${p.color}" stroke="#fff" stroke-width="2"/>`; }
      g.innerHTML = h;
    }
    function render() {
      const e = S.esp, v = S.srv;
      $('#sClock').textContent = mmss(S.T);
      const bad = '#dc2626', good = '#16a34a';
      const setC = (i, c) => nodeEls[i] && nodeEls[i].setAttribute('stroke', c);
      subEls[0].textContent = `đất ${S.phys.sensorOk ? Math.round(S.phys.soil) + '%' : 'mất tín hiệu'}`;
      subEls[1].textContent = `PWM ${S.uno.pwm}%`;
      subEls[2].textContent = e.ap ? 'Wi-Fi riêng: mở' : e.joining ? 'đang đổi Wi-Fi' : !e.wifi ? 'mất Wi-Fi' : e.mqtt ? 'Wi-Fi, MQTT: ổn' : 'chờ nối MQTT';
      subEls[3].textContent = S.broker.up ? `ESP32: ${S.broker.esp}` : 'tạm dừng';
      subEls[4].textContent = v.mode === 'AUTO' ? 'chế độ Tự động' : 'chế độ Thủ công';
      subEls[5].textContent = `${S.db.readings.length} số đo`;
      subEls[6].textContent = S.role;
      setC(0, S.phys.sensorOk ? COLORS[0] : bad); setC(1, S.uno.limited ? bad : COLORS[1]);
      setC(2, e.wifi && !e.joining && e.mqtt ? COLORS[2] : bad); setC(3, S.broker.up ? COLORS[3] : bad); setC(4, COLORS[4]); setC(5, COLORS[5]); setC(6, COLORS[6]);
      linkEls = LINKS.map((_, i) => flowSvg.querySelector('#L' + i));
      linkEls[2].style.stroke = espLink() ? '' : '#fca5a5'; linkEls[1].style.stroke = '';
      drawPackets(); drawGarden();
      // bảng web
      const online = devFresh() && S.broker.esp === 'online';
      $('#sBadges').innerHTML = `<span class="badge ${S.srv.brokerOk && S.broker.up ? 'ok' : 'bad'}"><i></i>Server nối được EMQX</span><span class="badge ${online ? 'ok' : 'bad'}"><i></i>ESP32 ${online ? 'online' : 'offline'}</span><span class="badge ${online && v.last && v.last.uno ? 'ok' : 'bad'}"><i></i>Uno ${online && v.last && v.last.uno ? 'ổn' : 'không rõ'}</span>`;
      const l = v.last;
      $('#dSoil').textContent = l ? (l.soil === null ? 'lỗi' : l.soil + '%') + (online ? '' : ' (cũ)') : '-';
      $('#dTemp').textContent = l ? l.temp + ' °C' : '-';
      $('#dPump').textContent = l ? (l.pwm > 0 ? l.pwm + '%' : 'Tắt') : '-';
      $('#mManual').classList.toggle('on', v.mode === 'MANUAL'); $('#mAuto').classList.toggle('on', v.mode === 'AUTO');
      const admin = S.role === 'admin';
      ['#sPower', '#bOn', '#bOff', '#sLow', '#sHigh', '#sAP', '#mManual', '#mAuto'].forEach((s) => { $(s).disabled = !admin; });
      drawChart(); renderDb();
      const st = (S.uno.pwm > 0) ? 'on' : 'off';
    }
    function drawGarden() {
      const e = S.esp, soil = S.phys.soil, pwm = S.uno.pwm, led = S.uno.led; const g = $('#sGarden');
      const wet = soil / 100; const col = `rgb(${Math.round(150 - 90 * wet)},${Math.round(110 - 55 * wet)},${Math.round(70 - 30 * wet)})`;
      const h = 30 + 80 * wet;
      const drops = pwm > 0 ? [0, 1, 2, 3].map((k) => { const ph = ((performance.now() / 500 + k * 0.25) % 1); return `<circle cx="${250 + k * 4}" cy="${100 + ph * 55}" r="4.5" fill="#38bdf8" opacity="${1 - ph * 0.6}"/>`; }).join('') : '';
      const ang = (performance.now() / 4) % 360;
      const leds = [[1, '#ef4444', 'đỏ: khô'], [2, '#22c55e', 'xanh: đủ'], [3, '#eab308', 'vàng: ẩm quá']].map(([k, c, t], i) =>
        `<circle cx="${440}" cy="${60 + i * 36}" r="12" fill="${led === k ? c : '#e2e8f0'}" stroke="${c}" stroke-width="2.5"/><text x="${460}" y="${65 + i * 36}" font-size="13" fill="#334155">${t}</text>`).join('');
      g.innerHTML = `<rect width="560" height="230" fill="#e0f2fe"/><rect y="170" width="560" height="60" fill="${col}"/>
      <rect x="30" y="70" width="46" height="130" rx="8" fill="#fff" stroke="#94a3b8" stroke-width="2"/><rect x="34" y="${196 - h * 0.9}" width="38" height="${h * 0.9}" rx="5" fill="#38bdf8"/>
      <text x="53" y="62" text-anchor="middle" font-size="13" fill="#0f172a" font-weight="700">${Math.round(soil)}%</text><text x="53" y="218" text-anchor="middle" font-size="11" fill="#fff">đất</text>
      <g transform="translate(330 ${210 - 50 - h * 0.45})"><path d="M0 50V0" stroke="#15803d" stroke-width="5" stroke-linecap="round"/><ellipse cx="-16" cy="${10}" rx="${12 + 14 * wet}" ry="${6 + 7 * wet}" fill="#22c55e" transform="rotate(-30 -16 10)"/><ellipse cx="16" cy="${2}" rx="${12 + 14 * wet}" ry="${6 + 7 * wet}" fill="#16a34a" transform="rotate(30 16 2)"/></g>
      <rect x="226" y="60" width="52" height="38" rx="9" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/><g transform="translate(252 79) rotate(${pwm > 0 ? ang : 0})" fill="#16a34a"><path d="M0 0V-13a13 13 0 0 1 11 6z"/><path d="M0 0V-13a13 13 0 0 1 11 6z" transform="rotate(120)"/><path d="M0 0V-13a13 13 0 0 1 11 6z" transform="rotate(240)"/></g>
      <text x="252" y="54" text-anchor="middle" font-size="12" fill="#0f172a" font-weight="700">Bơm ${pwm}%</text>${drops}
      <path d="M278 79h-6" stroke="#16a34a" stroke-width="3"/>${leds}
      <text x="440" y="36" font-size="12" fill="#64748b" font-weight="700">ĐÈN</text>
      ${S.phys.sensorOk ? '' : '<text x="30" y="40" font-size="13" fill="#dc2626" font-weight="700">Cảm biến bị rút dây</text>'}`;
    }
    function drawChart() {
      const c = $('#sChart'), x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
      const span = 180, t1 = S.T, t0 = Math.max(0, t1 - span); const X = (t) => 36 + (t - t0) / span * (W - 46), Y = (v) => H - 20 - v / 100 * (H - 34);
      x.font = '11px system-ui'; x.fillStyle = '#64748b'; x.strokeStyle = '#e2e8f0';
      [0, 25, 50, 75, 100].forEach((v) => { x.beginPath(); x.moveTo(36, Y(v)); x.lineTo(W - 8, Y(v)); x.stroke(); x.fillText(v, 8, Y(v) + 4); });
      x.setLineDash([5, 4]); [[S.srv.low, '#dc2626'], [S.srv.high, '#d97706']].forEach(([v, col]) => { x.strokeStyle = col; x.beginPath(); x.moveTo(36, Y(v)); x.lineTo(W - 8, Y(v)); x.stroke(); }); x.setLineDash([]);
      x.strokeStyle = '#2563eb'; x.lineWidth = 2.2; x.beginPath(); let f = true;
      for (const p of S.sensorHist) { if (p.t < t0) continue; const px = X(p.t), py = Y(p.soil); if (f) { x.moveTo(px, py); f = false; } else x.lineTo(px, py); } x.stroke(); x.lineWidth = 1;
      x.fillStyle = '#64748b'; x.fillText('3 phút gần nhất (đường đứt: ngưỡng thấp, cao)', 40, 12);
    }
    function renderDb() {
      const head = $('#dbHead'), body = $('#dbBody'); let rows = '';
      if (dbTab === 'readings') { head.innerHTML = '<tr><th>device_id</th><th>thời gian</th><th>soil</th><th>temp</th><th>pwm</th></tr>';
        rows = S.db.readings.slice(-12).reverse().map((r) => `<tr><td>tuoicay03</td><td>${mmss(r.at)}</td><td>${r.soil === null ? 'null' : r.soil}</td><td>${r.temp}</td><td>${r.pwm}</td></tr>`).join(''); }
      else if (dbTab === 'cmds') { head.innerHTML = '<tr><th>cmd_id</th><th>pwm</th><th>source</th><th>status</th></tr>';
        rows = S.db.cmds.slice(-10).reverse().map((r) => `<tr><td>${r.id}</td><td>${r.pwm}</td><td>${r.source}</td><td>${r.status}</td></tr>`).join(''); }
      else { head.innerHTML = '<tr><th>cmd_id</th><th>ssid</th><th>status</th></tr>';
        rows = S.db.wifi.slice(-6).reverse().map((r) => `<tr><td>${r.id}</td><td>${r.ssid}</td><td>${r.status}</td></tr>`).join(''); }
      body.innerHTML = rows || '<tr><td colspan="5" style="color:#64748b">Chưa có dòng nào</td></tr>';
    }

    // ---------- thao tác ----------
    function requireAdmin() { if (S.role !== 'admin') { S.flags.forbidden = true; setMsg('Bị từ chối (lỗi 403): tài khoản user chỉ được xem, không được thay đổi.', 'bad'); return false; } return true; }
    function setMode(m) {
      if (!requireAdmin()) return; const v = S.srv; if (v.mode === m) return;
      if (v.runStart !== null || v.target > 0) { stop(true); log('', 'Server: đổi chế độ khi bơm đang chạy, tắt bơm và nghỉ 60 s'); }
      v.mode = m; if (m === 'AUTO') v.manualPower = 0; decideAndSend(true); setMsg(m === 'AUTO' ? 'Đã chuyển sang Tự động' : 'Đã chuyển sang Thủ công', 'ok');
    }
    function pumpOn() {
      if (!requireAdmin()) return; const v = S.srv;
      if (v.mode === 'AUTO') return setMsg('409: đang ở chế độ Tự động, hãy chuyển sang Thủ công.', 'bad');
      if (!ready()) return setMsg('409: chưa có số đo hợp lệ từ thiết bị.', 'bad');
      if (S.T < v.soakUntil) return setMsg(`409: bơm đang nghỉ, còn ${Math.ceil(v.soakUntil - S.T)} giây.`, 'bad');
      v.manualPower = +$('#sPower').value; decideAndSend(true);
    }
    function pumpOff() { if (!requireAdmin()) return; const v = S.srv; v.manualPower = 0; if (v.runStart !== null) stop(v.mode === 'AUTO'); decideAndSend(true); }
    function wifiChange(good) {
      const v = S.srv; if (!requireAdmin()) return;
      if (!(devFresh() && S.broker.esp === 'online')) return setMsg('409: thiết bị đang offline, không đổi Wi-Fi được.', 'bad');
      if (v.wifi && v.wifi.status === 'pending') return setMsg('409: còn một yêu cầu Wi-Fi đang chờ.', 'bad');
      const cmdId = 'w' + (++idc), ssid = good ? 'Wifi_Phong_Lab' : 'Wifi_SaiMatKhau';
      const row = { id: cmdId, ssid, status: 'pending' }; S.db.wifi.push(row); v.wifi = { cmdId, ssid, status: 'pending', at: S.T, row };
      setMsg('Đã gửi yêu cầu đổi Wi-Fi, chờ thiết bị...', 'warn');
      srvSend('btl/tuoicay03/wifi/set', { cmdId, ssid, pass: '********' });
    }
    const SCEN = {
      wifiOff: ['Mất Wi-Fi: ESP32 tắt bơm ngay. Sau khoảng 22 giây EMQX báo thiết bị offline. Sau 60 giây ESP32 tự phát Wi-Fi riêng tên TuoiCay-ESP32.', () => { S.esp.wifi = false; }],
      wifiOn: ['Wi-Fi trở lại: ESP32 tự nối lại trong vài giây, web tự về trạng thái online.', () => { S.esp.wifi = true; }],
      noAck: ['', () => { S.esp.noAck = !S.esp.noAck; $('#bNoAck').textContent = 'ESP32 không trả lời lệnh: ' + (S.esp.noAck ? 'bật' : 'tắt'); $('#sScen').textContent = S.esp.noAck ? 'Đã bật: bây giờ hãy bấm nút Chạy bơm. Sau 5 giây web sẽ báo lỗi vì không ai trả lời.' : 'Đã tắt: ESP32 trả lời lệnh bình thường.'; }],
      brokerOff: ['EMQX ngừng hoạt động 20 giây: ESP32 và server đều mất kết nối, rồi tự nối lại khi EMQX hoạt động trở lại.', () => { S.flags.brokerDown = true; S.broker.up = false; sched(20, () => { S.broker.up = true; log('ok', 'EMQX hoạt động lại'); }); }],
      wifiGood: ['Đổi Wi-Fi đúng: ESP32 vào mạng mới sau vài giây rồi báo thành công.', () => wifiChange(true)],
      wifiBad: ['Đổi Wi-Fi sai: ESP32 thử 20 giây, thất bại, tự quay về mạng cũ và báo thất bại.', () => wifiChange(false)],
    };
    function syncControls() {
      $('#sSoil').value = Math.round(S.phys.soil); $('#oSoil').textContent = Math.round(S.phys.soil) + '%';
      $('#sTemp').value = S.phys.temp; $('#oTemp').textContent = S.phys.temp.toFixed(1) + ' °C'; $('#sUnplug').checked = false; $('#bNoAck').textContent = 'ESP32 không trả lời lệnh: tắt'; $('#sRole').value = 'admin';
    }

    // ---------- gắn sự kiện ----------
    buildFlow(); reset();
    $('#sSoil').addEventListener('input', (ev) => { S.phys.soil = +ev.target.value; $('#oSoil').textContent = ev.target.value + '%'; });
    $('#sTemp').addEventListener('input', (ev) => { S.phys.temp = +ev.target.value; $('#oTemp').textContent = (+ev.target.value).toFixed(1) + ' °C'; });
    $('#sUnplug').addEventListener('change', (ev) => { S.phys.sensorOk = !ev.target.checked; if (ev.target.checked) $('#sScen').textContent = 'Cảm biến lỗi: ESP32 gửi độ ẩm là null (không đo được) và tắt bơm. Hệ thống không tạo ra số liệu giả.'; });
    $('#sRole').addEventListener('change', (ev) => { S.role = ev.target.value; setMsg(S.role === 'user' ? 'Đang xem với vai trò user: các nút thay đổi bị khoá, user chỉ được xem.' : 'Đang xem với vai trò admin.', ''); });
    $('#sPower').addEventListener('input', (ev) => { $('#oPower').textContent = ev.target.value + '%'; });
    ['Low', 'High', 'AP'].forEach((k) => $('#s' + k).addEventListener('input', (ev) => {
      $('#o' + k).textContent = ev.target.value + '%'; const v = S.srv;
      if (k === 'Low') v.low = +ev.target.value; if (k === 'High') v.high = +ev.target.value; if (k === 'AP') v.autoPower = +ev.target.value;
      if (v.low >= v.high) setMsg('Ngưỡng thấp phải nhỏ hơn ngưỡng cao.', 'bad'); }));
    $('#mManual').addEventListener('click', () => setMode('MANUAL')); $('#mAuto').addEventListener('click', () => setMode('AUTO'));
    $('#bOn').addEventListener('click', pumpOn); $('#bOff').addEventListener('click', pumpOff);
    all('[data-sc]').forEach((b) => b.addEventListener('click', () => { const s = SCEN[b.dataset.sc]; s[1](); if (s[0]) $('#sScen').textContent = s[0]; }));
    all('[data-sp]').forEach((b) => b.addEventListener('click', () => { speed = +b.dataset.sp; all('[data-sp]').forEach((x) => x.classList.toggle('on', x === b)); }));
    all('[data-db]').forEach((b) => b.addEventListener('click', () => { dbTab = b.dataset.db; all('[data-db]').forEach((x) => x.classList.toggle('on', x === b)); renderDb(); }));
    $('#sRun').addEventListener('click', (ev) => { running = !running; ev.target.textContent = running ? 'Tạm dừng' : 'Tiếp tục'; });
    $('#sReset').addEventListener('click', reset);

    let last = performance.now();
    let acc = 0;
    function frame(now) {
      const el = Math.min(0.25, (now - last) / 1000); last = now;
      if (!root.closest('[hidden]')) {
        if (running) { acc += el * speed; while (acc >= 0.1) { step(); acc -= 0.1; syncSliders(); } }
        render();
      }
      requestAnimationFrame(frame);
    }
    function syncSliders() { const s = $('#sSoil'); if (document.activeElement !== s) { s.value = Math.round(S.phys.soil); $('#oSoil').textContent = Math.round(S.phys.soil) + '%'; } }
    requestAnimationFrame(frame);
    // cho kiểm thử
    root.__sim = { get S() { return S; }, step, setSpeed: (n) => { speed = n; } };
  }
  window.initSim = initSim;
})();
