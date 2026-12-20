(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /* ================= điểm, cấp độ ================= */
  const KEY = 'btl-tuoicay-nhom3-v2';
  let P = { xp: 0, done: {} };
  try { P = Object.assign(P, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* trình duyệt chặn lưu: vẫn dùng bình thường */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* bỏ qua */ } };
  const LEVELS = [[0, 'Mới bắt đầu'], [100, 'Sơ cấp'], [250, 'Trung cấp'], [450, 'Khá'], [750, 'Nâng cao'], [1100, 'Thành thạo']];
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
    const after = levelInfo(); toast(`+${xp} điểm · ${label}` + (after.lv > before ? ` · Lên cấp ${after.lv}: ${after.title}` : '')); return true;
  }
  const count = (prefix) => Object.keys(P.done).filter((k) => k.startsWith(prefix)).length;
  function mergeProgress(ids, xp) { ids.forEach((k) => { P.done[k] = 1; }); P.xp = xp; save(); hud(); }

  /* ================= thuật ngữ: bấm để xem ================= */
  const termMap = {}; GLOSSARY.forEach((g) => g.names.forEach((n) => { termMap[n.toLowerCase()] = g.id; }));
  const termRe = new RegExp('(?<![\\p{L}\\d_/.-])(' + Object.keys(termMap).sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}\\d_])', 'giu');
  // Văn bản trong dấu huyền (`) được hiển thị là mã; phần còn lại được tự gắn liên kết thuật ngữ ở lần xuất hiện đầu tiên.
  function rich(text) {
    const used = new Set();
    return String(text).split('`').map((seg, i) => {
      if (i % 2) return `<code>${esc(seg)}</code>`;
      return esc(seg).replace(termRe, (m) => { const id = termMap[m.toLowerCase()]; if (!id || used.has(id)) return m; used.add(id); return `<button type="button" class="term${P.done['term:' + id] ? ' got' : ''}" data-term="${id}">${m}</button>`; });
    }).join('');
  }
  function openTerm(id) {
    const g = GLOSSARY.find((x) => x.id === id); if (!g) return;
    const sh = $('#termSheet');
    sh.innerHTML = `<div class="ts-in"><button class="ts-x ghost" type="button" aria-label="Đóng">Đóng</button><h3>${esc(g.title)}</h3><p>${rich(g.what)}</p><p class="ts-here"><b>Trong hệ thống của nhóm:</b> ${rich(g.here)}</p><div class="row" style="margin-top:8px"><button type="button" class="alt" id="tsDeep">Học sâu: cơ chế và lý do</button></div></div>`;
    sh.hidden = false; $('.ts-x', sh).addEventListener('click', () => { sh.hidden = true; });
    $('#tsDeep', sh).addEventListener('click', () => { sh.hidden = true; go('kien-thuc/' + id); });
    if (award('term:' + id, 2, 'Thuật ngữ: ' + g.title)) $$('.term[data-term="' + id + '"]').forEach((b) => b.classList.add('got'));
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('.term'); if (t) openTerm(t.dataset.term); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#termSheet').hidden = true; });

  /* ================= câu hỏi trắc nghiệm ================= */
  function quiz(box, items, prefix, xp, label, onFinish) {
    let i = 0, ok = 0;
    function render() {
      if (i >= items.length) {
        box.innerHTML = `<div class="quiz done"><h4>Hoàn thành: đúng ngay lần chọn đầu ${ok}/${items.length} câu.</h4><p class="hint">${ok === items.length ? 'Bạn đã nắm chắc phần này.' : 'Bạn có thể làm lại để củng cố những câu chưa đúng ngay lần đầu.'}</p><button type="button" class="alt" id="qa">Làm lại</button></div>`;
        $('#qa', box).addEventListener('click', () => { i = 0; ok = 0; render(); }); if (onFinish) onFinish(); return;
      }
      const it = items[i]; const order = shuffle(it.opts.map((t, k) => ({ t, k }))); let tries = 0;
      box.innerHTML = `<div class="quiz"><div class="qhead">Câu ${i + 1}/${items.length}</div><h4>${rich(it.q)}</h4><div class="opts">${order.map((o) => `<button type="button" class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div><div class="qfb" aria-live="polite"></div><div class="qnext"></div></div>`;
      $$('.opt', box).forEach((b) => b.addEventListener('click', (ev) => {
        if (ev.target.closest('.term')) return;
        if (+b.dataset.k === it.a) {
          $$('.opt', box).forEach((x) => { x.disabled = true; }); b.classList.add('right'); if (tries === 0) ok++;
          award(`${prefix}:${i}`, tries === 0 ? xp : Math.ceil(xp / 2), label);
          $('.qfb', box).innerHTML = `<b>Đúng.</b> ${rich(it.why)}`; $('.qfb', box).className = 'qfb good';
          $('.qnext', box).innerHTML = `<button type="button" id="qn">${i + 1 < items.length ? 'Câu tiếp theo' : 'Xem kết quả'}</button>`; $('#qn', box).addEventListener('click', () => { i++; render(); }); $('#qn', box).focus();
        } else { tries++; b.disabled = true; b.classList.add('wrong'); $('.qfb', box).className = 'qfb bad'; $('.qfb', box).textContent = 'Chưa đúng. Hãy thử đáp án khác. Chọn sai không bị trừ điểm, nhưng điểm của câu này sẽ giảm một nửa.'; }
      }));
    }
    render();
  }

  // Một câu hỏi lẻ, không có màn tổng kết. Trả lời đúng lần đầu được đủ điểm, đúng sau khi sai được nửa điểm.
  function mcq(box, it, id, xp, label, onRight) {
    const order = shuffle(it.opts.map((t, k) => ({ t, k }))); let tries = 0;
    box.innerHTML = `<div class="quiz"><h4>${rich(it.q)}</h4><div class="opts">${order.map((o) => `<button type="button" class="opt" data-k="${o.k}">${esc(o.t)}</button>`).join('')}</div><div class="qfb" aria-live="polite"></div></div>`;
    $$('.opt', box).forEach((b) => b.addEventListener('click', (ev) => {
      if (ev.target.closest('.term')) return;
      if (+b.dataset.k === it.a) {
        $$('.opt', box).forEach((x) => { x.disabled = true; }); b.classList.add('right');
        award(id, tries === 0 ? xp : Math.ceil(xp / 2), label);
        $('.qfb', box).innerHTML = `<b>Đúng.</b> ${rich(it.why)}`; $('.qfb', box).className = 'qfb good'; if (onRight) onRight();
      } else { tries++; b.disabled = true; b.classList.add('wrong'); $('.qfb', box).className = 'qfb bad'; $('.qfb', box).textContent = 'Chưa đúng. Hãy đọc lại phần cơ chế ở trên và thử đáp án khác.'; }
    }));
  }

  /* ================= định tuyến ================= */
  const TABS = ['ban-do', 'nhan-vat', 'cau-chuyen', 'thu', 'phong-thu', 'code', 'tu-go', 'kien-thuc', 'xuong', 'ho-so'];
  const ALIAS = { 'tu-dien': 'kien-thuc' };
  const built = {}; let labStarted = false, missionTimer = null, know = null, shop = null;
  function show(raw) {
    const parts = String(raw || '').split('/'); let id = ALIAS[parts[0]] || parts[0], sub = parts[1] || '';
    if (!TABS.includes(id)) { id = 'ban-do'; sub = ''; }
    TABS.forEach((t) => { $('#' + t).hidden = t !== id; });
    $$('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === id));
    if (id === 'ban-do') renderMap();
    if (id === 'ho-so') initProfile($('#ho-so'), { esc, P: () => P, merge: mergeProgress, titleOf: (xp) => { let t = LEVELS[0][1]; LEVELS.forEach(([x, n]) => { if (xp >= x) t = n; }); return t; }, toast });
    if (id === 'cau-chuyen') { if (!built.story) { buildStory(); built.story = 1; } drawStage(); }
    if (id === 'nhan-vat' && !built.cast) { buildCast(); built.cast = 1; }
    if (id === 'thu' && !built.mail) { buildMail(); built.mail = 1; }
    if (id === 'code' && !built.code) { buildCode(); built.code = 1; }
    if (id === 'tu-go' && !built.typing) { initTyping($('#tu-go'), { esc, rich, award, isDone: (k) => !!P.done[k] }); built.typing = 1; }
    if (id === 'kien-thuc') { if (!built.know) { know = initKnowledge($('#kien-thuc'), core); built.know = 1; } know.open(sub); }
    if (id === 'xuong') { if (!built.shop) { shop = initWorkshop($('#xuong'), core); built.shop = 1; } shop.refresh(); }
    if (id === 'phong-thu' && !labStarted) { labStarted = true; initSim($('#simRoot')); buildMissions(); missionTimer = setInterval(checkMissions, 600); }
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  const go = (id) => { if (location.hash.slice(1) === id) show(id); else location.hash = id; };
  const core = { $, $$, esc, rich, award, quiz, mcq, toast, go, shuffle, count, P: () => P, isDone: (k) => !!P.done[k], save, hud };

  /* ================= bản đồ học tập ================= */
  function renderMap() {
    const WS = typeof WORKSHOP_META !== 'undefined' ? WORKSHOP_META : { total: 1 };
    const st = [
      { id: 'nhan-vat', icon: 'chip', title: 'Các thành phần', desc: 'Vai trò, nhiệm vụ và giới hạn của 7 thành phần: cảm biến, Arduino Uno, ESP32, EMQX, server, Supabase và giao diện web.', done: count('met:') + count('cast:'), total: 13 },
      { id: 'cau-chuyen', icon: 'flow', title: 'Luồng hoạt động', desc: '7 luồng xử lý: đo, điều khiển bơm, tự động, đổi Wi-Fi, mất kết nối, đăng nhập, thống kê. Xem từng bước và tự sắp xếp lại thứ tự.', done: count('story:') + count('order:'), total: 14 },
      { id: 'thu', icon: 'mail', title: 'Bản tin và khung dữ liệu', desc: 'Cấu trúc bản tin JSON, các topic MQTT và khung 11 byte giữa Uno và ESP32.', done: count('mail:'), total: 7 },
      { id: 'phong-thu', icon: 'play', title: 'Phòng thử nghiệm', desc: 'Hệ thống ảo chạy ngay trên trang. Tạo sự cố và quan sát cơ chế tự bảo vệ hoạt động.', done: count('m-'), total: MISSIONS.length },
      { id: 'code', icon: 'code', title: 'Giải mã code', desc: '7 đoạn code thật, mỗi dòng có diễn giải tiếng Việt và câu hỏi kiểm tra.', done: count('codeq:'), total: 14 },
      { id: 'tu-go', icon: 'code', title: 'Tự gõ code', desc: 'Tự viết từng dòng của 5 hàm thật. Dòng đúng được chạy ngay trên phần cứng ảo.', done: count('typed:'), total: TYPING_LABS.reduce((n, l) => n + l.lines.length, 0) },
      { id: 'kien-thuc', icon: 'book', title: 'Kiến thức nền', desc: 'Mỗi khái niệm có 6 lớp: định nghĩa, vai trò trong hệ thống, cơ chế, tự kiểm chứng, giới hạn và câu hỏi mở. Có thí nghiệm về ADC và cảm biến điện trở.', done: count('deep:'), total: GLOSSARY.length },
      { id: 'xuong', icon: 'map', title: 'Xưởng lắp ráp', desc: 'Kéo thả từng module để lắp thành hệ thống chạy được, rồi vận dụng cùng khung 6 tầng để thiết kế một hệ thống khác.', done: count('build:') + count('predict:') + count('gen:'), total: WS.total },
    ];
    const l = levelInfo();
    $('#ban-do').innerHTML = `
      <div class="card hero"><div><h2>Học hệ thống tưới cây thông minh</h2>
        <p class="lead">Hệ thống gồm cảm biến, hai vi điều khiển, máy trung chuyển bản tin MQTT, server, cơ sở dữ liệu và giao diện web. Trang này giúp bạn hiểu từng thành phần hoạt động thế nào, vì sao được thiết kế như vậy, và cuối cùng tự lắp lại cả hệ thống từ các module.</p></div>
        <div class="howto"><div><b>1</b>Đi theo thứ tự các thẻ bên dưới. Mỗi màn có phần hướng dẫn ở đầu và câu hỏi kiểm tra ở cuối.</div><div><b>2</b>Thuật ngữ được gạch chân vàng. Bấm vào để đọc định nghĩa; nút Học sâu mở phân tích cơ chế vật lý và kỹ thuật phía sau.</div><div><b>3</b>Câu hỏi và thí nghiệm cho điểm, chọn sai không bị trừ điểm. Phần cuối là Xưởng lắp ráp.</div></div></div>
      <div class="lvcard card"><div><b>Cấp ${l.lv}: ${l.title}</b><span class="hint">${l.next ? ` · còn ${l.next - P.xp} điểm để lên cấp tiếp theo` : ' · đã đạt cấp cao nhất'}</span></div><div class="bar big"><i style="width:${l.pct}%"></i></div></div>
      <div class="stations">${st.map((s, i) => { const pc = Math.round(Math.min(1, s.done / s.total) * 100); return `<a class="station card${pc === 100 ? ' full' : ''}" href="#${s.id}"><span class="sn">${i + 1}</span><svg class="ico big" aria-hidden="true"><use href="#i-${s.icon}"/></svg><h3>${s.title}</h3><p>${s.desc}</p><div class="bar"><i style="width:${pc}%"></i></div><small>${s.done}/${s.total} ${pc === 100 ? '· hoàn thành' : ''}</small></a>`; }).join('')}</div>
      <div class="card"><h3>Lộ trình đề xuất</h3><p class="lead">Thứ tự đề xuất: Các thành phần, Luồng hoạt động, Bản tin, Kiến thức nền (đọc song song với các màn khác), Giải mã code, Tự gõ code, Phòng thử nghiệm, và cuối cùng là Xưởng lắp ráp. Bài tổng hợp ở chặng 5 yêu cầu tự thiết kế một hệ thống khác bằng cùng khung 6 tầng.</p><div class="row" style="margin-top:10px"><button type="button" class="ghost" id="resetP">Xóa điểm và bắt đầu lại</button></div></div>`;
    let armed = false; $('#resetP').addEventListener('click', (e) => { if (!armed) { armed = true; e.target.textContent = 'Bấm lần nữa để xóa toàn bộ điểm'; e.target.classList.add('danger'); return; } P = { xp: 0, done: {} }; save(); hud(); renderMap(); toast('Đã xóa điểm.'); });
  }

  /* ================= các thành phần ================= */
  const A = { nodes: [['sensors', 16, 90], ['uno', 246, 90], ['esp', 476, 90], ['mqtt', 706, 90], ['srv', 936, 90], ['db', 936, 320], ['web', 706, 320]], w: 150, h: 84,
    links: [
      { a: 'sensors', b: 'uno', label: 'Analog|và PWM', up: 'Cảm biến cho Uno một điện áp tương ứng với độ ẩm. Uno đọc bằng ADC mỗi 2 giây.', down: 'Uno điều khiển bơm bằng PWM qua MOSFET và bật đèn báo.' },
      { a: 'uno', b: 'esp', label: 'I²C|2 dây', up: 'Uno gửi cho ESP32 một khung 11 byte. Đây là dãy byte cố định, không phải JSON.', down: 'ESP32 gửi cho Uno lệnh dài 4 byte.' },
      { a: 'esp', b: 'mqtt', label: 'MQTT|qua TLS', up: 'ESP32 publish bản tin số đo lên topic sensor của EMQX.', down: 'EMQX chuyển lệnh bơm cho ESP32 vì ESP32 đã subscribe topic pump/set.' },
      { a: 'mqtt', b: 'srv', label: 'MQTT|qua TLS', up: 'EMQX chuyển bản tin cho server vì server đã subscribe topic sensor.', down: 'Server publish lệnh bơm lên topic pump/set.' },
      { a: 'srv', b: 'db', label: 'SQL', up: 'Server ghi số đo vào cơ sở dữ liệu.', down: 'Server truy vấn cơ sở dữ liệu để lấy lịch sử.' },
      { a: 'srv', b: 'web', label: 'HTTP|và SSE', up: 'Server đẩy số mới xuống trình duyệt qua SSE, độ trễ dưới 2 giây.', down: 'Người dùng bấm nút trên web, trình duyệt gửi yêu cầu HTTP tới server.' },
    ] };
  const aPos = Object.fromEntries(A.nodes.map(([id, x, y]) => [id, { x, y }]));
  const ctr = (id) => ({ x: aPos[id].x + A.w / 2, y: aPos[id].y + A.h / 2 });
  function edge(a, b) {
    const ca = ctr(a), cb = ctr(b);
    if (Math.abs(ca.y - cb.y) < 10) { const d = ca.x < cb.x ? 1 : -1; return [ca.x + d * A.w / 2, ca.y, cb.x - d * A.w / 2, cb.y]; }
    const d = ca.y < cb.y ? 1 : -1;
    if (Math.abs(ca.x - cb.x) < 10) return [ca.x, ca.y + d * A.h / 2, cb.x, cb.y - d * A.h / 2];
    return [ca.x - 30, ca.y + d * A.h / 2, cb.x + 30, cb.y - d * A.h / 2];
  }
  const shortOf = (id) => (COMP[id] ? COMP[id].short : id);
  function buildCast() {
    $('#nhan-vat').innerHTML = `<div class="card"><h2>Các thành phần của hệ thống</h2><p class="lead">Hệ thống có 7 thành phần. <b>Bấm vào từng khối</b> để xem nhiệm vụ, chi tiết đáng chú ý và những việc thành phần đó không làm. Sau đó dùng hai nút bên dưới để xem một bản tin đi qua các thành phần.</p></div>
      <div class="card diagram-card"><div class="row between"><div class="btns"><button id="goUp" type="button">Số đo đi lên</button><button id="goDown" type="button" class="alt">Lệnh bơm đi xuống</button></div><p id="caption" class="caption" role="status">Bấm một nút để xem bản tin di chuyển.</p></div>
      <svg id="arch" viewBox="0 0 1100 450" role="img" aria-label="Sơ đồ 7 thành phần của hệ thống"></svg></div>
      <div id="nodeInfo" class="card nodeinfo"></div>
      <div class="card"><h3>Câu hỏi: thành phần nào làm việc này?</h3><div id="castQuiz"></div></div>`;
    const svg = $('#arch'); let h = `<rect class="zone" x="6" y="48" width="646" height="190" rx="16"/><text class="zlabel" x="22" y="68">TẠI VƯỜN (phần cứng)</text><rect class="zone" x="664" y="48" width="430" height="394" rx="16"/><text class="zlabel" x="680" y="68">TRÊN MẠNG (đám mây hoặc máy tính cá nhân)</text>`;
    A.links.forEach((l, i) => { const [x1, y1, x2, y2] = edge(l.a, l.b); h += `<path id="al${i}" class="link" d="M${x1} ${y1} L${x2} ${y2}"/>`;
      const tx = (x1 + x2) / 2, ty = (y1 + y2) / 2, vert = Math.abs(x1 - x2) < 140 && Math.abs(y1 - y2) > 40, ls = l.label.split('|');
      h += `<text class="ltxt" text-anchor="${vert ? 'start' : 'middle'}">${ls.map((t, k) => `<tspan x="${tx + (vert ? 12 : 0)}" y="${vert ? ty - 6 + k * 14 : ty - 10 - (ls.length - 1 - k) * 14}">${esc(t)}</tspan>`).join('')}</text>`; });
    A.nodes.forEach(([id, x, y]) => { const n = NODES[id];
      h += `<g class="node" data-id="${id}" tabindex="0" role="button" aria-label="Xem ${esc(n.name)}"><rect class="box" x="${x}" y="${y}" width="${A.w}" height="${A.h}" rx="14" stroke="${n.color}"/>
        <use href="#i-${n.icon}" x="${x + 10}" y="${y + 10}" width="28" height="28"/><text class="nm" x="${x + 44}" y="${y + 30}">${esc(n.name)}</text>
        <text class="nick" x="${x + 12}" y="${y + 56}" fill="${n.color}">${esc(COMP[id].role)}</text><text class="met" id="met-${id}" x="${x + A.w - 12}" y="${y + 74}" text-anchor="end"></text></g>`; });
    h += '<circle id="apkt" class="pkt" r="9" cx="-50" cy="-50"/>'; svg.innerHTML = h;
    $$('.node', svg).forEach((g) => { const pick = () => pickNode(g.dataset.id); g.addEventListener('click', pick); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }); });
    $('#goUp').addEventListener('click', () => runPacket([0, 1, 2, 3, 5], 'up')); $('#goDown').addEventListener('click', () => runPacket([5, 3, 2, 1, 0], 'down'));
    A.nodes.forEach(([id]) => markMet(id)); pickNode('esp');
    quiz($('#castQuiz'), QUIZ_CAST, 'cast:q', 10, 'Câu hỏi về thành phần');
  }
  function markMet(id) { const t = $('#met-' + id); if (t) t.textContent = P.done['met:' + id] ? 'đã xem' : ''; }
  function pickNode(id) {
    $$('#arch .node').forEach((g) => g.classList.toggle('sel', g.dataset.id === id));
    const n = NODES[id], k = COMP[id];
    $('#nodeInfo').innerHTML = `<h3><svg class="ico" aria-hidden="true"><use href="#i-${n.icon}"/></svg>${esc(n.name)} <span class="nickbig">${esc(k.role)}</span></h3>
      <div class="three"><div><small>Nhiệm vụ</small><p>${rich(k.job)}</p></div><div><small>Chi tiết đáng chú ý</small><p>${rich(k.extra)}</p></div><div><small>Không đảm nhiệm</small><p>${rich(k.dont)}</p></div></div><p class="where">Vị trí trong mã nguồn hoặc hạ tầng: ${esc(n.where)}</p>`;
    award('met:' + id, 5, 'Đã xem: ' + n.name); markMet(id);
  }
  let anim = null;
  function runPacket(seq, dir) {
    if (anim) cancelAnimationFrame(anim);
    const dot = $('#apkt'); let k = 0;
    const next = () => {
      if (k >= seq.length) { dot.setAttribute('cx', -50); $('#caption').textContent = 'Đã hoàn tất. Bấm nút để xem lại.'; $$('#arch .link').forEach((p) => p.classList.remove('hot')); return; }
      const i = seq[k], l = A.links[i], rev = dir !== 'up';
      $$('#arch .link').forEach((p, j) => p.classList.toggle('hot', j === i));
      $('#caption').textContent = `${k + 1}/${seq.length}. ${rev ? l.down : l.up}`;
      const [x1, y1, x2, y2] = edge(l.a, l.b); const start = performance.now();
      const loop = (now) => { const p = Math.min(1, (now - start) / 1700), q = rev ? 1 - p : p; dot.setAttribute('cx', x1 + (x2 - x1) * q); dot.setAttribute('cy', y1 + (y2 - y1) * q); if (p < 1) anim = requestAnimationFrame(loop); else { k++; setTimeout(next, 350); } };
      anim = requestAnimationFrame(loop);
    };
    next();
  }

  /* ================= luồng hoạt động ================= */
  let sf = FLOWS[0], si = 0, sTimer = null;
  function buildStory() {
    $('#cau-chuyen').innerHTML = `<div class="card"><h2>Luồng hoạt động</h2><p class="lead">Chọn một luồng. Bấm <b>Bước kế tiếp</b> để xem bản tin chuyển từ thành phần này sang thành phần khác. Mở phần Chi tiết kỹ thuật để xem topic, nội dung bản tin và lý do thiết kế. Xem hết một luồng được cộng điểm.</p><div id="flowTabs" class="chips" role="tablist"></div></div>
      <div class="card stage"><div class="stage-top"><p id="flowSummary" class="lead"></p></div><div id="cast" class="cast"></div><div id="bubble" class="bubble" aria-live="polite"></div>
        <div class="row between"><div class="btns"><button id="fPrev" type="button" class="ghost">Bước trước</button><button id="fNext" type="button">Bước kế tiếp</button><button id="fAuto" type="button" class="alt">Tự chạy</button></div><div id="dots" class="dots"></div></div></div>
      <div class="card"><div class="row between"><div><h3 style="margin:0">Thử thách: sắp xếp thứ tự các bước</h3><p class="hint">Các bước bị xáo trộn. Bấm theo đúng thứ tự mà bản tin đi qua các thành phần.</p></div><button id="gameBtn" type="button" class="alt">Bắt đầu thử thách</button></div><div id="game"></div></div>`;
    $('#cast').innerHTML = `<div id="env" class="env" aria-hidden="true"><svg class="ico" style="margin:0;width:100%;height:100%"><use href="#i-mail"/></svg></div>` + LANES.map((l) => `<div class="ccard" data-id="${l.id}" style="--c:${l.color}"><svg class="ico" aria-hidden="true"><use href="#i-${l.icon}"/></svg><b>${esc(shortOf(l.id))}</b><small>${esc(COMP[l.id].role)}</small><i class="think"></i></div>`).join('');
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
    const who = s.f === s.t ? `${shortOf(s.f)} tự xử lý bước này` : `${shortOf(s.f)} → ${shortOf(s.t)}`;
    $('#bubble').className = 'bubble' + (s.alt ? ' err' : '');
    $('#bubble').innerHTML = `<div class="bn">Bước ${si + 1}/${total}${s.alt ? ' · nhánh lỗi' : ''}</div><h3>${esc(head)}</h3><p class="who">${esc(who)}${s.time ? ` · <span class="tag">${esc(s.time)}</span>` : ''}</p><p class="say">${rich(say)}</p>
      <details><summary>Chi tiết kỹ thuật</summary><p>${rich(s.detail || '')}</p>${s.topic ? `<p class="mono small">Topic hoặc địa chỉ: ${esc(s.topic)}</p>` : ''}${s.payload ? `<pre>${esc(s.payload)}</pre>` : ''}</details>`;
    $('#dots').innerHTML = sf.steps.map((st, i) => `<button type="button" class="dot${i === si ? ' on' : ''}${i < si ? ' past' : ''}${st.alt ? ' alt' : ''}" data-i="${i}" aria-label="Bước ${i + 1}"></button>`).join('');
    $$('#dots .dot').forEach((d) => d.addEventListener('click', () => { stopAuto(); si = +d.dataset.i; drawStage(); }));
    $('#fPrev').disabled = si === 0; $('#fNext').disabled = si >= total - 1;
    if (si >= total - 1 && award('story:' + sf.id, 10, 'Đã xem hết luồng')) { const c = $('#chk-' + sf.id); if (c) c.textContent = '✓'; }
  }
  function startOrder() {
    stopAuto(); const idx = sf.steps.map((s, i) => i).filter((i) => !sf.steps[i].alt); let need = 0, tries = 0; const placed = [];
    let pool = shuffle(idx);
    const box = $('#game');
    function render(msg, bad) {
      if (need >= idx.length) {
        award('order:' + sf.id, tries === 0 ? 20 : 15, 'Sắp xếp đúng luồng');
        box.innerHTML = `<div class="gamebox win"><h4>Hoàn thành. ${tries === 0 ? 'Không có lần chọn sai.' : 'Số lần chọn sai: ' + tries + '.'}</h4><ol class="placed">${placed.map((i) => `<li>${esc(SIMPLE[sf.id][i][0])}</li>`).join('')}</ol><button type="button" id="again" class="alt">Làm lại</button></div>`;
        $('#again').addEventListener('click', startOrder); return;
      }
      box.innerHTML = `<div class="gamebox"><div class="gcol"><h4>Đã sắp xếp (${placed.length}/${idx.length})</h4><ol class="placed">${placed.map((i) => `<li>${esc(SIMPLE[sf.id][i][0])}</li>`).join('')}</ol></div>
        <div class="gcol"><h4>Bước nào xảy ra tiếp theo?</h4><div class="pool">${pool.map((i) => `<button type="button" class="pick" data-i="${i}">${esc(SIMPLE[sf.id][i][0])}</button>`).join('')}</div><p class="gmsg${bad ? ' bad' : ''}">${msg || ''}</p></div></div>`;
      $$('.pick', box).forEach((b) => b.addEventListener('click', () => {
        const i = +b.dataset.i;
        if (i === idx[need]) { placed.push(i); pool = pool.filter((x) => x !== i); need++; render('Đúng.', false); }
        else { tries++; b.classList.add('shake'); $('.gmsg', box).textContent = 'Chưa phải bước tiếp theo. Gợi ý: xác định thành phần vừa nhận được bản tin ở bước trước, rồi nghĩ xem nó phải làm gì với bản tin đó.'; $('.gmsg', box).className = 'gmsg bad'; setTimeout(() => b.classList.remove('shake'), 500); }
      }));
    }
    render('');
  }

  /* ================= bản tin và khung dữ liệu ================= */
  function buildMail() {
    const fields = [['soil', 42, 'Độ ẩm đất tính theo phần trăm: 42 nghĩa là 42%. Số càng lớn đất càng ướt.'], ['raw', 610, 'Giá trị ADC thô, số nguyên từ 0 đến 1023. Với thông số hiệu chuẩn của nhóm, khoảng 300 ứng với đất ướt và 950 ứng với đất khô. Phần trăm độ ẩm được quy đổi từ số này.'], ['temp', 28.5, 'Nhiệt độ 28,5 độ C đo bằng DHT11.'], ['pwm', 0, 'Công suất bơm tính theo phần trăm. Giá trị 0 nghĩa là bơm đang tắt.'], ['led', 2, 'Đèn đang sáng: 0 là tắt, 1 là đỏ (đất khô), 2 là xanh (đủ ẩm), 3 là vàng (quá ẩm).'], ['uno', true, 'Giá trị true nghĩa là ESP32 đang liên lạc bình thường với Uno. Giá trị false nghĩa là mất liên lạc.'], ['limited', false, 'Cho biết Uno có đang giới hạn bơm hay không (do bơm chạy quá lâu). Giá trị false nghĩa là không.']];
    const seen = new Set();
    $('#thu').innerHTML = `<div class="card"><h2>Bản tin và khung dữ liệu</h2><p class="lead">Mọi thông tin trong hệ thống đều di chuyển dưới dạng bản tin. Màn này cho phép đọc cấu trúc từng loại bản tin.</p></div>
      <div class="grid2"><div class="card"><h3>1. Bản tin số đo (JSON)</h3><p class="hint">Bấm vào từng dòng để xem ý nghĩa. Đọc đủ cả 7 dòng được cộng điểm.</p><div class="jsonbox" id="json"></div><p id="jsonInfo" class="frame-info">Bấm một dòng ở trên.</p></div>
      <div class="card"><h3>2. Thay đổi giá trị để quan sát</h3><p class="hint">Kéo thanh trượt độ ẩm và xem bản tin thay đổi theo. Ngưỡng thấp là 30% và ngưỡng cao là 60%.</p><div class="ctl"><label for="mSoil">Độ ẩm đất</label><input id="mSoil" type="range" min="0" max="100" value="42"><output id="mSoilO">42%</output></div><pre id="mJson" class="demobox"></pre><p id="mWhy" class="frame-info"></p></div></div>
      <div class="card"><h3>3. Các topic MQTT của hệ thống</h3><p class="hint">Mỗi topic bắt đầu bằng tiền tố btl/tuoicay03/ gồm tên dự án và mã thiết bị. Phần phía sau là tên topic.</p><div class="table-box"><table class="tbl"><thead><tr><th>Topic</th><th>Chiều gửi</th><th>Mục đích</th></tr></thead><tbody>
        ${[['sensor', 'ESP32 → server', 'Gửi số đo mỗi 2 giây'], ['pump/set', 'server → ESP32', 'Ra lệnh bật hoặc tắt bơm, kèm cmdId'], ['pump/state', 'ESP32 → server', 'Báo kết quả thực hiện lệnh, kèm đúng cmdId đã nhận'], ['wifi/set', 'server → ESP32', 'Yêu cầu chuyển sang mạng Wi-Fi mới'], ['wifi/result', 'ESP32 → server', 'Báo kết quả chuyển Wi-Fi'], ['status', 'ESP32 hoặc EMQX → server', 'Trạng thái online hoặc offline']].map(([t, d, u]) => `<tr><td><code>${t}</code></td><td class="dir">${d}</td><td>${rich(u)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>4. Khung byte giữa Uno và ESP32 (không phải JSON)</h3><p class="hint">Hai vi điều khiển trao đổi bằng các byte có vị trí cố định thay vì chữ. Rê chuột hoặc bấm vào từng byte để xem ý nghĩa. Xem đủ 11 byte được cộng điểm.</p><div id="frame" class="frame"></div><p id="frameInfo" class="frame-info"></p></div>
      <div class="card"><h3>Câu hỏi kiểm tra</h3><div id="mailQuiz"></div></div>`;
    const jb = $('#json'); jb.innerHTML = '<div class="jl">{</div>' + fields.map(([k, v], i) => `<button type="button" class="jl field" data-i="${i}"><span class="jk">"${k}"</span>: <span class="jv">${JSON.stringify(v)}</span>${i < fields.length - 1 ? ',' : ''}</button>`).join('') + '<div class="jl">}</div>';
    $$('.field', jb).forEach((b) => b.addEventListener('click', () => { const f = fields[+b.dataset.i]; $$('.field', jb).forEach((x) => x.classList.toggle('on', x === b)); $('#jsonInfo').innerHTML = `<code>${esc(f[0])}</code>: ${rich(f[2])}`; seen.add(f[0]); b.classList.add('seen'); if (seen.size === fields.length) award('mail:fields', 10, 'Đã đọc hết bản tin'); }));
    const upd = () => { const s = +$('#mSoil').value, raw = Math.round(950 - s * 6.5), led = s < 30 ? 1 : s > 60 ? 3 : 2; $('#mSoilO').textContent = s + '%';
      $('#mJson').textContent = `{\n  "soil": ${s},\n  "raw": ${raw},\n  "temp": 28.5,\n  "pwm": 0,\n  "led": ${led},\n  "uno": true\n}`;
      $('#mWhy').innerHTML = `Giá trị ADC thô là ${raw}. ${s < 30 ? `${s}% nhỏ hơn ngưỡng thấp 30% nên đất <b>khô</b>, đèn <b>đỏ</b> (led = 1). Ở chế độ Tự động, server sẽ ra lệnh bơm.` : s > 60 ? `${s}% lớn hơn ngưỡng cao 60% nên đất <b>quá ẩm</b>, đèn <b>vàng</b> (led = 3).` : `${s}% nằm giữa 30% và 60% nên đất <b>đủ ẩm</b>, đèn <b>xanh</b> (led = 2).`}`; };
    $('#mSoil').addEventListener('input', upd); upd();
    const b = [0xA1, 42, 610 & 255, 610 >> 8, 285 & 255, 285 >> 8, 204, 1, 0, 17]; let x = 0; b.forEach((v) => { x ^= v; }); b.push(x);
    const info = [['Byte mở đầu', 'Luôn là 0xA1 (161). Giúp ESP32 nhận biết đây là khung dữ liệu của Uno, không phải nhiễu hoặc dữ liệu thừa.'], ['Độ ẩm %', 'Giá trị 42 (viết 0x2A trong hệ 16). Giá trị 255 là mã báo cảm biến lỗi, không đo được.'], ['ADC byte thấp', 'Giá trị ADC 610 lớn hơn 255 nên không vừa trong một byte và được tách thành hai byte. Đây là byte thấp: 0x62.'], ['ADC byte cao', 'Byte cao là 0x02. Ghép lại: 2 × 256 + 98 = 610.'], ['Nhiệt độ byte thấp', 'Nhiệt độ được nhân 10 để không phải truyền số thập phân: 28,5 thành 285. Byte thấp là 0x1D.'], ['Nhiệt độ byte cao', 'Byte cao là 0x01. Ghép lại: 1 × 256 + 29 = 285, chia 10 được 28,5 độ C.'], ['Công suất bơm', 'Giá trị từ 0 đến 255. Giá trị 204 ứng với 80%.'], ['Đèn', '0 là tắt, 1 là đỏ, 2 là xanh, 3 là vàng.'], ['Cờ giới hạn', 'Bằng 1 nếu Uno đã tự cắt bơm vì chạy quá 60 giây.'], ['Số thứ tự', 'Tăng 1 sau mỗi lần Uno đo mới. Nếu đứng yên quá 6 giây thì ESP32 coi Uno đã ngừng hoạt động.'], ['Checksum', 'Kết quả XOR của 10 byte đứng trước. ESP32 tính lại, nếu khác thì bỏ cả khung. Ở khung này là 0x' + x.toString(16).toUpperCase().padStart(2, '0') + '.']];
    const fb = $('#frame'), out = $('#frameInfo'), vis = new Set();
    fb.innerHTML = b.map((v, i) => `<div class="byte" tabindex="0" data-i="${i}"><b>${v.toString(16).toUpperCase().padStart(2, '0')}</b><span>${info[i][0]}</span></div>`).join('');
    const showB = (i) => { fb.querySelectorAll('.byte').forEach((e, j) => e.classList.toggle('on', j === +i)); vis.add(+i); fb.children[i].classList.add('seen'); out.innerHTML = `<b>${esc(info[i][0])}</b>: ${rich(info[i][1])}<br><span class="mono">Dạng nhị phân: ${b[i].toString(2).padStart(8, '0')} (thập phân ${b[i]}).</span>`; if (vis.size === b.length) award('mail:bytes', 10, 'Đã xem hết 11 byte'); };
    $$('.byte', fb).forEach((e) => { e.addEventListener('mouseenter', () => showB(e.dataset.i)); e.addEventListener('focus', () => showB(e.dataset.i)); e.addEventListener('click', () => showB(e.dataset.i)); });
    out.textContent = 'Rê chuột vào một byte.';
    quiz($('#mailQuiz'), QUIZ_MAIL, 'mail:q', 10, 'Câu hỏi về bản tin');
  }

  /* ================= phòng thử nghiệm: nhiệm vụ ================= */
  function buildMissions() {
    $('#missionBox').innerHTML = `<div class="card"><div class="row between"><div><h2>Phòng thử nghiệm</h2><p class="lead">Hệ thống ảo chạy ngay trên trang này. Hãy tạo các sự cố như mất Wi-Fi, rút cảm biến hoặc ngừng EMQX rồi quan sát hệ thống phản ứng. Nhiệm vụ nào hoàn thành sẽ được tự động ghi nhận.</p></div><div class="mcount"><b id="mDone">0</b>/${MISSIONS.length}<small>nhiệm vụ</small></div></div><ol id="missions" class="missions"></ol></div>`;
    renderMissions();
  }
  function renderMissions() {
    const next = MISSIONS.find((m) => !P.done[m.id]);
    $('#missions').innerHTML = MISSIONS.map((m) => { const d = !!P.done[m.id]; return `<li class="${d ? 'ok' : m === next ? 'now' : ''}"><span class="mk">${d ? '✓' : ''}</span><div><b>${esc(m.title)}</b> <span class="xpb">+${m.xp} điểm</span>${(m === next || d) ? `<p class="hint">${rich(m.hint)}</p>` : `<details><summary class="hint">Xem gợi ý</summary><p class="hint">${rich(m.hint)}</p></details>`}</div></li>`; }).join('');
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
    $('#code').innerHTML = `<div class="card"><h2>Giải mã code</h2><p class="lead">Đây là mã nguồn thật của dự án. Bạn <b>không cần biết lập trình</b> để đọc: mỗi dòng có phần diễn giải tiếng Việt ngay bên dưới. Nên đọc phần diễn giải trước, sau đó đối chiếu với code.</p><div id="snipTabs" class="chips" role="tablist"></div></div>
      <div class="card codecard"><div class="row between"><h3 id="codeTitle" style="margin:0"></h3><span id="codeFile" class="file"></span></div><p id="codeStory" class="story"></p>
        <div class="row between" style="margin-top:10px"><label class="switch"><input id="viTog" type="checkbox" checked> Hiện diễn giải tiếng Việt dưới mỗi dòng</label><span class="hint">Rê chuột vào chữ gạch vàng để xem nghĩa. Bấm vào một dòng để xem nó thuộc bước nào của luồng hoạt động.</span></div>
        <div id="codeBox" class="code" role="group" aria-label="Đoạn code"></div></div>
      <div id="explain" class="card explain" aria-live="polite"></div>
      <div class="grid2"><div class="card"><h3 id="sideTitle">Luồng hoạt động tương ứng</h3><p id="sideReq" class="hint"></p><ol id="sideSteps" class="sidesteps"></ol><div class="row" style="margin-top:8px"><button id="toStory" type="button" class="alt">Xem luồng này</button></div></div>
        <div class="card"><h3>Câu hỏi về đoạn code này</h3><div id="codeQuiz"></div></div></div>
      <div class="card soon"><h3><svg class="ico" aria-hidden="true"><use href="#i-bulb"/></svg>Đã đọc hiểu? Thử tự viết</h3><p class="hint">Màn Tự gõ code cho phép tự viết từng dòng của một hàm thật và xem phần cứng ảo chạy ngay bên cạnh.</p><div class="row" style="margin-top:8px"><button type="button" class="alt" id="toTyping">Đến màn Tự gõ code</button></div></div>`;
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
    $('#explain').innerHTML = '<h3>Giải thích</h3><p class="hint">Rê chuột vào chữ gạch vàng, hoặc bấm vào một dòng có vạch xanh bên trái để xem dòng đó làm gì.</p>';
    quiz($('#codeQuiz'), QUIZ_CODE[curSnip.id], `codeq:${curSnip.id}`, 10, 'Câu hỏi về code', () => { $$('#snipTabs .chip').forEach((b) => { const s = SNIPPETS.find((x) => x.id === b.dataset.s); $('small', b).textContent = `${QUIZ_CODE[s.id].filter((_, i) => P.done[`codeq:${s.id}:${i}`]).length}/${QUIZ_CODE[s.id].length}`; }); });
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
    $('#explain').innerHTML = `<h3>Dòng ${n}</h3><p><code>${esc(curSnip.code.split('\n')[n - 1].trim())}</code></p>${vi ? `<p class="viline">Diễn giải: ${esc(vi)}</p>` : ''}${note ? `<div class="linenote">${rich(note.text)}</div>` : '<p class="hint">Dòng này chưa có chú thích riêng. Hãy rê chuột vào các chữ gạch vàng.</p>'}`;
  }
  function buildSide(activeIdx) {
    const f = FLOWS.find((x) => x.id === sideFlow) || FLOWS[0];
    $('#sideTitle').textContent = 'Luồng: ' + FLOW_META[f.id].title; $('#sideReq').textContent = 'Dòng code bạn bấm thuộc bước được tô vàng.';
    $('#sideSteps').innerHTML = f.steps.map((s, i) => `<li data-i="${i}" data-n="${i + 1}" class="${i === activeIdx ? 'on' : ''}${s.alt ? ' alt' : ''}">${esc(SIMPLE[f.id][i][0])}<span class="who">${esc(shortOf(s.f))}${s.f === s.t ? '' : ' → ' + esc(shortOf(s.t))}</span></li>`).join('');
    $$('#sideSteps li').forEach((li) => li.addEventListener('click', () => {
      const i = +li.dataset.i; $$('#sideSteps li').forEach((x) => x.classList.toggle('on', x === li)); const key = f.id + ':' + i; let hit = null;
      $$('#codeBox .ln').forEach((e) => { const nt = curSnip.notes[e.dataset.n]; const on = nt && nt.step === key; e.classList.toggle('sel', !!on); if (on && !hit) hit = +e.dataset.n; });
      $('#explain').innerHTML = `<h3>${esc(SIMPLE[f.id][i][0])}</h3><p>${rich(SIMPLE[f.id][i][1])}</p>${hit ? `<div class="linenote">Dòng code tương ứng được tô sáng (dòng ${hit}).</div>` : '<p class="hint">Đoạn code này không có dòng nào thuộc bước này.</p>'}`;
    }));
    const on = $('#sideSteps li.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }

  hud(); show(location.hash.slice(1) || 'ban-do');
  window.__app = { show, award, P: () => P, core };
})();
