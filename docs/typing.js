/* Tự gõ code từng dòng. Chỉ chạy dòng chuẩn đã được kiểm tra (không chạy chữ người học gõ),
   nên không thể chạy code lạ. Mỗi dòng đúng làm phần cứng ảo bên cạnh thông minh thêm một chút. */
(function () {
  const LABS = [
    { id: 'led', title: 'Chọn màu đèn', where: 'server/irrigation.js, trong hàm decide()', params: ['soil', 'low', 'high'], head: 'function ledFor(soil, low, high) {', fallback: 'return 0', hw: 'led',
      goal: 'Server nhìn độ ẩm đất rồi chọn đèn: 1 là đỏ (đất khô), 2 là xanh (đủ nước), 3 là vàng (quá ẩm). Bạn sẽ viết đúng hàm đó. Sau mỗi dòng, hãy kéo thanh độ ẩm bên phải để xem đèn.',
      lines: [
        { task: 'Nếu độ ẩm nhỏ hơn ngưỡng thấp thì trả về 1 (đèn đỏ).', ok: ['if (soil < low) return 1'], hint: 'Dạng `if (điều kiện) return số`. Nhỏ hơn viết là dấu <.', why: 'Đất khô hơn ngưỡng thấp thì cần tưới, nên báo đèn đỏ. Hãy kéo độ ẩm xuống dưới ngưỡng thấp: đèn đỏ đã sáng. Còn lúc khác đèn vẫn tắt vì hàm chưa biết làm gì.' },
        { task: 'Nếu độ ẩm lớn hơn ngưỡng cao thì trả về 3 (đèn vàng).', ok: ['if (soil > high) return 3'], hint: 'Giống dòng trước, nhưng dùng dấu > và so với high.', why: 'Quá ẩm thì không cần bơm nữa, báo đèn vàng.' },
        { task: 'Còn lại (ở giữa hai ngưỡng) thì trả về 2 (đèn xanh).', ok: ['return 2'], hint: 'Chỉ cần `return 2`.', why: 'Máy tính đi từ trên xuống. Nếu không dính hai dòng trên thì chắc chắn nằm giữa hai ngưỡng: đủ nước, đèn xanh.' },
      ] },
    { id: 'pump', title: 'Quyết định công suất bơm', where: 'server/irrigation.js, trong hàm decide()', params: ['mode', 'led', 'autoPower', 'manualPower'], head: 'function pumpPower(mode, led, autoPower, manualPower) {', fallback: 'return null', hw: 'pump',
      goal: 'Chế độ Thủ công thì bơm theo công suất admin chọn. Chế độ Tự động thì chỉ bơm khi đèn đỏ (đất khô). Đèn ở đây do hàm bạn vừa viết ở bài 1 tính ra.',
      lines: [
        { task: 'Nếu chế độ là `MANUAL` thì trả về công suất admin chọn (manualPower).', ok: ["if (mode === 'MANUAL') return manualPower"], hint: "Dạng: if (mode === 'MANUAL') return ... . Ba dấu bằng liền nhau nghĩa là so sánh bằng đúng, cả giá trị lẫn kiểu.", why: 'Ở chế độ Thủ công, admin quyết định hết. Hãy chọn Thủ công và kéo thanh công suất: bơm đã chạy.' },
        { task: 'Nếu đèn là 1 (đỏ, đất khô) thì trả về công suất tự động (autoPower).', ok: ['if (led === 1) return autoPower'], hint: 'So led với số 1 bằng ===.', why: 'Đến dòng này thì chắc chắn đang ở chế độ Tự động. Đất khô (đèn đỏ) thì bơm. Hãy chuyển sang Tự động rồi kéo độ ẩm xuống thấp.' },
        { task: 'Còn lại thì trả về 0 (không bơm).', ok: ['return 0'], hint: 'Chỉ cần `return 0`.', why: 'Tự động mà đất đủ nước hoặc quá ẩm thì không bơm. Dòng này là chốt chặn: luôn có câu trả lời, để hàm luôn trả về một giá trị.' },
      ] },
    { id: 'timeout', title: 'Báo lỗi sau 5 giây', where: 'server/device.js, hàm tick()', params: ['elapsedMs', 'replied'], head: 'function commandStatus(elapsedMs, replied) {', fallback: "return 'pending'", hw: 'timeout',
      goal: 'Server gửi lệnh bơm rồi chờ ESP32 báo lại. Có báo thì lệnh là `confirmed`. Chờ quá 5 giây (5000 mili giây) mà im lặng thì là `timeout`, để web báo lỗi. Chưa có gì thì vẫn `pending` (đang chờ).',
      lines: [
        { task: 'Nếu ESP32 đã trả lời (replied) thì trả về chữ `confirmed`.', ok: ["if (replied) return 'confirmed'"], hint: "Chữ phải đặt trong dấu nháy: 'confirmed'.", why: 'Có báo cáo rồi thì thành công, không cần chờ nữa.' },
        { task: 'Nếu thời gian đã chờ từ 5000 mili giây trở lên thì trả về chữ `timeout`.', ok: ["if (elapsedMs >= 5000) return 'timeout'"], hint: 'Từ 5000 trở lên viết là >= 5000.', why: 'Chờ quá lâu mà không ai trả lời thì đánh dấu quá hạn. Hãy bấm `Server gửi lệnh`, để ESP32 im lặng và xem thanh chờ đầy.' },
        { task: 'Còn lại thì trả về chữ `pending`.', ok: ["return 'pending'"], hint: "return 'pending'", why: 'Chưa trả lời mà chưa hết 5 giây: vẫn đang chờ.' },
      ] },
    { id: 'checksum', title: 'Mã kiểm tra checksum', where: 'firmware Uno và ESP32, hàm checksum()', params: ['bytes'], head: 'function checksum(bytes) {', fallback: 'return 0', hw: 'checksum',
      goal: 'Mỗi gói dữ liệu giữa ESP32 và Uno có thêm một byte kiểm tra. Bạn sẽ viết cách tính nó. Ở Arduino cách tính y hệt, chỉ khác cú pháp C++. Sau khi xong, thử bấm nút Gây nhiễu 1 byte để xem gói không hợp lệ bị phát hiện.',
      lines: [
        { task: 'Tạo biến result bắt đầu từ 0.', ok: ['let result = 0'], hint: 'let result = 0', why: 'Điểm xuất phát của phép trộn. Chưa trộn byte nào nên là 0.' },
        { task: 'Với từng byte b trong bytes, trộn b vào result bằng phép XOR (dấu ^=).', ok: ['for (const b of bytes) result ^= b', 'for (const b of bytes) result = result ^ b'], hint: 'for (const b of bytes) result ^= b', why: 'XOR: hai bit giống nhau cho 0, khác nhau cho 1. Đổi bất kỳ bit nào trong bất kỳ byte nào thì kết quả đổi, nên nhiễu bị lộ.' },
        { task: 'Trả về result.', ok: ['return result'], hint: 'return result', why: 'Đây là byte kiểm tra gắn cuối gói. Bên nhận tính lại và so, khác nhau thì bỏ gói.' },
      ] },
    { id: 'raw', title: 'Đổi phần trăm sang số 0 đến 255', where: 'firmware ESP32, hàm pctToRaw()', params: ['p'], head: 'function pctToRaw(p) {', fallback: 'return 0', hw: 'raw',
      goal: 'Server nói công suất bằng phần trăm (0 đến 100), nhưng Uno hiểu thang 0 đến 255. ESP32 phải đổi. Ví dụ 80% thành khoảng 204.',
      lines: [
        { task: 'Tính raw = p nhân 255 chia 100.', ok: ['const raw = p * 255 / 100', 'const raw = p / 100 * 255', 'const raw = (p * 255) / 100'], hint: 'const raw = p * 255 / 100', why: '100% ứng với 255, nên 1% ứng với 2,55. Nhân p với 255 rồi chia 100.' },
        { task: 'Làm tròn raw thành số nguyên rồi trả về (Math.round).', ok: ['return Math.round(raw)'], hint: 'return Math.round(raw)', why: 'Chân PWM của Uno chỉ nhận số nguyên, nên phải làm tròn (ví dụ 204,0 hay 127,5 thành 128).' },
      ] },
  ];
  const norm = (s) => s.replace(/\s+/g, '').replace(/;+$/, '').replace(/"/g, "'");
  const builtinLed = (soil, low, high) => (soil < low ? 1 : soil > high ? 3 : 2);

  window.TYPING_LABS = LABS;
  window.initTyping = function (root, api) {
    const { esc, rich, award, isDone } = api;
    let cur = LABS[0], tries = [], help = [], ghost = true, loop = null;
    const doneCount = (lab) => lab.lines.filter((_, i) => isDone(`typed:${lab.id}:${i}`)).length;
    // số dòng đã xong liên tục từ đầu (phải gõ theo thứ tự)
    const upto = (lab) => { let n = 0; while (n < lab.lines.length && isDone(`typed:${lab.id}:${n}`)) n++; return n; };
    function compile(lab, n) {
      const body = lab.lines.slice(0, n).map((l) => l.ok[0]).join(';\n') + (n ? ';\n' : '') + lab.fallback + ';';
      try { return new Function(...lab.params, '"use strict";\n' + body); } catch (e) { return () => undefined; }
    }
    function layout() {
      root.innerHTML = `<div class="card"><h2>Tự gõ code từng dòng</h2><p class="lead">Mỗi bài là một hàm thật của hệ thống. Bạn gõ từng dòng, <b>mỗi dòng đúng là chạy thật ngay</b> và phần cứng ảo bên cạnh thông minh thêm một chút. Không cần thuộc lòng: dòng mẫu mờ luôn có sẵn để chép, và mỗi dòng đều có giải thích vì sao.</p>
        <p class="hint">Bài tập dùng JavaScript, vì server của nhóm viết bằng JavaScript và trình duyệt chạy được nó thật. Code Arduino (C++) không chạy được trong trình duyệt, nên phần đó bạn đọc ở màn Giải mã code.</p><div id="labTabs" class="chips"></div></div>
        <div class="tgrid"><div class="card" id="editor"></div><div class="card" id="hwbox"></div></div>`;
      $('#labTabs').innerHTML = LABS.map((l) => `<button class="chip${l === cur ? ' on' : ''}" data-l="${l.id}" type="button">${esc(l.title)}<small>${doneCount(l)}/${l.lines.length}</small></button>`).join('');
      $$('#labTabs .chip').forEach((b) => b.addEventListener('click', () => { cur = LABS.find((l) => l.id === b.dataset.l); tries = []; help = []; draw(); }));
    }
    const $ = (s) => root.querySelector(s); const $$ = (s) => [...root.querySelectorAll(s)];
    function draw() {
      layout(); const lab = cur, n = upto(lab);
      let h = `<h3>${esc(lab.title)}</h3><p>${rich(lab.goal)}</p><p class="hint">Hàm này nằm ở: ${esc(lab.where)}</p><label class="switch"><input id="ghostTog" type="checkbox" ${ghost ? 'checked' : ''}> Hiện dòng mẫu mờ (tắt đi để thử thách bản thân)</label><div class="ed">`;
      h += `<div class="el fixed"><span class="no"></span><code>${esc(lab.head)}</code></div>`;
      lab.lines.forEach((l, i) => {
        if (i < n) h += `<div class="el ok"><span class="no">${i + 1}</span><code>  ${esc(l.ok[0])}</code><span class="chk">✓</span></div><div class="why">${rich(l.why)}</div>`;
        else if (i === n) h += `<div class="task">Dòng ${i + 1}: ${rich(l.task)}</div><div class="el cur"><span class="no">${i + 1}</span><div class="inwrap"><span class="ghost" aria-hidden="true">${ghost ? esc(l.ok[0]) : ''}</span><input id="typed" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Gõ dòng ${i + 1}" placeholder="${ghost ? '' : 'Gõ dòng này...'}"></div><button type="button" id="chk">Kiểm tra</button></div><div id="fb" class="fb" aria-live="polite"></div><div class="row" style="margin-top:6px"><button type="button" class="ghostb" id="hintB">Gợi ý</button><button type="button" class="ghostb" id="ans" hidden>Xem đáp án</button></div>`;
        else h += `<div class="el lock"><span class="no">${i + 1}</span><code>  …</code></div>`;
      });
      h += `<div class="el fixed"><span class="no"></span><code>}</code></div></div>`;
      if (n >= lab.lines.length) {
        const first = award(`typedlab:${lab.id}`, 25, 'Hoàn thành bài: ' + lab.title);
        const idx = LABS.indexOf(lab); const next = LABS[idx + 1];
        h += `<div class="win">Bạn đã viết xong cả hàm, và nó đang chạy thật ở bên phải.${next ? ` <button type="button" id="nextLab" class="alt">Bài tiếp theo: ${esc(next.title)}</button>` : ' Bạn đã hoàn thành tất cả các bài!'}</div>`;
      }
      $('#editor').innerHTML = h;
      $('#ghostTog').addEventListener('change', (e) => { ghost = e.target.checked; draw(); });
      const nx = $('#nextLab'); if (nx) nx.addEventListener('click', () => { cur = LABS[LABS.indexOf(lab) + 1]; tries = []; help = []; draw(); window.scrollTo({ top: 0 }); });
      if (n < lab.lines.length) {
        const inp = $('#typed'), l = lab.lines[n];
        const submit = () => {
          const v = inp.value;
          if (l.ok.some((o) => norm(o) === norm(v))) {
            const t = tries[n] || 0; const helped = help[n];
            award(`typed:${lab.id}:${n}`, helped ? 2 : t === 0 ? 5 : 3, 'Gõ đúng một dòng'); draw(); const e2 = $('#typed'); if (e2) e2.focus();
          } else { tries[n] = (tries[n] || 0) + 1; $('#fb').className = 'fb bad'; $('#fb').textContent = tries[n] === 1 ? 'Chưa khớp. Kiểm tra lại dấu ngoặc, dấu so sánh và khoảng trắng không quan trọng. Bấm nút Gợi ý nếu cần.' : 'Vẫn chưa khớp. Bạn có thể bấm nút Xem đáp án để chép lại dòng đúng.'; if (tries[n] >= 2) $('#ans').hidden = false; }
        };
        $('#chk').addEventListener('click', submit); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        $('#hintB').addEventListener('click', () => { help[n] = true; $('#fb').className = 'fb'; $('#fb').textContent = 'Gợi ý: ' + l.hint; });
        $('#ans').addEventListener('click', () => { help[n] = true; inp.value = l.ok[0]; $('#fb').className = 'fb'; $('#fb').textContent = 'Đây là dòng đúng. Bấm nút Kiểm tra để chạy dòng này.'; });
        if (tries.length === 0 && n === 0) { /* không tự focus để khỏi cuộn trang */ }
      }
      drawHw(lab, n);
    }
    // ---------- phần cứng ảo ----------
    function drawHw(lab, n) {
      if (loop) { clearInterval(loop); loop = null; }
      const fn = compile(lab, n); const box = $('#hwbox');
      const note = n < lab.lines.length ? `<p class="hint">Hàm của bạn mới có <b>${n}/${lab.lines.length}</b> dòng. Phần chưa viết, hàm tạm trả về giá trị mặc định.</p>` : '<p class="hint">Hàm đã đủ dòng.</p>';
      const out = (t) => `<div class="out">${t}</div>`;
      const fmt = (v) => (v === undefined ? 'không có gì' : typeof v === 'string' ? `"${v}"` : String(v));
      if (lab.hw === 'led') {
        box.innerHTML = `<h3>Vườn ảo</h3>${note}<div class="ctl"><label for="hSoil">Độ ẩm đất</label><input id="hSoil" type="range" min="0" max="100" value="45"><output id="oSoil">45%</output><label for="hLow">Ngưỡng thấp</label><input id="hLow" type="range" min="5" max="60" value="30"><output id="oLow">30%</output><label for="hHigh">Ngưỡng cao</label><input id="hHigh" type="range" min="40" max="95" value="60"><output id="oHigh">60%</output></div><div id="leds" class="leds"></div><div id="hOut"></div>`;
        const upd = () => { const s = +$('#hSoil').value, lo = +$('#hLow').value, hi = +$('#hHigh').value; $('#oSoil').textContent = s + '%'; $('#oLow').textContent = lo + '%'; $('#oHigh').textContent = hi + '%'; const r = fn(s, lo, hi);
          $('#leds').innerHTML = [[1, '#ef4444', 'Đỏ: khô'], [2, '#22c55e', 'Xanh: đủ'], [3, '#eab308', 'Vàng: ẩm quá']].map(([k, c, t]) => `<div class="led"><i style="background:${r === k ? c : '#e2e8f0'};border-color:${c}"></i>${t}</div>`).join('');
          $('#hOut').innerHTML = out(`<code>ledFor(${s}, ${lo}, ${hi})</code> trả về <b>${fmt(r)}</b>${r === 0 ? ' (chưa có đèn nào, hàm chưa biết xử lý trường hợp này)' : ''}`); };
        ['hSoil', 'hLow', 'hHigh'].forEach((id) => $('#' + id).addEventListener('input', upd)); upd();
      } else if (lab.hw === 'pump') {
        const led = compile(LABS[0], 3);
        box.innerHTML = `<h3>Bơm ảo</h3>${note}<div class="row"><button class="chip on" id="mMan" type="button">Thủ công</button><button class="chip" id="mAut" type="button">Tự động</button></div><div class="ctl"><label for="pSoil">Độ ẩm đất</label><input id="pSoil" type="range" min="0" max="100" value="20"><output id="oPs">20%</output><label for="pMan">Công suất thủ công</label><input id="pMan" type="range" min="0" max="100" value="70"><output id="oPm">70%</output><label for="pAut">Công suất tự động</label><input id="pAut" type="range" min="10" max="100" value="80"><output id="oPa">80%</output></div><div class="pumpbox"><svg viewBox="0 0 80 80" width="110" height="110" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/><g id="blades" fill="#16a34a" style="transform-origin:40px 40px"><path d="M40 40V10a30 30 0 0 1 26 15z"/><path d="M40 40V10a30 30 0 0 1 26 15z" transform="rotate(120 40 40)"/><path d="M40 40V10a30 30 0 0 1 26 15z" transform="rotate(240 40 40)"/></g><circle cx="40" cy="40" r="6" fill="#fff"/></svg><b id="pw">0%</b></div><div id="hOut"></div>`;
        let mode = 'MANUAL'; const set = (m) => { mode = m; $('#mMan').classList.toggle('on', m === 'MANUAL'); $('#mAut').classList.toggle('on', m === 'AUTO'); upd(); };
        const upd = () => { const s = +$('#pSoil').value, m = +$('#pMan').value, a = +$('#pAut').value; $('#oPs').textContent = s + '%'; $('#oPm').textContent = m + '%'; $('#oPa').textContent = a + '%'; const ld = led(s, 30, 60); const r = fn(mode, ld, a, m); const p = typeof r === 'number' ? r : 0;
          $('#pw').textContent = p + '%'; const bl = $('#blades'); bl.style.animation = p > 0 ? `spin ${Math.max(0.15, 1.6 - p / 70)}s linear infinite` : 'none';
          $('#hOut').innerHTML = out(`Chế độ <b>${mode === 'MANUAL' ? 'Thủ công' : 'Tự động'}</b>, đèn tính ra là <b>${ld}</b> (ngưỡng 30% và 60%). <code>pumpPower(...)</code> trả về <b>${fmt(r)}</b>${r === null ? ' (chưa quyết định, bơm tạm tắt)' : ''}`); };
        $('#mMan').addEventListener('click', () => set('MANUAL')); $('#mAut').addEventListener('click', () => set('AUTO')); ['pSoil', 'pMan', 'pAut'].forEach((id) => $('#' + id).addEventListener('input', upd)); upd();
      } else if (lab.hw === 'timeout') {
        box.innerHTML = `<h3>Lệnh bơm ảo</h3>${note}<div class="btns"><button id="tSend" type="button">Server gửi lệnh</button><button id="tRep" type="button" class="alt">ESP32 trả lời</button><button id="tReset" type="button" class="ghostb">Làm lại</button></div><div class="tbar"><i id="tFill"></i><span id="tTxt">0,0 / 5,0 giây</span></div><div id="tBadge" class="status">Chưa gửi lệnh</div><div id="hOut"></div>`;
        let t0 = null, replied = false, frozen = null;
        const upd = () => { if (t0 === null) { $('#hOut').innerHTML = out('Bấm nút Server gửi lệnh để bắt đầu đếm.'); return; } const el = frozen !== null ? frozen : performance.now() - t0; const r = fn(el, replied);
          $('#tFill').style.width = Math.min(100, el / 50) + '%'; $('#tTxt').textContent = (el / 1000).toFixed(1).replace('.', ',') + ' / 5,0 giây';
          const b = $('#tBadge'); b.textContent = fmt(r).replace(/"/g, ''); b.className = 'status ' + (r === 'confirmed' ? 'ok' : r === 'timeout' ? 'bad' : 'wait');
          if (r === 'confirmed' || r === 'timeout') frozen = el;
          $('#hOut').innerHTML = out(`<code>commandStatus(${Math.round(el)}, ${replied})</code> trả về <b>${fmt(r)}</b>`); };
        $('#tSend').addEventListener('click', () => { t0 = performance.now(); replied = false; frozen = null; upd(); });
        $('#tRep').addEventListener('click', () => { if (t0 !== null && frozen === null) { replied = true; upd(); } });
        $('#tReset').addEventListener('click', () => { t0 = null; replied = false; frozen = null; $('#tFill').style.width = '0'; $('#tTxt').textContent = '0,0 / 5,0 giây'; $('#tBadge').className = 'status'; $('#tBadge').textContent = 'Chưa gửi lệnh'; upd(); });
        loop = setInterval(() => { if (!root.closest('[hidden]') && t0 !== null && frozen === null) upd(); }, 100); upd();
      } else if (lab.hw === 'checksum') {
        box.innerHTML = `<h3>Đường truyền ảo giữa ESP32 và Uno</h3>${note}<div class="btns"><button id="cNew" type="button">Gửi lệnh mới</button><button id="cNoise" type="button" class="alt">Gây nhiễu 1 byte</button></div><div class="cs"><div><small>ESP32 gửi (lệnh + checksum)</small><div id="cSend" class="frame"></div></div><div><small>Uno nhận được</small><div id="cRecv" class="frame"></div></div></div><div id="cRes" class="status"></div><div id="hOut"></div>`;
        let data = [0xC1, 204, 1], noisy = null; const hex = (v) => v.toString(16).toUpperCase().padStart(2, '0');
        const upd = () => { const cs = fn(data) & 255; const sent = [...data, cs]; const got = sent.map((v, i) => (noisy && noisy.i === i ? v ^ noisy.mask : v)); const calc = fn(got.slice(0, 3)) & 255; const ok = calc === got[3];
          const cell = (v, i, bad) => `<div class="byte${bad ? ' badb' : ''}"><b>${hex(v)}</b><span>${i < 3 ? ['tem', 'công suất', 'đèn'][i] : 'checksum'}</span></div>`;
          $('#cSend').innerHTML = sent.map((v, i) => cell(v, i, false)).join(''); $('#cRecv').innerHTML = got.map((v, i) => cell(v, i, noisy && noisy.i === i)).join('');
          const r = $('#cRes'); r.className = 'status ' + (noisy ? (ok ? 'bad' : 'ok') : 'ok'); r.textContent = !noisy ? 'Không có nhiễu: Uno nhận lệnh' : ok ? 'Dữ liệu sai vẫn được chấp nhận: Uno nhận lệnh sai' : 'Uno phát hiện sai và bỏ lệnh';
          $('#hOut').innerHTML = out(`Uno tự tính lại: <b>${hex(calc)}</b>, byte checksum nhận được: <b>${hex(got[3])}</b> → ${ok ? 'khớp' : 'khác nhau'}${n < lab.lines.length ? '. Hàm của bạn chưa đủ nên chưa phát hiện được gói bị sai.' : ''}`); };
        $('#cNew').addEventListener('click', () => { data = [0xC1, Math.floor(Math.random() * 256), Math.floor(Math.random() * 4)]; noisy = null; upd(); });
        $('#cNoise').addEventListener('click', () => { noisy = { i: Math.floor(Math.random() * 3), mask: 1 << Math.floor(Math.random() * 8) }; upd(); }); upd();
      } else if (lab.hw === 'raw') {
        box.innerHTML = `<h3>Từ web xuống Uno</h3>${note}<div class="ctl"><label for="rP">Công suất server muốn</label><input id="rP" type="range" min="0" max="100" value="80"><output id="oR1">80%</output></div><div class="rawrow"><div><small>ESP32 đổi thành số</small><div class="bigno" id="rv">0</div></div><div><small>Thang của Uno (0 đến 255)</small><div class="tbar"><i id="rFill"></i><span id="rTxt"></span></div></div></div><div id="hOut"></div>`;
        const upd = () => { const p = +$('#rP').value; $('#oR1').textContent = p + '%'; const r = fn(p); const v = typeof r === 'number' ? r : 0; $('#rv').textContent = fmt(r); $('#rFill').style.width = (v / 255 * 100) + '%'; $('#rTxt').textContent = `${v} / 255`;
          $('#hOut').innerHTML = out(`<code>pctToRaw(${p})</code> trả về <b>${fmt(r)}</b>. Uno hiểu lại là khoảng <b>${Math.round(v * 100 / 255)}%</b>${Math.abs(Math.round(v * 100 / 255) - p) > 1 ? ' (lệch so với ' + p + '%, hàm chưa đúng)' : ' (khớp)'}`); };
        $('#rP').addEventListener('input', upd); upd();
      }
    }
    draw();
  };
})();
