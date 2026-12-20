(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const laneById = Object.fromEntries(LANES.map((l) => [l.id, l]));
  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* ================= điểm, cấp độ ================= */
  const KEY = 'btl-tuoicay-nhom3-v2';
  let P = { xp: 0, done: {} };
  try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* trình duyệt chặn lưu: vẫn chơi bình thường */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* bỏ qua */ } };
  const LEVELS = [[0, 'Người mới'], [100, 'Thợ vườn tập sự'], [250, 'Kỹ sư học việc'], [450, 'Kỹ sư IoT'], [650, 'Bậc thầy hệ thống']];
  function levelInfo() {
    let lv = 0; LEVELS.forEach(([x], i) => { if (P.xp >= x) lv = i; });
    const cur = LEVELS[lv][0], next = LEVELS[lv + 1] ? LEVELS[lv + 1][0] : null;
    return { lv: lv + 1, title: LEVELS[lv][1], pct: next ? Math.round((P.xp - cur) / (next - cur) * 100) : 100, next };
  }
  function hud() { const l = levelInfo(); $('#hudLevel').textContent = 'Cấp ' + l.lv; $('#hudTitle').textContent = l.title; $('#hudXp').textContent = P.xp; $('#hudBar').style.width = l.pct + '%'; }
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop'); clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }
  function award(id, xp, label) {
    if (P.done[id]) return false;
    const before = levelInfo().lv; P.done[id] = 1; P.xp += xp; save(); hud();
    const after = levelInfo(); toast(`+${xp} XP · ${label}` + (after.lv > before ? ` · LÊN CẤP ${after.lv}: ${after.title}!` : '')); return true;
  }
  const count = (prefix) => Object.keys(P.done).filter((k) => k.startsWith(prefix)).length;

  function mergeProgress(ids, xp) { ids.forEach((k) => { P.done[k] = 1; }); P.xp = xp; save(); hud(); }

  /* ================= thuật ngữ bấm-để-xem ================= */
  const termMap = {}; GLOSSARY.forEach((g) => g.names.forEach((n) => { termMap[n.toLowerCase()] = g.id; }));
  const termRe = new RegExp('(?<![\\p{L}\\d_/.-])(' + Object.keys(termMap).sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d_])', 'giu');
  function rich(text) {
    const used = new Set();
    return esc(text).replace(termRe, (m) => { const id = termMap[m.toLowerCase()]; if (!id || used.has(id)) return m; used.add(id); return `<button type="button" class="term${P.done['term:' + id] ? ' got' : ''}" data-term="${id}">${m}</button>`; });
  }
  function openTerm(id) {
    const g = GLOSSARY.find((x) => x.id === id); if (!g) return;
    const sh = $('#termSheet');
    sh.innerHTML = `<div class="ts-in"><button class="ts-x ghost" type="button" aria-label="Đóng">Đóng</button><h3>${esc(g.title)}</h3><p>${esc(g.what)}</p><p class="ts-here"><b>Trong hệ thống của mình:</b> ${esc(g.here)}</p></div>`;
    sh.hidden = false; $('.ts-x', sh).addEventListener('click', () => { sh.hidden = true; });
    if (award('term:' + id, 2, 'Học từ mới: ' + g.title)) $$('.term[data-term="' + id + '"]').forEach((b) => b.classList.add('got'));
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('.term'); if (t) openTerm(t.dataset.term); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#termSheet').hidden = true; });

  /* ================= đố vui ================= */
  function quiz(box, items, prefix, xp, label, onFinish) {
    let i = 0, ok = 0;
    function render() {
      if (i >= items.length) {
        box.innerHTML = `<div class="quiz done"><h4>Xong! Đúng ngay lần đầu ${ok}/${items.length} câu.</h4><p class="hint">${ok === items.length ? 'Tuyệt vời, bạn nắm chắc phần này.' : 'Không sao, hiểu dần là được. Bạn có thể làm lại để thử.'}</p><button type="button" class="alt" id="qa">Làm lại</button></div>`;
        $('#qa', box).addEventListener('click', () => { i = 0; ok = 0; render(); }); if (onFinish) onFinish(); return;
      }
      const it = items[i]; const order = shuffle(it.opts.map((t, k) => ({ t, k }))); let tries = 0;
      box.innerHTML = `<div class="quiz"><div class="qhead">Câu ${i + 1}/${items.length}</div><h4>${rich(it.q)}</h4><div class="opts">${order.map((o) => `<button type="button" class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div><div class="qfb" aria-live="polite"></div><div class="qnext"></div></div>`;
      $$('.opt', box).forEach((b) => b.addEventListener('click', (ev) => {
        if (ev.target.closest('.term')) return;
        if (+b.dataset.k === it.a) {
          $$('.opt', box).forEach((x) => { x.disabled = true; }); b.classList.add('right'); if (tries === 0) ok++;
          award(`${prefix}:${i}`, tries === 0 ? xp : Math.ceil(xp / 2), label);
          $('.qfb', box).innerHTML = `<b>Đúng rồi!</b> ${rich(it.why)}`; $('.qfb', box).className = 'qfb good';
          $('.qnext', box).innerHTML = `<button type="button" id="qn">${i + 1 < items.length ? 'Câu tiếp theo' : 'Xem kết quả'}</button>`; $('#qn', box).addEventListener('click', () => { i++; render(); }); $('#qn', box).focus();
        } else { tries++; b.disabled = true; b.classList.add('wrong'); $('.qfb', box).className = 'qfb bad'; $('.qfb', box).textContent = 'Chưa đúng. Thử đáp án khác nhé, đoán sai không bị trừ điểm.'; }
      }));
    }
    render();
  }

  /* ================= định tuyến ================= */
  const TABS = ['ban-do', 'nhan-vat', 'cau-chuyen', 'thu', 'phong-thu', 'code', 'tu-go', 'ho-so', 'tu-dien'];
  const built = {}; let labStarted = false, missionTimer = null;
  function show(id) {
    if (!TABS.includes(id)) id = 'ban-do';
    TABS.forEach((t) => { $('#' + t).hidden = t !== id; });
    $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === id));
    if (id === 'ban-do') renderMap();
    if (id === 'tu-dien') renderDict();
    if (id === 'ho-so') initProfile($('#ho-so'), { esc, P: () => P, merge: mergeProgress, titleOf: (xp) => { let t = LEVELS[0][1]; LEVELS.forEach(([x, n]) => { if (xp >= x) t = n; }); return t; }, toast });
    if (id === 'cau-chuyen') { if (!built.story) { buildStory(); built.story = 1; } drawStage(); }
    if (id === 'nhan-vat' && !built.cast) { buildCast(); built.cast = 1; }
    if (id === 'thu' && !built.mail) { buildMail(); built.mail = 1; }
    if (id === 'code' && !built.code) { buildCode(); built.code = 1; }
    if (id === 'tu-go' && !built.typing) { initTyping($('#tu-go'), { esc, rich, award, isDone: (k) => !!P.done[k] }); built.typing = 1; }
    if (id === 'phong-thu' && !labStarted) { labStarted = true; initSim($('#simRoot')); buildMissions(); missionTimer = setInterval(checkMissions, 600); }
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  const go = (id) => { if (location.hash.slice(1) === id) show(id); else location.hash = id; };

  /* ================= bản đồ ================= */
  function renderMap() {
    const st = [
      { id: 'nhan-vat', icon: 'chip', title: 'Gặp 7 nhân vật', desc: 'Ai làm gì trong hệ thống? Bấm từng nhân vật để gặp họ.', done: count('met:') + count('cast:'), total: 13 },
      { id: 'cau-chuyen', icon: 'flow', title: 'Xem 7 câu chuyện', desc: 'Một số đo đi từ cảm biến lên web thế nào? Xem từng bước, rồi thử tự xếp lại.', done: count('story:') + count('order:'), total: 14 },
      { id: 'thu', icon: 'mail', title: 'Đọc thư và gói tin', desc: 'Mở một lá thư MQTT, một gói byte, và thử thay đổi số trong đó.', done: count('mail:'), total: 7 },
      { id: 'phong-thu', icon: 'play', title: 'Phòng thử nghiệm', desc: 'Hệ thống ảo chạy ngay trên trang. Làm nó hỏng, rồi xem nó tự xoay xở.', done: count('m-'), total: MISSIONS.length },
      { id: 'code', icon: 'code', title: 'Giải mã code', desc: '7 đoạn code thật, dịch từng dòng sang tiếng Việt, kèm câu đố.', done: count('codeq:'), total: 14 },
      { id: 'tu-go', icon: 'code', title: 'Tự gõ code', desc: 'Tự gõ từng dòng của 5 hàm thật. Dòng nào đúng thì chạy ngay trên phần cứng ảo.', done: count('typed:'), total: TYPING_LABS.reduce((n, l) => n + l.lines.length, 0) },
      { id: 'tu-dien', icon: 'book', title: 'Sưu tầm từ vựng', desc: 'Mỗi thuật ngữ bạn bấm vào sẽ thành một thẻ từ vựng.', done: count('term:'), total: GLOSSARY.length },
    ];
    const l = levelInfo();
    $('#ban-do').innerHTML = `
      <div class="card hero"><div><h2>Chào bạn, kỹ sư trực vườn!</h2>
        <p class="lead">Một cái cây cần được tưới đúng lúc. Phía sau việc đó là cả một hệ thống: cảm biến, chip, bưu điện, bộ não và cuốn sổ. Ở đây bạn sẽ học nó bằng cách <b>bấm, thử và phá</b>, không phải đọc lý thuyết dài.</p></div>
        <div class="howto"><div><b>1</b>Bấm thử mọi thứ có viền sáng hoặc nút bấm.</div><div><b>2</b>Chữ có <span class="term demo">gạch chân vàng</span> là thuật ngữ. Bấm vào để xem giải thích, mỗi từ mới được thưởng điểm.</div><div><b>3</b>Làm đố vui và nhiệm vụ để lên cấp. Đoán sai không bị trừ điểm.</div></div></div>
      <div class="lvcard card"><div><b>Cấp ${l.lv}: ${l.title}</b><span class="hint">${l.next ? ` · còn ${l.next - P.xp} XP để lên cấp tiếp` : ' · bạn đã đạt cấp cao nhất!'}</span></div><div class="bar big"><i style="width:${l.pct}%"></i></div></div>
      <div class="stations">${st.map((s, i) => { const pc = Math.round(Math.min(1, s.done / s.total) * 100); return `<a class="station card${pc === 100 ? ' full' : ''}" href="#${s.id}"><span class="sn">${i + 1}</span><svg class="ico big" aria-hidden="true"><use href="#i-${s.icon}"/></svg><h3>${s.title}</h3><p>${s.desc}</p><div class="bar"><i style="width:${pc}%"></i></div><small>${s.done}/${s.total} ${pc === 100 ? '· hoàn thành' : ''}</small></a>`; }).join('')}</div>
      <div class="card"><h3>Nên bắt đầu từ đâu?</h3><p class="lead">Nếu bạn chưa biết gì về code: đi theo thứ tự 1, 2, 3, 4. Phần "Giải mã code" để sau cùng, khi bạn đã quen các nhân vật và câu chuyện.</p><div class="row" style="margin-top:10px"><button type="button" class="ghost" id="resetP">Chơi lại từ đầu</button></div></div>`;
    let armed = false; $('#resetP').addEventListener('click', (e) => { if (!armed) { armed = true; e.target.textContent = 'Bấm lần nữa để xoá hết điểm'; e.target.classList.add('danger'); return; } P = { xp: 0, done: {} }; save(); hud(); renderMap(); toast('Đã xoá điểm, bắt đầu lại!'); });
  }

  /* ================= nhân vật ================= */
  const A = { nodes: [['sensors', 16, 90], ['uno', 246, 90], ['esp', 476, 90], ['mqtt', 706, 90], ['srv', 936, 90], ['db', 936, 320], ['web', 706, 320]], w: 150, h: 84,
    links: [
      { a: 'sensors', b: 'uno', label: 'dây|tín hiệu', up: 'Cảm biến đưa tín hiệu cho Uno đọc, mỗi 2 giây.', down: 'Uno bật bơm và đèn.' },
      { a: 'uno', b: 'esp', label: 'I²C|(2 sợi dây)', up: 'Uno đưa ESP32 một gói 11 byte. Đây không phải chữ JSON mà là các số.', down: 'ESP32 gửi Uno lệnh dài 4 byte.' },
      { a: 'esp', b: 'mqtt', label: 'MQTT|mã hoá TLS', up: 'ESP32 bỏ lá thư số đo vào hộp thư sensor trên EMQX.', down: 'EMQX chuyển lệnh bơm cho ESP32, vì ESP32 đã đăng ký nhận.' },
      { a: 'mqtt', b: 'srv', label: 'MQTT|mã hoá TLS', up: 'EMQX chuyển lá thư cho server, vì server đã đăng ký nhận hộp thư sensor.', down: 'Server bỏ lệnh bơm vào hộp thư pump/set của EMQX.' },
      { a: 'srv', b: 'db', label: 'SQL', up: 'Server ghi số đo vào cuốn sổ.', down: 'Server hỏi sổ để lấy lịch sử.' },
      { a: 'srv', b: 'web', label: 'HTTP|+ SSE', up: 'Server đẩy số mới xuống trang web, trong chưa đầy 2 giây.', down: 'Bạn bấm nút trên web, trang gửi yêu cầu cho server.' },
    ] };
  const TAGNICK = { sensors: 'Đất, cây, bơm', uno: 'Người đo đạc', esp: 'Người đưa thư', mqtt: 'Bưu điện', srv: 'Bộ não', db: 'Cuốn sổ', web: 'Màn hình' };
  const aPos = Object.fromEntries(A.nodes.map(([id, x, y]) => [id, { x, y }]));
  const ctr = (id) => ({ x: aPos[id].x + A.w / 2, y: aPos[id].y + A.h / 2 });
  function edge(a, b) {
    const ca = ctr(a), cb = ctr(b);
    if (Math.abs(ca.y - cb.y) < 10) { const d = ca.x < cb.x ? 1 : -1; return [ca.x + d * A.w / 2, ca.y, cb.x - d * A.w / 2, cb.y]; }
    const d = ca.y < cb.y ? 1 : -1;
    if (Math.abs(ca.x - cb.x) < 10) return [ca.x, ca.y + d * A.h / 2, cb.x, cb.y - d * A.h / 2];
    return [ca.x - 30, ca.y + d * A.h / 2, cb.x + 30, cb.y - d * A.h / 2];
  }
  function buildCast() {
    $('#nhan-vat').innerHTML = `<div class="card"><h2>Gặp các nhân vật</h2><p class="lead">Hệ thống có 7 "nhân vật". <b>Bấm vào từng khối</b> để gặp họ (mỗi nhân vật mới được thưởng điểm). Rồi bấm hai nút bên dưới để xem một tin nhắn đi qua họ.</p></div>
      <div class="card diagram-card"><div class="row between"><div class="btns"><button id="goUp" type="button">Tin số đo đi lên</button><button id="goDown" type="button" class="alt">Lệnh bơm đi xuống</button></div><p id="caption" class="caption" role="status">Bấm một nút để xem chạy thử.</p></div>
      <svg id="arch" viewBox="0 0 1100 450" role="img" aria-label="Sơ đồ 7 nhân vật của hệ thống"></svg></div>
      <div id="nodeInfo" class="card nodeinfo"></div>
      <div class="card"><h3>Đố vui: ai làm việc này?</h3><div id="castQuiz"></div></div>`;
    const svg = $('#arch'); let h = `<rect class="zone" x="6" y="48" width="646" height="190" rx="16"/><text class="zlabel" x="22" y="68">TẠI VƯỜN (phần cứng thật)</text><rect class="zone" x="664" y="48" width="430" height="394" rx="16"/><text class="zlabel" x="680" y="68">TRÊN MẠNG (đám mây, hoặc laptop)</text>`;
    A.links.forEach((l, i) => { const [x1, y1, x2, y2] = edge(l.a, l.b); h += `<path id="al${i}" class="link" d="M${x1} ${y1} L${x2} ${y2}"/>`;
      const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2, vert = Math.abs(x1 - x2) < 140 && Math.abs(y1 - y2) > 40, ls = l.label.split('|');
      h += `<text class="ltxt" text-anchor="${vert ? 'start' : 'middle'}">${ls.map((t, k) => `<tspan x="${tx + (vert ? 12 : 0)}" y="${vert ? ty - 6 + k * 14 : ty - 10 - (ls.length - 1 - k) * 14}">${esc(t)}</tspan>`).join('')}</text>`; });
    A.nodes.forEach(([id, x, y]) => { const n = NODES[id];
      h += `<g class="node" data-id="${id}" tabindex="0" role="button" aria-label="Gặp ${esc(n.name)}"><rect class="box" x="${x}" y="${y}" width="${A.w}" height="${A.h}" rx="14" stroke="${n.color}"/>
        <use href="#i-${n.icon}" x="${x + 10}" y="${y + 10}" width="28" height="28"/><text class="nm" x="${x + 44}" y="${y + 30}">${esc(n.name)}</text>
        <text class="nick" x="${x + 12}" y="${y + 58}" fill="${n.color}">${esc(TAGNICK[id])}</text><text class="met" id="met-${id}" x="${x + A.w - 12}" y="${y + 74}" text-anchor="end"></text></g>`; });
    h += '<circle id="apkt" class="pkt" r="9" cx="-50" cy="-50"/>'; svg.innerHTML = h;
    $$('.node', svg).forEach((g) => { const pick = () => pickNode(g.dataset.id); g.addEventListener('click', pick); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }); });
    $('#goUp').addEventListener('click', () => runPacket([0, 1, 2, 3, 5], 'up')); $('#goDown').addEventListener('click', () => runPacket([5, 3, 2, 1, 0], 'down'));
    A.nodes.forEach(([id]) => markMet(id)); pickNode('esp');
    quiz($('#castQuiz'), QUIZ_CAST, 'cast:q', 10, 'Đúng một câu đố nhân vật');
  }
  function markMet(id) { const t = $('#met-' + id); if (t) t.textContent = P.done['met:' + id] ? '✓ đã gặp' : ''; }
  function pickNode(id) {
    $$('#arch .node').forEach((g) => g.classList.toggle('sel', g.dataset.id === id));
    const n = NODES[id], k = NICK[id];
    $('#nodeInfo').innerHTML = `<h3><svg class="ico" aria-hidden="true"><use href="#i-${n.icon}"/></svg>${esc(n.name)} <span class="nickbig">"${esc(k.nick)}"</span></h3>
      <div class="three"><div><small>Làm gì</small><p>${rich(k.job)}</p></div><div><small>Thêm một điều hay</small><p>${rich(k.extra)}</p></div><div><small>Không làm gì</small><p>${rich(k.dont)}</p></div></div><p class="where">Nằm ở: ${esc(n.where)}</p>`;
    award('met:' + id, 5, 'Đã gặp: ' + n.name); markMet(id);
  }
  let anim = null;
  function runPacket(order, dir) {
    if (anim) cancelAnimationFrame(anim);
    const seq = dir === 'up' ? order : order; const dot = $('#apkt'); let k = 0;
    const next = () => {
      if (k >= seq.length) { dot.setAttribute('cx', -50); $('#caption').textContent = 'Xong! Bấm nút để xem lại.'; $$('#arch .link').forEach((p) => p.classList.remove('hot')); return; }
      const i = seq[k], l = A.links[i], rev = dir !== 'up';
      $$('#arch .link').forEach((p, j) => p.classList.toggle('hot', j === i));
      $('#caption').textContent = `${k + 1}/${seq.length}. ${rev ? l.down : l.up}`;
      const [x1, y1, x2, y2] = edge(l.a, l.b); const start = performance.now();
      const loop = (now) => { const p = Math.min(1, (now - start) / 1700), q = rev ? 1 - p : p; dot.setAttribute('cx', x1 + (x2 - x1) * q); dot.setAttribute('cy', y1 + (y2 - y1) * q); if (p < 1) anim = requestAnimationFrame(loop); else { k++; setTimeout(next, 350); } };
      anim = requestAnimationFrame(loop);
    };
    next();
  }

  /* ================= câu chuyện ================= */
  let sf = FLOWS[0], si = 0, sTimer = null;
  function buildStory() {
    $('#cau-chuyen').innerHTML = `<div class="card"><h2>Xem câu chuyện</h2><p class="lead">Chọn một câu chuyện. Bấm <b>Bước kế tiếp</b> để xem lá thư chạy từ nhân vật này sang nhân vật khác. Muốn biết kỹ hơn thì mở phần "Muốn biết kỹ hơn". Xem hết một câu chuyện được thưởng điểm.</p><div id="flowTabs" class="chips" role="tablist"></div></div>
      <div class="card stage"><div class="stage-top"><p id="flowSummary" class="lead"></p></div><div id="cast" class="cast"></div><div id="bubble" class="bubble" aria-live="polite"></div>
        <div class="row between"><div class="btns"><button id="fPrev" type="button" class="ghost">Bước trước</button><button id="fNext" type="button">Bước kế tiếp</button><button id="fAuto" type="button" class="alt">Tự chạy</button></div><div id="dots" class="dots"></div></div></div>
      <div class="card"><div class="row between"><div><h3 style="margin:0">Thử thách: xếp lại các bước</h3><p class="hint">Các bước bị xáo trộn. Bấm theo đúng thứ tự mà lá thư đi qua.</p></div><button id="gameBtn" type="button" class="alt">Chơi thử thách</button></div><div id="game"></div></div>`;
    $('#cast').innerHTML = `<div id="env" class="env" aria-hidden="true"><svg class="ico" style="margin:0;width:100%;height:100%"><use href="#i-mail"/></svg></div>` + LANES.map((l) => `<div class="ccard" data-id="${l.id}" style="--c:${l.color}"><svg class="ico" aria-hidden="true"><use href="#i-${l.icon}"/></svg><b>${esc(TAGNICK[l.id === 'esp' ? 'esp' : l.id])}</b><small>${esc(NODES[l.id].name)}</small><i class="think"></i></div>`).join('');
    $('#flowTabs').innerHTML = FLOWS.map((f) => `<button class="chip${f === sf ? ' on' : ''}" data-f="${f.id}" type="button" role="tab">${esc(FLOW_META[f.id].title)}<small id="chk-${f.id}">${P.done['story:' + f.id] ? '✓' : ''}</small></button>`).join('');
    $$('#flowTabs .chip').forEach((b) => b.addEventListener('click', () => { stopAuto(); sf = FLOWS.find((f) => f.id === b.dataset.f); si = 0; $$('#flowTabs .chip').forEach((x) => x.classList.toggle('on', x === b)); $('#game').innerHTML = ''; drawStage(); }));
    $('#fPrev').addEventListener('click', () => { stopAuto(); if (si > 0) { si--; drawStage(); } });
    $('#fNext').addEventListener('click', () => { stopAuto(); if (si < sf.steps.length - 1) { si++; drawStage(); } });
    $('#fAuto').addEventListener('click', () => { if (sTimer) return stopAuto(); if (si >= sf.steps.length - 1) { si = 0; drawStage(); } $('#fAuto').textContent = 'Dừng'; sTimer = setInterval(() => { if (si < sf.steps.length - 1) { si++; drawStage(); } else stopAuto(); }, 4200); });
    $('#gameBtn').addEventListener('click', startOrder);
    window.addEventListener('resize', () => { if (!$('#cau-chuyen').hidden) drawStage(true); });
  }
  function stopAuto() { if (sTimer) { clearInterval(sTimer); sTimer = null; } const b = $('#fAuto'); if (b) b.textContent = 'Tự chạy'; }
  function cardCenter(id) { const c = $('#cast').getBoundingClientRect(), r = $(`.ccard[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left - c.left + r.width / 2 - 20, y: r.top - c.top - 30 }; }
  function drawStage(noAnim) {
    if (!built.story) return;
    const s = sf.steps[si], [head, say] = SIMPLE[sf.id][si]; const total = sf.steps.length;
    $('#flowSummary').innerHTML = rich(FLOW_META[sf.id].summary);
    $$('.ccard').forEach((c) => { c.classList.toggle('from', c.dataset.id === s.f); c.classList.toggle('to', c.dataset.id === s.t && s.t !== s.f); c.classList.toggle('self', s.f === s.t && c.dataset.id === s.f); });
    const env = $('#env'); env.classList.toggle('err', !!s.alt);
    if (s.f === s.t) { const p = cardCenter(s.f); env.style.transition = 'none'; env.style.transform = `translate(${p.x}px, ${p.y}px) scale(.7)`; env.style.opacity = '.0'; }
    else { const a = cardCenter(s.f), b = cardCenter(s.t); env.style.transition = 'none'; env.style.opacity = '1'; env.style.transform = `translate(${a.x}px, ${a.y}px)`; void env.offsetWidth;
      if (noAnim) env.style.transform = `translate(${b.x}px, ${b.y}px)`; else { env.style.transition = 'transform 1.1s ease-in-out'; env.style.transform = `translate(${b.x}px, ${b.y}px)`; } }
    const who = s.f === s.t ? `${TAGNICK[s.f]} tự làm việc này` : `${TAGNICK[s.f]} → ${TAGNICK[s.t]}`;
    $('#bubble').className = 'bubble' + (s.alt ? ' err' : '');
    $('#bubble').innerHTML = `<div class="bn">Bước ${si + 1}/${total}${s.alt ? ' · nhánh lỗi' : ''}</div><h3>${esc(head)}</h3><p class="who">${esc(who)}${s.time ? ` · <span class="tag">${esc(s.time)}</span>` : ''}</p><p class="say">${rich(say)}</p>
      <details><summary>Muốn biết kỹ hơn</summary><p>${rich(s.detail || '')}</p>${s.topic ? `<p class="mono small">Topic hoặc địa chỉ: ${esc(s.topic)}</p>` : ''}${s.payload ? `<pre>${esc(s.payload)}</pre>` : ''}</details>`;
    $('#dots').innerHTML = sf.steps.map((st, i) => `<button type="button" class="dot${i === si ? ' on' : ''}${i < si ? ' past' : ''}${st.alt ? ' alt' : ''}" data-i="${i}" aria-label="Bước ${i + 1}"></button>`).join('');
    $$('#dots .dot').forEach((d) => d.addEventListener('click', () => { stopAuto(); si = +d.dataset.i; drawStage(); }));
    $('#fPrev').disabled = si === 0; $('#fNext').disabled = si >= total - 1;
    if (si >= total - 1 && award('story:' + sf.id, 10, 'Xem hết câu chuyện')) { const c = $('#chk-' + sf.id); if (c) c.textContent = '✓'; }
  }
  function startOrder() {
    stopAuto(); const idx = sf.steps.map((s, i) => i).filter((i) => !sf.steps[i].alt); let need = 0, tries = 0; const placed = [];
    let pool = shuffle(idx);
    const box = $('#game');
    function render(msg, bad) {
      if (need >= idx.length) {
        const fresh = award('order:' + sf.id, tries === 0 ? 20 : 15, 'Xếp đúng câu chuyện');
        box.innerHTML = `<div class="gamebox win"><h4>Hoàn thành! ${tries === 0 ? 'Không nhầm lần nào.' : 'Nhầm ' + tries + ' lần, nhưng bạn đã xếp đúng.'}</h4><ol class="placed">${placed.map((i) => `<li>${esc(SIMPLE[sf.id][i][0])}</li>`).join('')}</ol><button type="button" id="again" class="alt">Chơi lại</button></div>`;
        $('#again').addEventListener('click', startOrder); return;
      }
      box.innerHTML = `<div class="gamebox"><div class="gcol"><h4>Bạn đã xếp (${placed.length}/${idx.length})</h4><ol class="placed">${placed.map((i) => `<li>${esc(SIMPLE[sf.id][i][0])}</li>`).join('')}</ol></div>
        <div class="gcol"><h4>Bước nào xảy ra tiếp theo?</h4><div class="pool">${pool.map((i) => `<button type="button" class="pick" data-i="${i}">${esc(SIMPLE[sf.id][i][0])}</button>`).join('')}</div><p class="gmsg${bad ? ' bad' : ''}">${msg || ''}</p></div></div>`;
      $$('.pick', box).forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.i;
        if (i === idx[need]) { placed.push(i); pool = pool.filter((x) => x !== i); need++; render('Đúng rồi!', false); }
        else { tries++; b.classList.add('shake'); $('.gmsg', box).textContent = 'Chưa phải bước tiếp theo, thử bước khác. Gợi ý: nghĩ xem ai đã nhận được lá thư trước đó.'; $('.gmsg', box).className = 'gmsg bad'; setTimeout(() => b.classList.remove('shake'), 500); }
      }));
    }
    render('');
  }

  /* ================= đọc thư ================= */
  function buildMail() {
    const fields = [['soil', 42, 'Độ ẩm đất: 42%. Số càng cao đất càng ướt.'], ['raw', 610, 'Số thô cảm biến trả về (ADC). Khoảng 300 là ướt, 950 là khô. Server quy ra phần trăm từ số này.'], ['temp', 28.5, 'Nhiệt độ 28,5 độ C.'], ['pwm', 0, 'Công suất bơm lúc này, tính theo phần trăm. 0 nghĩa là bơm đang tắt.'], ['led', 2, 'Đèn đang sáng: 0 tắt, 1 đỏ (đất khô), 2 xanh (đủ nước), 3 vàng (quá ẩm).'], ['uno', true, 'true nghĩa là ESP32 đang nói chuyện bình thường với Uno. false là mất liên lạc.'], ['limited', false, 'Uno có đang bị giới hạn bơm không (do bơm chạy quá lâu)? false là không.']];
    const seen = new Set();
    $('#thu').innerHTML = `<div class="card"><h2>Đọc thư và gói tin</h2><p class="lead">Mọi thứ trong hệ thống đều là "thư". Phần này cho bạn mở thư ra đọc.</p></div>
      <div class="grid2"><div class="card"><h3>1. Lá thư số đo (JSON)</h3><p class="hint">Bấm vào từng dòng để biết nó nghĩa là gì. Đọc đủ cả 7 dòng được thưởng điểm.</p><div class="jsonbox" id="json"></div><p id="jsonInfo" class="frame-info">Bấm một dòng ở trên.</p></div>
      <div class="card"><h3>2. Thử đổi số xem sao</h3><p class="hint">Kéo thanh trượt độ ẩm và xem lá thư đổi theo. Ở đây ngưỡng thấp là 30% và ngưỡng cao là 60%.</p><div class="ctl"><label for="mSoil">Độ ẩm đất</label><input id="mSoil" type="range" min="0" max="100" value="42"><output id="mSoilO">42%</output></div><pre id="mJson" class="demobox"></pre><p id="mWhy" class="frame-info"></p></div></div>
      <div class="card"><h3>3. Các hộp thư (topic) của hệ thống</h3><p class="hint">Chữ "btl/tuoicay03/" ở đầu mỗi hộp thư là tên dự án và tên thiết bị. Phần sau là tên hộp thư.</p><div class="table-box"><table class="tbl"><thead><tr><th>Hộp thư</th><th>Ai gửi, ai nhận</th><th>Dùng để</th></tr></thead><tbody>
        ${[['sensor', 'ESP32 → server', 'Gửi số đo mỗi 2 giây'], ['pump/set', 'server → ESP32', 'Ra lệnh bật hoặc tắt bơm (có cmdId)'], ['pump/state', 'ESP32 → server', 'Báo bơm đã chạy chưa (kèm đúng cmdId đó)'], ['wifi/set', 'server → ESP32', 'Yêu cầu đổi sang Wi-Fi mới'], ['wifi/result', 'ESP32 → server', 'Báo đổi Wi-Fi được hay không'], ['status', 'ESP32 hoặc EMQX → server', 'online hoặc offline']].map(([t, d, u]) => `<tr><td><code>${t}</code></td><td class="dir">${d}</td><td>${rich(u)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>4. Gói byte giữa Uno và ESP32 (không phải JSON)</h3><p class="hint">Hai chip này nói chuyện bằng các con số cố định, không phải chữ. Rê chuột (hoặc bấm) vào từng byte. Xem đủ 11 byte được thưởng điểm.</p><div id="frame" class="frame"></div><p id="frameInfo" class="frame-info"></p></div>
      <div class="card"><h3>Đố vui</h3><div id="mailQuiz"></div></div>`;
    const jb = $('#json'); jb.innerHTML = '<div class="jl">{</div>' + fields.map(([k, v], i) => `<button type="button" class="jl field" data-i="${i}"><span class="jk">"${k}"</span>: <span class="jv">${JSON.stringify(v)}</span>${i < fields.length - 1 ? ',' : ''}</button>`).join('') + '<div class="jl">}</div>';
    $$('.field', jb).forEach((b) => b.addEventListener('click', () => { const f = fields[+b.dataset.i]; $$('.field', jb).forEach((x) => x.classList.toggle('on', x === b)); $('#jsonInfo').innerHTML = `<b>"${f[0]}"</b>: ${rich(f[2])}`; seen.add(f[0]); b.classList.add('seen'); if (seen.size === fields.length) award('mail:fields', 10, 'Đọc hết lá thư'); }));
    const upd = () => { const s = +$('#mSoil').value, raw = Math.round(950 - s * 6.5), led = s < 30 ? 1 : s > 60 ? 3 : 2; $('#mSoilO').textContent = s + '%';
      $('#mJson').textContent = `{\n  "soil": ${s},\n  "raw": ${raw},\n  "temp": 28.5,\n  "pwm": 0,\n  "led": ${led},\n  "uno": true\n}`;
      $('#mWhy').innerHTML = `Số ADC thô = ${raw}. ${s < 30 ? `${s}% nhỏ hơn 30% nên đất <b>khô</b>, đèn <b>đỏ</b> (led = 1). Ở chế độ Tự động, server sẽ ra lệnh bơm.` : s > 60 ? `${s}% lớn hơn 60% nên đất <b>quá ẩm</b>, đèn <b>vàng</b> (led = 3).` : `${s}% nằm giữa 30% và 60% nên đất <b>đủ nước</b>, đèn <b>xanh</b> (led = 2).`}`; };
    $('#mSoil').addEventListener('input', upd); upd();
    // gói byte
    const b = [0xA1, 42, 610 & 255, 610 >> 8, 285 & 255, 285 >> 8, 204, 1, 0, 17]; let x = 0; b.forEach((v) => { x ^= v; }); b.push(x);
    const info = [['Tem đầu gói', 'Luôn là 0xA1 (số 161). Để ESP32 nhận ra đây đúng là gói của Uno chứ không phải nhiễu.'], ['Độ ẩm %', '42 (viết 0x2A trong hệ 16). Giá trị 255 nghĩa là cảm biến lỗi, không đo được.'], ['ADC phần thấp', 'Số ADC thô 610 không vừa trong một byte (tối đa 255) nên chia làm hai byte. Đây là byte thấp: 0x62.'], ['ADC phần cao', 'Byte cao là 0x02. Ghép lại: 2 × 256 + 98 = 610.'], ['Nhiệt độ phần thấp', 'Nhiệt độ nhân 10 để khỏi dùng số thập phân: 28,5 thành 285. Byte thấp là 0x1D.'], ['Nhiệt độ phần cao', 'Byte cao là 0x01. Ghép: 1 × 256 + 29 = 285, chia 10 được 28,5 độ C.'], ['Công suất bơm', 'Từ 0 đến 255. 204 ứng với 80%.'], ['Đèn', '0 tắt, 1 đỏ, 2 xanh, 3 vàng.'], ['Giới hạn', '1 nếu Uno đã tự cắt bơm vì chạy quá 60 giây.'], ['Số thứ tự', 'Tăng 1 mỗi lần Uno đo mới. Đứng yên quá 6 giây nghĩa là Uno đã đứng.'], ['Checksum', 'Trộn 10 byte trước bằng phép XOR. ESP32 tính lại, sai thì bỏ cả gói. Ở đây là 0x' + x.toString(16).toUpperCase().padStart(2, '0') + '.']];
    const fb = $('#frame'), out = $('#frameInfo'), vis = new Set();
    fb.innerHTML = b.map((v, i) => `<div class="byte" tabindex="0" data-i="${i}"><b>${v.toString(16).toUpperCase().padStart(2, '0')}</b><span>${info[i][0]}</span></div>`).join('');
    const showB = (i) => { fb.querySelectorAll('.byte').forEach((e, j) => e.classList.toggle('on', j === +i)); vis.add(+i); fb.children[i].classList.add('seen'); out.innerHTML = `<b>${esc(info[i][0])}</b>: ${rich(info[i][1])}<br><span class="mono">Dạng nhị phân: ${b[i].toString(2).padStart(8, '0')} (thập phân ${b[i]}).</span>`; if (vis.size === b.length) award('mail:bytes', 10, 'Xem hết 11 byte'); };
    $$('.byte', fb).forEach((e) => { e.addEventListener('mouseenter', () => showB(e.dataset.i)); e.addEventListener('focus', () => showB(e.dataset.i)); e.addEventListener('click', () => showB(e.dataset.i)); });
    out.textContent = 'Rê chuột vào một byte.';
    quiz($('#mailQuiz'), QUIZ_MAIL, 'mail:q', 10, 'Đúng một câu đố về thư');
  }

  /* ================= phòng thử nghiệm: nhiệm vụ ================= */
  function buildMissions() {
    $('#missionBox').innerHTML = `<div class="card"><div class="row between"><div><h2>Phòng thử nghiệm</h2><p class="lead">Đây là hệ thống ảo chạy ngay trên trang này. Hãy làm nó gặp sự cố rồi xem nó xoay xở. Làm xong nhiệm vụ nào, nhiệm vụ đó tự được tích.</p></div><div class="mcount"><b id="mDone">0</b>/${MISSIONS.length}<small>nhiệm vụ</small></div></div><ol id="missions" class="missions"></ol></div>`;
    renderMissions();
  }
  function renderMissions() {
    const next = MISSIONS.find((m) => !P.done[m.id]);
    $('#missions').innerHTML = MISSIONS.map((m) => { const d = !!P.done[m.id]; return `<li class="${d ? 'ok' : m === next ? 'now' : ''}"><span class="mk">${d ? '✓' : ''}</span><div><b>${esc(m.title)}</b> <span class="xpb">+${m.xp} XP</span>${(m === next || d) ? `<p class="hint">${rich(m.hint)}</p>` : `<details><summary class="hint">Xem gợi ý</summary><p class="hint">${rich(m.hint)}</p></details>`}</div></li>`; }).join('');
    $('#mDone').textContent = MISSIONS.filter((m) => P.done[m.id]).length;
  }
  function checkMissions() {
    const root = $('#simRoot'); if (!root.__sim) return; const S = root.__sim.S; let changed = false;
    MISSIONS.forEach((m) => { if (!P.done[m.id]) { let ok = false; try { ok = m.check(S); } catch (e) { ok = false; } if (ok) { award(m.id, m.xp, 'Nhiệm vụ: ' + m.title); changed = true; } } });
    if (changed) renderMissions();
  }

  /* ================= giải mã code ================= */
  const KW = new Set('if else for while return const void bool int char class new this true false null nullptr uint8_t uint32_t int32_t size_t String static'.split(' '));
  let curSnip = SNIPPETS[0], selLine = null, sideFlow = null, showVi = true;
  function tokenize(line) {
    const re = /\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|0x[0-9A-Fa-f]+|\d+(?:\.\d+)?|[A-Za-z_]\w*|\?\?=|\?\.|===|\^=|\|\||&&|!=|==|<=|>=|\S|\s+/g;
    const out = []; let m; while ((m = re.exec(line))) out.push(m[0]);
    const tips = curSnip.tips; for (let i = 0; i + 2 < out.length; i++) { const k = out[i] + out[i + 1] + out[i + 2]; if (out[i + 1] === '.' && tips[k]) out.splice(i, 3, k); }
    return out;
  }
  function tipFor(t) { const tips = curSnip.tips; if (tips[t]) return tips[t]; const q = t.replace(/^['"]|['"]$/g, ''); return tips[q] && /^['"]/.test(t) ? tips[q] : null; }
  function buildCode() {
    $('#code').innerHTML = `<div class="card"><h2>Giải mã code</h2><p class="lead">Đây là code thật của dự án. Bạn <b>không cần biết lập trình</b> để đọc: mỗi dòng đã được dịch sang tiếng Việt ngay bên dưới. Hãy đọc phần dịch trước, rồi mới nhìn code.</p><div id="snipTabs" class="chips" role="tablist"></div></div>
      <div class="card codecard"><div class="row between"><h3 id="codeTitle" style="margin:0"></h3><span id="codeFile" class="file"></span></div><p id="codeStory" class="story"></p>
        <div class="row between" style="margin-top:10px"><label class="switch"><input id="viTog" type="checkbox" checked> Hiện bản dịch tiếng Việt dưới mỗi dòng</label><span class="hint">Rê chuột vào chữ gạch vàng để xem nghĩa. Bấm vào một dòng để xem nó nằm ở đâu trong câu chuyện.</span></div>
        <div id="codeBox" class="code" role="group" aria-label="Đoạn code"></div></div>
      <div id="explain" class="card explain" aria-live="polite"></div>
      <div class="grid2"><div class="card"><h3 id="sideTitle">Câu chuyện tương ứng</h3><p id="sideReq" class="hint"></p><ol id="sideSteps" class="sidesteps"></ol><div class="row" style="margin-top:8px"><button id="toStory" type="button" class="alt">Xem câu chuyện này</button></div></div>
        <div class="card"><h3>Đố vui về đoạn code này</h3><div id="codeQuiz"></div></div></div>
      <div class="card soon"><h3><svg class="ico" aria-hidden="true"><use href="#i-bulb"/></svg>Đã hiểu code rồi? Thử tự gõ</h3><p class="hint">Sang màn "Tự gõ code": bạn gõ từng dòng của một hàm thật và xem phần cứng ảo chạy ngay bên cạnh.</p><div class="row" style="margin-top:8px"><button type="button" class="alt" id="toTyping">Đến màn Tự gõ code</button></div></div>`;
    $('#toTyping').addEventListener('click', () => go('tu-go'));
    $('#snipTabs').innerHTML = SNIPPETS.map((s) => `<button class="chip" data-s="${s.id}" type="button" role="tab">${esc(s.title)}<small>${QUIZ_CODE[s.id].filter((_, i) => P.done[`codeq:${s.id}:${i}`]).length}/${QUIZ_CODE[s.id].length}</small></button>`).join('');
    $$('#snipTabs .chip').forEach((b) => b.addEventListener('click', () => { curSnip = SNIPPETS.find((s) => s.id === b.dataset.s); $$('#snipTabs .chip').forEach((x) => x.classList.toggle('on', x === b)); drawCode(); }));
    $$('#snipTabs .chip')[0].classList.add('on');
    $('#viTog').addEventListener('change', (e) => { showVi = e.target.checked; $('#codeBox').classList.toggle('novi', !showVi); });
    $('#toStory').addEventListener('click', () => { const note = selLine && curSnip.notes[selLine]; const [fid, idx] = (note ? note.step : `${sideFlow}:0`).split(':'); sf = FLOWS.find((f) => f.id === fid) || FLOWS[0]; si = +idx || 0; if (!built.story) { buildStory(); built.story = 1; } $$('#flowTabs .chip').forEach((x) => x.classList.toggle('on', x.dataset.f === sf.id)); go('cau-chuyen'); });
    drawCode();
  }
  function drawCode() {
    const lines = curSnip.code.split('\n'), vi = CODE_VI[curSnip.id];
    $('#codeBox').innerHTML = lines.map((ln, i) => { const n = i + 1, has = curSnip.notes[n];
      const html = tokenize(ln).map((t) => { const tip = tipFor(t); let c = 'tk';
        if (/^\/\//.test(t)) c += ' cm'; else if (/^["']/.test(t)) c += ' str'; else if (/^(0x[0-9A-Fa-f]+|\d)/.test(t)) c += ' num'; else if (KW.has(t)) c += ' kw';
        if (tip) return `<span class="${c} tip" tabindex="0" data-t="${esc(t)}">${esc(t)}</span>`; return /^\s+$/.test(t) ? t : `<span class="${c}">${esc(t)}</span>`; }).join('');
      return `<div class="ln${has ? ' has' : ''}" data-n="${n}"><span class="no">${n}</span><div class="cell"><span class="src">${html}</span>${vi[i] ? `<span class="vi">${esc(vi[i])}</span>` : ''}</div></div>`; }).join('');
    $('#codeBox').classList.toggle('novi', !showVi);
    $$('#codeBox .tip').forEach((e) => { const f = () => showTip(e); e.addEventListener('mouseenter', f); e.addEventListener('focus', f); });
    $$('#codeBox .ln').forEach((e) => e.addEventListener('click', () => selectLine(+e.dataset.n)));
    $('#codeTitle').textContent = curSnip.title; $('#codeFile').textContent = curSnip.file; $('#codeStory').innerHTML = rich(CODE_STORY[curSnip.id]);
    const first = Object.keys(curSnip.notes)[0]; sideFlow = first ? curSnip.notes[first].step.split(':')[0] : FLOWS[0].id; selLine = null; buildSide();
    $('#explain').innerHTML = '<h3>Giải thích</h3><p class="hint">Rê chuột vào chữ gạch vàng, hoặc bấm vào một dòng có vạch xanh bên trái để xem nó làm gì.</p>';
    quiz($('#codeQuiz'), QUIZ_CODE[curSnip.id], `codeq:${curSnip.id}`, 10, 'Đúng một câu đố code', () => { $$('#snipTabs .chip').forEach((b) => { const s = SNIPPETS.find((x) => x.id === b.dataset.s); $('small', b).textContent = `${QUIZ_CODE[s.id].filter((_, i) => P.done[`codeq:${s.id}:${i}`]).length}/${QUIZ_CODE[s.id].length}`; }); });
  }
  function showTip(e) {
    $$('#codeBox .tip.on').forEach((x) => x.classList.remove('on')); e.classList.add('on'); const t = e.dataset.t;
    const note = selLine && curSnip.notes[selLine] ? `<div class="linenote"><b>Dòng ${selLine}:</b> ${rich(curSnip.notes[selLine].text)}</div>` : '';
    $('#explain').innerHTML = `<h3>Giải thích</h3><p><span class="tkname">${esc(t)}</span>${rich(tipFor(t))}</p>${note}`;
  }
  function selectLine(n) {
    selLine = n; $$('#codeBox .ln').forEach((e) => e.classList.toggle('sel', +e.dataset.n === n));
    const note = curSnip.notes[n]; if (note) { const [fid, idx] = note.step.split(':'); sideFlow = fid; buildSide(+idx); }
    const vi = CODE_VI[curSnip.id][n - 1];
    $('#explain').innerHTML = `<h3>Dòng ${n}</h3><p><code>${esc(curSnip.code.split('\n')[n - 1].trim())}</code></p>${vi ? `<p class="viline">Đọc là: ${esc(vi)}</p>` : ''}${note ? `<div class="linenote">${rich(note.text)}</div>` : '<p class="hint">Dòng này chưa có chú thích riêng. Hãy rê chuột vào các chữ gạch vàng.</p>'}`;
  }
  function buildSide(activeIdx) {
    const f = FLOWS.find((x) => x.id === sideFlow) || FLOWS[0];
    $('#sideTitle').textContent = 'Câu chuyện: ' + FLOW_META[f.id].title; $('#sideReq').textContent = 'Dòng code bạn bấm thuộc bước được tô vàng.';
    $('#sideSteps').innerHTML = f.steps.map((s, i) => `<li data-i="${i}" data-n="${i + 1}" class="${i === activeIdx ? 'on' : ''}${s.alt ? ' alt' : ''}">${esc(SIMPLE[f.id][i][0])}<span class="who">${esc(TAGNICK[s.f])}${s.f === s.t ? '' : ' → ' + esc(TAGNICK[s.t])}</span></li>`).join('');
    $$('#sideSteps li').forEach((li) => li.addEventListener('click', () => {
      const i = +li.dataset.i; $$('#sideSteps li').forEach((x) => x.classList.toggle('on', x === li)); const key = f.id + ':' + i; let hit = null;
      $$('#codeBox .ln').forEach((e) => { const nt = curSnip.notes[e.dataset.n]; const on = nt && nt.step === key; e.classList.toggle('sel', !!on); if (on && !hit) hit = +e.dataset.n; });
      $('#explain').innerHTML = `<h3>${esc(SIMPLE[f.id][i][0])}</h3><p>${rich(SIMPLE[f.id][i][1])}</p>${hit ? `<div class="linenote">Dòng code tương ứng được tô sáng (dòng ${hit}).</div>` : '<p class="hint">Đoạn code này không có dòng nào thuộc bước này.</p>'}`;
    }));
    const on = $('#sideSteps li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }

  /* ================= từ điển ================= */
  function renderDict() {
    const got = count('term:');
    $('#tu-dien').innerHTML = `<div class="card"><h2>Từ điển</h2><p class="lead">Đã sưu tầm <b>${got}/${GLOSSARY.length}</b> thẻ. Bấm vào một thẻ để đọc và nhận điểm. Trong các màn khác, bấm vào chữ gạch vàng cũng ra thẻ tương ứng.</p><div class="row"><input id="dq" type="text" placeholder="Tìm thuật ngữ..." aria-label="Tìm thuật ngữ"></div></div><div id="dgrid" class="dgrid"></div>`;
    const draw = (q) => { $('#dgrid').innerHTML = GLOSSARY.filter((g) => !q || (g.title + ' ' + g.what + ' ' + g.names.join(' ')).toLowerCase().includes(q)).map((g) => `<button type="button" class="dcard${P.done['term:' + g.id] ? ' got' : ''}" data-term="${g.id}"><b>${esc(g.title)}</b><span>${esc(g.what.length > 90 ? g.what.slice(0, 88) + '…' : g.what)}</span>${P.done['term:' + g.id] ? '<svg class="ico star" aria-hidden="true"><use href="#i-star"/></svg>' : ''}</button>`).join('') || '<p class="hint">Không tìm thấy.</p>'; $$('.dcard').forEach((c) => c.addEventListener('click', () => { openTerm(c.dataset.term); c.classList.add('got'); const b = $('#tu-dien .lead b'); if (b) b.textContent = count('term:') + '/' + GLOSSARY.length; })); };
    draw(''); $('#dq').addEventListener('input', (e) => draw(e.target.value.trim().toLowerCase()));
  }

  hud(); show(location.hash.slice(1) || 'ban-do');
  window.__app = { show, award, P: () => P };
})();
