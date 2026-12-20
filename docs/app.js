(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const laneById = Object.fromEntries(LANES.map((l) => [l.id, l]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- chuyển tab ---------- */
  const TABS = ['mo-hinh', 'luong', 'mo-phong', 'hoc-code'];
  let simStarted = false;
  function show(id) {
    if (!TABS.includes(id)) id = 'mo-hinh';
    TABS.forEach((t) => { $('#' + t).hidden = t !== id; });
    document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('on', a.dataset.tab === id));
    if (id === 'mo-phong' && !simStarted) { simStarted = true; initSim($('#mo-phong')); }
    if (id === 'luong') drawSeq();
  }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));

  /* ---------- 1. mô hình ---------- */
  const A = {
    nodes: [['sensors', 16, 90], ['uno', 246, 90], ['esp', 476, 90], ['mqtt', 706, 90], ['srv', 936, 90], ['db', 936, 320], ['web', 706, 320]],
    w: 150, h: 82,
    links: [
      { a: 'sensors', b: 'uno', label: 'analog|PWM', up: 'Cảm biến đưa tín hiệu analog vào chân A0, Uno đọc mỗi 2 giây.', down: 'Uno điều khiển bơm bằng PWM (D5) và bật đèn đỏ, xanh, vàng.' },
      { a: 'uno', b: 'esp', label: 'I²C|(nhị phân)', up: 'Uno trả khung 11 byte (không phải JSON) khi ESP32 xin.', down: 'ESP32 ghi 4 byte lệnh cho Uno: 0xC1, công suất, đèn, checksum.' },
      { a: 'esp', b: 'mqtt', label: 'MQTT|TLS 8883', up: 'ESP32 PUBLISH số đo lên topic btl/tuoicay03/sensor.', down: 'EMQX chuyển lệnh pump/set tới ESP32, ESP32 làm theo.' },
      { a: 'mqtt', b: 'srv', label: 'MQTT|TLS 8883', up: 'EMQX chuyển số đo cho server (server đã subscribe).', down: 'Server PUBLISH lệnh bơm có cmdId lên topic pump/set.' },
      { a: 'srv', b: 'db', label: 'SQL', up: 'Server lưu số đo, lệnh và yêu cầu Wi-Fi vào Supabase.', down: 'Server truy vấn lịch sử và thống kê từ Supabase.' },
      { a: 'srv', b: 'web', label: 'HTTP|+ SSE', up: 'Server đẩy trạng thái mới tới trang web trong chưa đầy 2 giây.', down: 'Trang web gọi API: PUT /api/pump, POST /api/devices/.../wifi.' },
    ],
  };
  const aPos = Object.fromEntries(A.nodes.map(([id, x, y]) => [id, { x, y }]));
  const center = (id) => ({ x: aPos[id].x + A.w / 2, y: aPos[id].y + A.h / 2 });
  function edge(a, b) {
    const ca = center(a), cb = center(b);
    if (Math.abs(ca.y - cb.y) < 10) { const d = ca.x < cb.x ? 1 : -1; return [ca.x + d * A.w / 2, ca.y, cb.x - d * A.w / 2, cb.y]; }
    const d = ca.y < cb.y ? 1 : -1;
    if (Math.abs(ca.x - cb.x) < 10) return [ca.x, ca.y + d * A.h / 2, cb.x, cb.y - d * A.h / 2];
    return [ca.x - 30, ca.y + d * A.h / 2, cb.x + 30, cb.y - d * A.h / 2];
  }
  const SHORT = { sensors: 'Đo độ ẩm, nhiệt độ|và chạy bơm', uno: 'Đọc cảm biến, chạy|bơm, tự bảo vệ', esp: 'Cầu nối giữa Uno|và Internet', mqtt: 'Chuyển tin giữa|ESP32 và server', srv: 'Bộ não: chế độ,|ngưỡng, lệnh bơm', db: 'Lưu số đo, lệnh|(PostgreSQL)', web: 'Giao diện cho|admin và user' };
  function buildArch() {
    const svg = $('#arch'); let h = `<defs></defs>
      <rect class="zone" x="6" y="48" width="646" height="190" rx="16"/><text class="zlabel" x="22" y="68">TẠI VƯỜN</text>
      <rect class="zone" x="664" y="48" width="430" height="394" rx="16"/><text class="zlabel" x="680" y="68">INTERNET (ĐÁM MÂY, HOẶC LAPTOP)</text>`;
    A.links.forEach((l, i) => { const [x1, y1, x2, y2] = edge(l.a, l.b); h += `<path id="al${i}" class="link" d="M${x1} ${y1} L${x2} ${y2}"/>`;
      const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2; const vert = Math.abs(x1 - x2) < 140 && Math.abs(y1 - y2) > 40; const ls = l.label.split('|');
      h += `<text class="ltxt" text-anchor="${vert ? 'start' : 'middle'}">${ls.map((t, k) => `<tspan x="${tx + (vert ? 12 : 0)}" y="${vert ? ty - 6 + k * 14 : ty - 10 - (ls.length - 1 - k) * 14}">${esc(t)}</tspan>`).join('')}</text>`; });
    A.nodes.forEach(([id, x, y]) => { const n = NODES[id];
      h += `<g class="node" data-id="${id}" tabindex="0" role="button" aria-label="${esc(n.name)}"><rect class="box" x="${x}" y="${y}" width="${A.w}" height="${A.h}" rx="14" stroke="${n.color}"/>
        <use href="#i-${n.icon}" x="${x + 10}" y="${y + 10}" width="28" height="28"/><text class="nm" x="${x + 44}" y="${y + 30}">${esc(n.name)}</text>
        ${SHORT[id].split('|').map((t, k) => `<text class="sb" x="${x + 12}" y="${y + 54 + k * 16}">${esc(t)}</text>`).join('')}</g>`; });
    h += '<circle id="apkt" class="pkt" r="9" cx="-50" cy="-50"/>';
    svg.innerHTML = h;
    svg.querySelectorAll('.node').forEach((g) => { const pick = () => selectNode(g.dataset.id); g.addEventListener('click', pick); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }); });
    selectNode('esp');
  }
  function selectNode(id) {
    document.querySelectorAll('#arch .node').forEach((g) => g.classList.toggle('sel', g.dataset.id === id));
    const n = NODES[id];
    $('#nodeInfo').innerHTML = `<h3><svg class="ico" aria-hidden="true"><use href="#i-${n.icon}"/></svg>${esc(n.name)}</h3><p class="lead">${esc(n.role)}</p><ul>${n.detail.map((d) => `<li>${esc(d)}</li>`).join('')}</ul><p class="where">Nằm ở: ${esc(n.where)}</p>`;
  }
  let anim = null;
  function runPacket(order, dir) {
    if (anim) cancelAnimationFrame(anim);
    const seq = (dir === 'up' ? order : [...order].reverse().map((i) => i)).map((i) => ({ i, rev: dir !== 'up' }));
    const dot = $('#apkt'); let k = 0, t0 = performance.now();
    const next = () => {
      if (k >= seq.length) { dot.setAttribute('cx', -50); $('#caption').textContent = 'Xong. Bấm nút để chạy lại.'; document.querySelectorAll('#arch .link').forEach((p) => p.classList.remove('hot')); return; }
      const { i, rev } = seq[k]; const l = A.links[i];
      document.querySelectorAll('#arch .link').forEach((p, j) => p.classList.toggle('hot', j === i));
      $('#caption').textContent = `${k + 1}/${seq.length}. ${rev ? l.down : l.up}`;
      const [x1, y1, x2, y2] = edge(l.a, l.b); const dur = 1500; const start = performance.now();
      const loop = (now) => { const p = Math.min(1, (now - start) / dur); const q = rev ? 1 - p : p;
        dot.setAttribute('cx', x1 + (x2 - x1) * q); dot.setAttribute('cy', y1 + (y2 - y1) * q);
        if (p < 1) anim = requestAnimationFrame(loop); else { k++; setTimeout(next, 250); } };
      anim = requestAnimationFrame(loop);
    };
    next();
  }
  $('#goUp').addEventListener('click', () => runPacket([0, 1, 2, 3, 5], 'up'));
  $('#goDown').addEventListener('click', () => runPacket([5, 3, 2, 1, 0], 'down'));
  $('#goDown').addEventListener('click', () => {}, { once: false });

  const TOPICS = [
    ['sensor', '↑ ESP32 → server', '{"soil":42,"raw":610,"temp":28.5,"pwm":0,"led":2,"uno":true,"limited":false}'],
    ['pump/set', '↓ server → ESP32', '{"cmdId":"a1","pwm":80,"led":1}'],
    ['pump/state', '↑ ESP32 → server', '{"cmdId":"a1","pwm":80,"ok":true}'],
    ['wifi/set', '↓ server → ESP32', '{"cmdId":"w1","ssid":"..","pass":".."}'],
    ['wifi/result', '↑ ESP32 → server', '{"cmdId":"w1","ok":true}'],
    ['status', '↑ ESP32 hoặc broker', 'online hoặc offline (Last Will, retained)'],
  ];
  $('#topicRows').innerHTML = TOPICS.map(([t, d, p]) => `<tr><td><code>${t}</code></td><td class="dir">${d}</td><td><code>${esc(p)}</code></td></tr>`).join('');

  // khung I2C
  (function () {
    const b = [0xA1, 42, 610 & 255, 610 >> 8, 285 & 255, 285 >> 8, 204, 1, 0, 17]; let x = 0; b.forEach((v) => { x ^= v; }); b.push(x);
    const info = [
      ['Đầu khung', 'Luôn là 0xA1. Nhận ra đây là khung của Uno, không phải nhiễu.'],
      ['Độ ẩm %', '42 (0x2A). Giá trị 255 nghĩa là cảm biến lỗi, không đo được.'],
      ['ADC thấp', 'Số ADC thô 610 = 0x0262. Byte thấp là 0x62.'],
      ['ADC cao', 'Byte cao là 0x02. Ghép lại: 0x02 × 256 + 0x62 = 610.'],
      ['Nhiệt độ thấp', 'Nhiệt độ × 10 = 285 = 0x011D. Byte thấp là 0x1D. (Không dùng số thập phân, tránh số thực.)'],
      ['Nhiệt độ cao', 'Byte cao là 0x01. 285 / 10 = 28,5 °C.'],
      ['PWM', 'Công suất bơm 0 đến 255. 204 ứng với 80%.'],
      ['Đèn', '0 tắt, 1 đỏ, 2 xanh, 3 vàng.'],
      ['Giới hạn', '1 nếu Uno đã tự cắt bơm vì chạy quá 60 giây.'],
      ['Số thứ tự', 'Tăng 1 mỗi lần Uno lấy mẫu mới. Đứng yên quá 6 giây nghĩa là Uno đã đứng.'],
      ['Checksum', 'XOR của 10 byte trước. Sai thì ESP32 bỏ cả khung. Ở đây = 0x' + x.toString(16).toUpperCase().padStart(2, '0') + '.'],
    ];
    const box = $('#frame'); const out = $('#frameInfo');
    box.innerHTML = b.map((v, i) => `<div class="byte" tabindex="0" data-i="${i}"><b>${v.toString(16).toUpperCase().padStart(2, '0')}</b><span>${info[i][0]}</span></div>`).join('');
    const showB = (i) => { box.querySelectorAll('.byte').forEach((e, j) => e.classList.toggle('on', j === +i)); const bin = b[i].toString(2).padStart(8, '0'); out.innerHTML = `<b>${esc(info[i][0])}</b>: ${esc(info[i][1])}<br><span class="mono">Nhị phân: ${bin} (thập phân ${b[i]}). Bit trái nhất (MSB) đi trước.</span>`; };
    box.querySelectorAll('.byte').forEach((e) => { e.addEventListener('mouseenter', () => showB(e.dataset.i)); e.addEventListener('focus', () => showB(e.dataset.i)); e.addEventListener('click', () => showB(e.dataset.i)); });
    showB(0);
  })();

  /* ---------- 2. luồng hoạt động (sơ đồ tuần tự) ---------- */
  let curFlow = FLOWS[0], curStep = 0, timer = null;
  const LX = (i) => 90 + i * 166;
  function buildFlowTabs() {
    $('#flowTabs').innerHTML = FLOWS.map((f) => `<button class="chip${f === curFlow ? ' on' : ''}" data-f="${f.id}" type="button" role="tab">${esc(f.title)}<small>${esc(f.req)}</small></button>`).join('');
    $('#flowTabs').querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { stopAuto(); curFlow = FLOWS.find((f) => f.id === b.dataset.f); curStep = 0; buildFlowTabs(); drawSeq(); }));
  }
  function drawSeq() {
    const f = curFlow; const rowH = 58, top = 74, H = top + f.steps.length * rowH + 20, W = 1010;
    let h = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sơ đồ tuần tự: ${esc(f.title)}"><defs><marker id="ah" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#475569"/></marker><marker id="ahr" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#dc2626"/></marker><marker id="aho" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#f59e0b"/></marker></defs>`;
    LANES.forEach((l, i) => { const x = LX(i);
      h += `<rect x="${x - 66}" y="6" width="132" height="44" rx="10" fill="#fff" stroke="${l.color}" stroke-width="2.5"/><use href="#i-${l.icon}" x="${x - 60}" y="14" width="26" height="26"/><text class="lane-h" x="${x - 30}" y="33">${esc(l.name.length > 12 ? l.name.replace(' (MQTT)', '').replace('Supabase (DB)', 'Supabase') : l.name)}</text>
      <line class="lane-line" x1="${x}" y1="52" x2="${x}" y2="${H - 8}"/>`; });
    f.steps.forEach((s, i) => {
      const y = top + i * rowH + 26; const xf = LX(LANES.findIndex((l) => l.id === s.f)), xt = LX(LANES.findIndex((l) => l.id === s.t));
      const cls = 'st' + (s.alt ? ' alt' : '') + (i > curStep ? ' future' : '') + (i === curStep ? ' cur' : '');
      const mk = i === curStep ? 'aho' : s.alt ? 'ahr' : 'ah';
      let path, lx, anchor = 'middle';
      if (xf === xt) { path = `M${xf} ${y - 8} h46 v22 h-46`; lx = xf + 54; anchor = 'start'; }
      else { const d = xt > xf ? -8 : 8; path = `M${xf} ${y} L${xt + d * -1 * -1} ${y}`; path = `M${xf} ${y} L${xt} ${y}`; lx = (xf + xt) / 2; }
      let tx = lx; const approx = s.text.length * 6.6;
      if (anchor === 'middle') { if (tx - approx / 2 < 6) { tx = 6; anchor = 'start'; } else if (tx + approx / 2 > W - 6) { tx = W - 6; anchor = 'end'; } }
      else if (tx + approx > W - 6) { tx = xf - 8; anchor = 'end'; path = `M${xf} ${y - 8} h-46 v22 h-46`.replace('h-46 v22 h-46', 'h-46 v22 h46'); }
      h += `<g class="${cls}" data-i="${i}" tabindex="0" role="button" aria-label="Bước ${i + 1}: ${esc(s.text)}"><rect x="0" y="${y - 24}" width="${W}" height="${rowH - 2}" fill="transparent"/>
        <path class="arrow" d="${path}" marker-end="url(#${mk})"/><circle class="num" cx="${xf}" cy="${y}" r="11"/><text class="numt" x="${xf}" y="${y + 4}">${i + 1}</text>
        <text class="lbl" x="${tx}" y="${y - (xf === xt ? -4 : 15)}" text-anchor="${anchor}" style="paint-order:stroke;stroke:#fff;stroke-width:4px">${esc(s.text)}</text></g>`; });
    h += '</svg>';
    $('#seq').innerHTML = h; $('#flowSummary').textContent = f.summary;
    $('#seq').querySelectorAll('.st').forEach((g) => { const go = () => { stopAuto(); curStep = +g.dataset.i; drawSeq(); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); });
    showStep();
  }
  function showStep() {
    const s = curFlow.steps[curStep]; const F = laneById[s.f], T = laneById[s.t];
    const who = s.f === s.t ? `${F.name} tự xử lý` : `${F.name} → ${T.name}`;
    const box = $('#stepInfo'); box.classList.toggle('err', !!s.alt);
    box.innerHTML = `<h3>Bước ${curStep + 1}/${curFlow.steps.length}: ${esc(s.text)}</h3><p><span class="tag">${esc(who)}</span>${s.time ? `<span class="tag t">${esc(s.time)}</span>` : ''}${s.topic ? `<code>${esc(s.topic)}</code>` : ''}</p><p class="lead">${esc(s.detail || '')}</p>${s.payload ? `<pre>${esc(s.payload)}</pre>` : ''}`;
    $('#fPrev').disabled = curStep === 0; $('#fNext').disabled = curStep >= curFlow.steps.length - 1;
  }
  function stopAuto() { if (timer) { clearInterval(timer); timer = null; } $('#fAuto').textContent = 'Tự chạy'; }
  $('#fPrev').addEventListener('click', () => { stopAuto(); if (curStep > 0) { curStep--; drawSeq(); } });
  $('#fNext').addEventListener('click', () => { stopAuto(); if (curStep < curFlow.steps.length - 1) { curStep++; drawSeq(); } });
  $('#fAuto').addEventListener('click', () => {
    if (timer) return stopAuto();
    if (curStep >= curFlow.steps.length - 1) { curStep = 0; drawSeq(); }
    $('#fAuto').textContent = 'Dừng';
    timer = setInterval(() => { if (curStep < curFlow.steps.length - 1) { curStep++; drawSeq(); } else stopAuto(); }, 2200);
  });

  /* ---------- 4. học code ---------- */
  const KW = new Set('if else for while return const void bool int char class new this true false null nullptr uint8_t uint32_t int32_t size_t String static'.split(' '));
  let curSnip = SNIPPETS[0], selLine = null, sideFlow = null;
  function tokenize(line) {
    const re = /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|0x[0-9A-Fa-f]+|\d+(?:\.\d+)?|[A-Za-z_]\w*|\?\?=|\?\.|===|\^=|\|\||&&|!=|==|<=|>=|\S|\s+/g;
    const out = []; let m; while ((m = re.exec(line))) out.push(m[0]);
    const tips = curSnip.tips;
    for (let i = 0; i + 2 < out.length; i++) { const k = out[i] + out[i + 1] + out[i + 2]; if (out[i + 1] === '.' && tips[k]) { out.splice(i, 3, k); } }
    return out;
  }
  function tipFor(t) { const tips = curSnip.tips; if (tips[t]) return tips[t]; const q = t.replace(/^['"]|['"]$/g, ''); return tips[q] && /^['"]/.test(t) ? tips[q] : null; }
  function buildCode() {
    const lines = curSnip.code.split('\n'); const box = $('#code');
    box.innerHTML = lines.map((ln, i) => {
      const n = i + 1; const has = curSnip.notes[n];
      const html = tokenize(ln).map((t) => {
        const tip = tipFor(t); let c = 'tk';
        if (/^\/\//.test(t)) c += ' cm'; else if (/^["']/.test(t)) c += ' str'; else if (/^(0x[0-9A-Fa-f]+|\d)/.test(t)) c += ' num'; else if (KW.has(t)) c += ' kw';
        if (tip) return `<span class="${c} tip" tabindex="0" data-t="${esc(t)}">${esc(t)}</span>`;
        return /^\s+$/.test(t) ? t : `<span class="${c}">${esc(t)}</span>`;
      }).join('');
      return `<div class="ln${has ? ' has' : ''}" data-n="${n}"><span class="no">${n}</span><span class="src">${html}</span></div>`;
    }).join('');
    box.querySelectorAll('.tip').forEach((e) => { const f = () => showTip(e); e.addEventListener('mouseenter', f); e.addEventListener('focus', f); });
    box.querySelectorAll('.ln').forEach((e) => e.addEventListener('click', () => selectLine(+e.dataset.n)));
    $('#codeTitle').textContent = curSnip.title; $('#codeFile').textContent = curSnip.file; $('#codeIntro').textContent = curSnip.intro;
    const first = Object.keys(curSnip.notes)[0]; sideFlow = first ? curSnip.notes[first].step.split(':')[0] : FLOWS[0].id;
    selLine = null; buildSide(); resetExplain();
  }
  function resetExplain() { $('#explain').innerHTML = '<h3>Giải thích</h3><p class="hint">Rê chuột (hoặc Tab) vào chữ có gạch vàng để xem nghĩa. Bấm vào một dòng có vạch xanh để xem dòng đó nằm ở đâu trong luồng bên trái.</p>'; }
  function showTip(e) {
    document.querySelectorAll('#code .tip.on').forEach((x) => x.classList.remove('on')); e.classList.add('on');
    const t = e.dataset.t; const tip = tipFor(t);
    const note = selLine && curSnip.notes[selLine] ? `<div class="linenote"><b>Dòng ${selLine}:</b> ${esc(curSnip.notes[selLine].text)}</div>` : '';
    $('#explain').innerHTML = `<h3>Giải thích</h3><p><span class="tkname">${esc(t)}</span>${esc(tip)}</p>${note}`;
  }
  function selectLine(n) {
    selLine = n; document.querySelectorAll('#code .ln').forEach((e) => e.classList.toggle('sel', +e.dataset.n === n));
    const note = curSnip.notes[n];
    if (note) { const [fid, idx] = note.step.split(':'); sideFlow = fid; buildSide(+idx); }
    const lineText = curSnip.code.split('\n')[n - 1].trim();
    $('#explain').innerHTML = `<h3>Dòng ${n}</h3><p><code>${esc(lineText)}</code></p>${note ? `<div class="linenote">${esc(note.text)}</div>` : '<p class="hint">Dòng này chưa có chú thích riêng. Hãy rê chuột vào các chữ gạch vàng.</p>'}`;
  }
  function buildSide(activeIdx) {
    const f = FLOWS.find((x) => x.id === sideFlow) || FLOWS[0];
    $('#sideTitle').textContent = 'Luồng: ' + f.title; $('#sideReq').textContent = f.summary;
    $('#sideSteps').innerHTML = f.steps.map((s, i) => `<li data-i="${i}" data-n="${i + 1}" class="${i === activeIdx ? 'on' : ''}${s.alt ? ' alt' : ''}">${esc(s.text)}<span class="who">${esc(laneById[s.f].name)}${s.f === s.t ? '' : ' → ' + esc(laneById[s.t].name)}</span></li>`).join('');
    $('#sideSteps').querySelectorAll('li').forEach((li) => li.addEventListener('click', () => {
      const i = +li.dataset.i; $('#sideSteps').querySelectorAll('li').forEach((x) => x.classList.toggle('on', x === li));
      const key = f.id + ':' + i; let hit = null;
      document.querySelectorAll('#code .ln').forEach((e) => { const nt = curSnip.notes[e.dataset.n]; const on = nt && nt.step === key; e.classList.toggle('sel', !!on); if (on && !hit) hit = +e.dataset.n; });
      const s = f.steps[i]; $('#explain').innerHTML = `<h3>Bước ${i + 1}: ${esc(s.text)}</h3><p>${esc(s.detail || '')}</p>${hit ? `<div class="linenote">Dòng code tương ứng được tô sáng (dòng ${hit}).</div>` : '<p class="hint">Đoạn code này không có dòng nào thuộc bước này.</p>'}`;
    }));
    const on = $('#sideSteps li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  $('#snipTabs').innerHTML = SNIPPETS.map((s) => `<button class="chip" data-s="${s.id}" type="button" role="tab">${esc(s.title)}</button>`).join('');
  $('#snipTabs').querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { curSnip = SNIPPETS.find((s) => s.id === b.dataset.s); $('#snipTabs').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); buildCode(); }));
  $('#snipTabs .chip').classList.add('on');

  buildArch(); buildFlowTabs(); buildCode();
  show(location.hash.slice(1) || 'mo-hinh');
  window.__app = { show };
})();
