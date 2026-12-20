/* Màn Kiến thức nền: 6 lớp cho mỗi khái niệm, thí nghiệm tương tác và sổ thắc mắc.
   Dữ liệu nằm trong deep.js (DEEP, DEEP_GROUPS) và content.js (GLOSSARY). */
function initKnowledge(root, core) {
  const { $, $$, esc, rich, award, mcq, go, count, isDone } = core;
  const NOTES_KEY = 'btl-tuoicay-nhom3-notes';
  const G = Object.fromEntries(GLOSSARY.map((g) => [g.id, g]));
  const loadNotes = () => { try { return JSON.parse(localStorage.getItem(NOTES_KEY) || '[]'); } catch (e) { return []; } };
  const saveNotes = (n) => { try { localStorage.setItem(NOTES_KEY, JSON.stringify(n.slice(-200))); } catch (e) { /* bỏ qua */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fix = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '∞');
  const LABS = [
    { id: 'soilchain', title: 'Từ độ ẩm đến số ADC', xp: 15 },
    { id: 'divider', title: 'Mạch chia áp', xp: 10 },
    { id: 'pwm', title: 'PWM và công suất bơm', xp: 10 },
    { id: 'binary', title: 'Hai byte ghép thành một số', xp: 10 },
    { id: 'xor', title: 'Checksum XOR', xp: 15 },
    { id: 'qos', title: 'QoS 0 và QoS 1', xp: 15 },
    { id: 'soak', title: 'Thời gian nghỉ sau khi bơm', xp: 15 },
  ];
  let view = { kind: 'list', id: '' };

  root.innerHTML = `<div class="card"><h2>Kiến thức nền</h2><p class="lead">Mỗi khái niệm được trình bày theo 6 lớp: (1) định nghĩa, (2) vai trò trong hệ thống của nhóm, (3) cơ chế: vì sao hoạt động như vậy, (4) tự kiểm chứng bằng một câu hỏi, (5) giới hạn và phương án khác, (6) câu hỏi tiếp theo và nguồn tham khảo. Hãy bắt đầu bằng câu hỏi dẫn dắt ở đầu mỗi khái niệm, thử tự trả lời trước khi đọc tiếp.</p>
    <div class="chips" id="kTabs" role="tablist"><button class="chip" data-k="list" type="button">Khái niệm</button><button class="chip" data-k="labs" type="button">Thí nghiệm</button><button class="chip" data-k="notes" type="button">Sổ thắc mắc</button></div></div><div id="kBody"></div>`;
  $$('#kTabs .chip', root).forEach((b) => b.addEventListener('click', () => { if (b.dataset.k === 'list') go('kien-thuc'); else if (b.dataset.k === 'labs') go('kien-thuc/lab-' + LABS[0].id); else go('kien-thuc/so'); }));

  function open(sub) {
    sub = sub || '';
    if (sub === 'so') view = { kind: 'notes' };
    else if (sub.startsWith('lab-')) view = { kind: 'labs', id: LABS.some((l) => l.id === sub.slice(4)) ? sub.slice(4) : LABS[0].id };
    else if (G[sub] && DEEP[sub]) view = { kind: 'concept', id: sub };
    else view = { kind: 'list' };
    render();
    window.scrollTo({ top: 0 });
  }

  function render() {
    $$('#kTabs .chip', root).forEach((b) => b.classList.toggle('on', (b.dataset.k === 'list' && (view.kind === 'list' || view.kind === 'concept')) || b.dataset.k === view.kind));
    const body = $('#kBody', root);
    if (view.kind === 'list') renderList(body);
    else if (view.kind === 'concept') renderConcept(body, view.id);
    else if (view.kind === 'labs') renderLabs(body, view.id);
    else renderNotes(body);
  }

  /* ---------- danh sách khái niệm ---------- */
  function renderList(body) {
    const total = GLOSSARY.length, got = count('deep:');
    body.innerHTML = `<div class="card"><div class="row between"><div><b>Đã hoàn thành ${got}/${total} khái niệm</b><span class="hint"> · hoàn thành khi trả lời đúng câu tự kiểm chứng ở lớp 4</span></div><input id="kq" type="text" placeholder="Tìm khái niệm" aria-label="Tìm khái niệm" class="ksearch"></div></div><div id="kList"></div>`;
    const draw = (q) => {
      $('#kList', body).innerHTML = DEEP_GROUPS.map(([name, ids]) => {
        const list = ids.filter((id) => G[id] && (!q || (G[id].title + ' ' + G[id].what + ' ' + G[id].names.join(' ')).toLowerCase().includes(q)));
        if (!list.length) return '';
        return `<h3 class="kgroup">${esc(name)}</h3><div class="dgrid">${list.map((id) => { const g = G[id], d = isDone('deep:' + id + ':0'); return `<button type="button" class="dcard${d ? ' got' : ''}" data-id="${id}"><b>${esc(g.title)}</b><span>${esc(DEEP[id].hook)}</span>${d ? '<svg class="ico star" aria-hidden="true"><use href="#i-star"/></svg>' : ''}</button>`; }).join('')}</div>`;
      }).join('') || '<p class="hint">Không tìm thấy khái niệm phù hợp.</p>';
      $$('.dcard', body).forEach((c) => c.addEventListener('click', () => go('kien-thuc/' + c.dataset.id)));
    };
    draw(''); $('#kq', body).addEventListener('input', (e) => draw(e.target.value.trim().toLowerCase()));
  }

  /* ---------- một khái niệm ---------- */
  function allIds() { return DEEP_GROUPS.flatMap(([, ids]) => ids).filter((id) => G[id] && DEEP[id]); }
  function renderConcept(body, id) {
    const g = G[id], d = DEEP[id], ids = allIds(), idx = ids.indexOf(id);
    body.innerHTML = `<div class="card kc"><div class="row between"><button type="button" class="ghost" id="kBack">Danh sách khái niệm</button><div class="btns"><button type="button" class="ghost" id="kPrev" ${idx <= 0 ? 'disabled' : ''}>Khái niệm trước</button><button type="button" class="ghost" id="kNext" ${idx >= ids.length - 1 ? 'disabled' : ''}>Khái niệm sau</button></div></div>
      <h2 style="margin-top:12px">${esc(g.title)}</h2>
      <div class="hookbox"><small>Câu hỏi dẫn dắt</small><p>${rich(d.hook)}</p><p class="hint">Hãy thử trả lời bằng suy luận của bạn trước, rồi đối chiếu với lớp 3.</p></div>
      <ol class="layers">
        <li><h4><span>1</span>Định nghĩa</h4><p>${rich(g.what)}</p></li>
        <li><h4><span>2</span>Trong hệ thống của nhóm</h4><p>${rich(g.here)}</p></li>
        <li><h4><span>3</span>Cơ chế: vì sao hoạt động như vậy</h4>${d.why.map((p) => `<p>${rich(p)}</p>`).join('')}${d.lab ? `<div class="row" style="margin-top:6px"><button type="button" class="alt" id="kLab">Mở thí nghiệm: ${esc(LABS.find((l) => l.id === d.lab).title)}</button></div>` : ''}</li>
        <li><h4><span>4</span>Tự kiểm chứng</h4><div id="kCheck"></div></li>
        <li><h4><span>5</span>Giới hạn và phương án khác</h4><ul>${d.limits.map((p) => `<li>${rich(p)}</li>`).join('')}</ul></li>
        <li><h4><span>6</span>Câu hỏi tiếp theo</h4><ul>${d.next.map((p) => `<li>${rich(p)}</li>`).join('')}</ul>
          ${d.ask.map(([q, a]) => `<details class="qa"><summary>${rich(q)}</summary><p>${rich(a)}</p></details>`).join('')}
          <div class="kask"><label for="kNote"><b>Sổ thắc mắc:</b> ghi một câu hỏi của riêng bạn về khái niệm này (ít nhất 10 ký tự)</label><textarea id="kNote" rows="2" maxlength="300" placeholder="Ví dụ: nếu thay đổi ... thì kết quả sẽ thế nào?"></textarea><div class="row"><button type="button" class="alt" id="kSave">Lưu câu hỏi</button><span id="kSaved" class="hint"></span></div><ul id="kMine" class="kmine"></ul></div></li>
      </ol>
      <p class="refs"><b>Nguồn tham khảo:</b> ${d.refs.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join(' · ')}</p></div>`;
    $('#kBack', body).addEventListener('click', () => go('kien-thuc'));
    $('#kPrev', body).addEventListener('click', () => go('kien-thuc/' + ids[idx - 1]));
    $('#kNext', body).addEventListener('click', () => go('kien-thuc/' + ids[idx + 1]));
    if (d.lab) $('#kLab', body).addEventListener('click', () => go('kien-thuc/lab-' + d.lab));
    mcq($('#kCheck', body), d.check, 'deep:' + id + ':0', 15, 'Hoàn thành khái niệm: ' + g.title);
    const drawMine = () => { const m = loadNotes().filter((n) => n.id === id); $('#kMine', body).innerHTML = m.map((n) => `<li>${esc(n.q)}</li>`).join(''); };
    drawMine();
    $('#kSave', body).addEventListener('click', () => {
      const t = $('#kNote', body).value.trim();
      if (t.length < 10) { $('#kSaved', body).textContent = 'Câu hỏi cần có ít nhất 10 ký tự.'; return; }
      const all = loadNotes(); all.push({ id, q: t, t: Date.now() }); saveNotes(all); $('#kNote', body).value = ''; $('#kSaved', body).textContent = 'Đã lưu vào Sổ thắc mắc (chỉ lưu trong trình duyệt này).';
      award('ask:' + id, 5, 'Đã ghi một câu hỏi'); drawMine();
    });
  }

  /* ---------- sổ thắc mắc ---------- */
  function renderNotes(body) {
    const all = loadNotes();
    body.innerHTML = `<div class="card"><h3>Sổ thắc mắc</h3><p class="lead">Các câu hỏi bạn đã ghi khi học. Một câu hỏi tốt là bước đầu của hiểu sâu: hãy mang những câu hỏi chưa có lời giải tới buổi học hoặc hỏi giảng viên. Sổ chỉ lưu trong trình duyệt này.</p></div>
      <div class="card">${all.length ? `<ul class="knotes">${all.map((n, i) => `<li><div><button type="button" class="linkb" data-id="${esc(n.id)}">${esc(G[n.id] ? G[n.id].title : n.id)}</button><p>${esc(n.q)}</p></div><button type="button" class="ghost" data-del="${i}" aria-label="Xóa câu hỏi">Xóa</button></li>`).join('')}</ul>` : '<p class="hint">Chưa có câu hỏi nào. Ở lớp 6 của mỗi khái niệm có ô để ghi câu hỏi của bạn.</p>'}</div>`;
    $$('.linkb', body).forEach((b) => b.addEventListener('click', () => go('kien-thuc/' + b.dataset.id)));
    $$('[data-del]', body).forEach((b) => b.addEventListener('click', () => { const a = loadNotes(); a.splice(+b.dataset.del, 1); saveNotes(a); renderNotes(body); }));
  }

  /* ---------- thí nghiệm ---------- */
  function renderLabs(body, id) {
    body.innerHTML = `<div class="card"><div class="chips" id="lTabs">${LABS.map((l) => `<button type="button" class="chip${l.id === id ? ' on' : ''}" data-l="${l.id}">${esc(l.title)}<small>${isDone('lab:' + l.id) ? '✓' : ''}</small></button>`).join('')}</div></div><div id="lBody"></div>`;
    $$('#lTabs .chip', body).forEach((b) => b.addEventListener('click', () => go('kien-thuc/lab-' + b.dataset.l)));
    const box = $('#lBody', body);
    ({ soilchain: labSoil, divider: labDivider, pwm: labPwm, binary: labBinary, xor: labXor, qos: labQos, soak: labSoak })[id](box);
  }
  const labCard = (title, intro, inner) => `<div class="card lab"><h3>${title}</h3><p class="lead">${intro}</p>${inner}</div>`;
  const slider = (id, label, min, max, val, step = 1) => `<label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}O"></output>`;
  const qcard = (id) => `<div class="card"><h3>Dự đoán rồi kiểm chứng</h3><p class="hint">Trả lời sau khi đã thử với các thanh trượt phía trên.</p><div id="${id}"></div></div>`;
  const svgOpen = (w, h) => `<svg viewBox="0 0 ${w} ${h}" class="labsvg" role="img" aria-label="Đồ thị minh họa">`;

  /* --- 1. từ độ ẩm đến số ADC --- */
  function labSoil(box) {
    const R1 = 10, RD = 130, RW = 4.15; // kΩ, giá trị minh họa chọn để raw khô 950 và ướt 300 khi cấp 5 V
    const rp = (m, sal) => Math.exp(Math.log(RD) + (Math.log(RW) - Math.log(RD)) * m / 100) / sal;
    const rawOf = (m, o) => { let vout; if (o.state === 'open') vout = o.vs; else if (o.state === 'short') vout = 0; else { const r = rp(m, o.sal); vout = o.vs * r / (r + R1); } return { vout, raw: clamp(Math.round(vout / o.vref * 1023), 0, 1023), r: o.state === 'open' ? Infinity : o.state === 'short' ? 0 : rp(m, o.sal) }; };
    box.innerHTML = labCard('Từ độ ẩm đất đến số ADC', 'Mô hình minh họa toàn bộ chuỗi đo: độ ẩm thật, điện trở giữa hai thanh, điện áp ở điểm giữa mạch chia áp, số ADC, rồi phần trăm hiển thị. Hãy thay đổi từng thông số và quan sát chỗ nào thay đổi.',
      `<div class="grid2"><div><div class="ctl">${slider('sM', 'Độ ẩm thật của đất', 0, 100, 40)}${slider('sVs', 'Điện áp cấp cho module (V)', 3, 5.5, 5, 0.1)}${slider('sSal', 'Độ dẫn điện của nước trong đất (hệ số)', 0.5, 2, 1, 0.1)}${slider('sNz', 'Nhiễu (số mức ADC)', 0, 20, 0)}</div>
        <div class="row"><label for="sRef"><b>Tham chiếu ADC:</b></label><select id="sRef"><option value="5">5 V (mặc định của Uno)</option><option value="3.3">3,3 V</option></select><label for="sSt"><b>Đầu dò:</b></label><select id="sSt"><option value="ok">Cắm bình thường</option><option value="open">Rút khỏi module (hở mạch)</option><option value="short">Chập hai thanh</option></select></div>
        <div class="pipe" id="sPipe"></div><p class="frame-info" id="sNote"></p></div><div>${svgOpen(420, 300)}<g id="sChart"></g></svg><p class="hint">Đường liền: cấu hình hiện tại. Đường nét đứt: cấu hình chuẩn (5 V, hệ số 1). Hai vạch ngang: số hiệu chuẩn của firmware, 950 (0%) và 300 (100%).</p></div></div>
      <p class="hint">Giá trị điện trở 130 kΩ khi khô, 4,15 kΩ khi ướt và điện trở cố định 10 kΩ là số minh họa được chọn để khớp với hiệu chuẩn 950 và 300 của firmware. Cảm biến thật phải được đo và hiệu chuẩn riêng.</p>`) + qcard('sQ');
    const g = (i) => $('#' + i, box);
    const read = () => ({ m: +g('sM').value, vs: +g('sVs').value, sal: +g('sSal').value, nz: +g('sNz').value, vref: +g('sRef').value, state: g('sSt').value });
    const upd = () => {
      const o = read(); g('sMO').textContent = o.m + '%'; g('sVsO').textContent = fix(o.vs, 1) + ' V'; g('sSalO').textContent = fix(o.sal, 1); g('sNzO').textContent = o.nz;
      const r = rawOf(o.m, o); const noise = o.nz ? Math.round((Math.random() * 2 - 1) * o.nz) : 0; const raw = clamp(r.raw + noise, 0, 1023);
      const valid = raw > 3 && raw < 1020; const pct = clamp(Math.round((raw - 950) * 100 / (300 - 950)), 0, 100);
      const led = !valid ? 'Không có (gửi null)' : pct < 30 ? 'Đỏ (khô)' : pct > 60 ? 'Vàng (quá ẩm)' : 'Xanh (đủ ẩm)';
      g('sPipe').innerHTML = [['Độ ẩm thật', o.m + '%'], ['Điện trở hai thanh', r.r === Infinity ? 'vô hạn' : fix(r.r, 1) + ' kΩ'], ['Điện áp ra (AO)', fix(r.vout, 2) + ' V'], ['Số ADC', raw], ['Hợp lệ?', valid ? 'có' : 'không'], ['Độ ẩm hiển thị', valid ? pct + '%' : 'null'], ['Đèn', led]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('<i>→</i>');
      const dry = rawOf(0, o).raw; const notes = [];
      if (o.state === 'open') notes.push('Rút đầu dò: điểm giữa mạch chia áp bị kéo lên gần điện áp cấp, ADC đọc gần giá trị lớn nhất. Giá trị này thuộc đầu dải nên firmware loại bỏ, nếu không hệ thống hiểu nhầm là đất rất khô và bơm.');
      else if (o.state === 'short') notes.push('Chập hai thanh: điện áp ra gần 0 nên ADC đọc gần 0. Giá trị này cũng thuộc đầu dải và bị loại bỏ.');
      else {
        if (o.vs < o.vref - 0.05) notes.push(`Điện áp cấp (${fix(o.vs, 1)} V) thấp hơn tham chiếu ADC (${fix(o.vref, 1)} V): khi đất khô số ADC tối đa chỉ còn khoảng ${dry}, nên mức 0% (950) không thể đạt tới.`);
        if (o.vs > o.vref + 0.05) notes.push('Điện áp ra có thể vượt tham chiếu ADC, số đọc bị chặn ở 1023 và mất thông tin ở đầu dải khô.');
        if (Math.abs(o.sal - 1) > 0.05) notes.push(`Hệ số dẫn điện ${fix(o.sal, 1)} làm điện trở đất ${o.sal > 1 ? 'giảm' : 'tăng'}: cùng độ ẩm thật nhưng độ ẩm hiển thị khác. Đây là lý do cảm biến điện trở cần hiệu chuẩn lại khi đổi loại đất hoặc nước tưới.`);
        if (!notes.length) notes.push('Cấu hình chuẩn: số ADC giảm khi độ ẩm tăng vì điện trở đất giảm, điện áp ở điểm giữa giảm theo.');
      }
      g('sNote').textContent = notes.join(' ');
      let h = ''; for (let k = 0; k <= 4; k++) { const y = 270 - k * 60; h += `<line x1="40" y1="${y}" x2="400" y2="${y}" class="gl"/><text x="34" y="${y + 4}" text-anchor="end" class="gt">${Math.round(k * 1023 / 4)}</text>`; }
      for (let k = 0; k <= 4; k++) h += `<text x="${40 + k * 90}" y="290" text-anchor="middle" class="gt">${k * 25}%</text>`;
      const Y = (v) => 270 - v / 1023 * 240, X = (m) => 40 + m * 3.6;
      [950, 300].forEach((v) => { h += `<line x1="40" y1="${Y(v)}" x2="400" y2="${Y(v)}" class="cal"/>`; });
      const path = (oo, cls) => { let d = ''; for (let m = 0; m <= 100; m += 2) d += (m ? 'L' : 'M') + X(m) + ' ' + Y(rawOf(m, oo).raw) + ' '; return `<path d="${d}" class="${cls}"/>`; };
      h += path({ vs: 5, vref: 5, sal: 1, state: 'ok' }, 'cv0') + path(o, 'cv1') + `<circle cx="${X(o.m)}" cy="${Y(raw)}" r="6" class="pt"/>`;
      g('sChart').innerHTML = h; $('#sChart', box).parentNode.setAttribute('aria-label', 'Số ADC theo độ ẩm đất');
    };
    ['sM', 'sVs', 'sSal', 'sNz', 'sRef', 'sSt'].forEach((i) => g(i).addEventListener('input', upd)); upd();
    mcq($('#sQ', box), { q: 'Với cấu hình chuẩn, kéo độ ẩm thật từ 20% lên 80%. Số ADC và điện trở giữa hai thanh thay đổi thế nào?', opts: ['Cả hai cùng giảm', 'Số ADC tăng, điện trở giảm', 'Cả hai cùng tăng'], a: 0, why: 'Đất ẩm hơn thì điện trở hai thanh giảm. Trong mạch chia áp của module, điện áp ra tỉ lệ với điện trở đầu dò nên cũng giảm, và ADC chỉ đọc tỉ lệ nên số ADC giảm theo.' }, 'lab:soilchain', 15, 'Hoàn thành thí nghiệm ADC');
  }

  /* --- 2. mạch chia áp --- */
  function labDivider(box) {
    box.innerHTML = labCard('Mạch chia áp', 'Điện áp ở điểm giữa hai điện trở nối tiếp phụ thuộc tỉ lệ giữa chúng. Đổi vị trí của điện trở biến đổi (đầu dò) để thấy chiều của số đo đảo ngược.',
      `<div class="grid2"><div><div class="ctl">${slider('dV', 'Điện áp nguồn (V)', 3, 5.5, 5, 0.1)}${slider('dR1', 'Điện trở cố định (kΩ)', 1, 100, 10)}${slider('dR2', 'Điện trở đầu dò (kΩ)', 1, 200, 50)}</div>
        <div class="row"><label for="dPos"><b>Đầu dò nối với:</b></label><select id="dPos"><option value="gnd">GND (điểm giữa lên cao khi đất khô)</option><option value="vcc">Vcc (điểm giữa lên cao khi đất ướt)</option></select></div><div class="pipe" id="dOut"></div><p class="frame-info" id="dNote"></p></div>
        <div>${svgOpen(300, 280)}<g id="dDraw"></g></svg></div></div>`) + qcard('dQ');
    const g = (i) => $('#' + i, box);
    const upd = () => {
      const V = +g('dV').value, R1 = +g('dR1').value, R2 = +g('dR2').value, pos = g('dPos').value; g('dVO').textContent = fix(V, 1) + ' V'; g('dR1O').textContent = R1 + ' kΩ'; g('dR2O').textContent = R2 + ' kΩ';
      const vout = pos === 'gnd' ? V * R2 / (R1 + R2) : V * R1 / (R1 + R2), raw = Math.round(vout / 5 * 1023), slope = pos === 'gnd' ? V * R1 / ((R1 + R2) ** 2) : -V * R1 / ((R1 + R2) ** 2);
      g('dOut').innerHTML = [['Điện áp ra', fix(vout, 2) + ' V'], ['Tỉ lệ so với nguồn', Math.round(vout / V * 100) + '%'], ['Số ADC (tham chiếu 5 V)', raw], ['Độ nhạy', fix(slope * 1000, 0) + ' mV mỗi kΩ']].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('<i></i>');
      g('dNote').textContent = (pos === 'gnd' ? 'Đầu dò ở phía GND: Vout = Vcc × Rp / (R1 + Rp). Rp lớn (đất khô) thì Vout lớn. ' : 'Đầu dò ở phía Vcc: Vout = Vcc × R1 / (Rp + R1). Rp nhỏ (đất ướt) thì Vout lớn. ') + (Math.abs(R2 - R1) < R1 * 0.4 ? 'Rp gần bằng R1 nên độ nhạy cao nhất.' : 'Rp khác R1 nhiều nên độ nhạy giảm ở vùng này.');
      const top = 30, bot = 250, mid = 140, probeTop = pos === 'vcc';
      g('dDraw').innerHTML = `<text x="150" y="20" text-anchor="middle" class="gt">Vcc = ${fix(V, 1)} V</text><line x1="150" y1="24" x2="150" y2="${top + 20}" class="wire"/>
        <rect x="130" y="${top + 20}" width="40" height="${mid - top - 40}" class="${probeTop ? 'res probe' : 'res'}"/><text x="180" y="${(top + mid) / 2 + 8}" class="gt">${probeTop ? 'Đầu dò Rp' : 'R1'}</text>
        <line x1="150" y1="${mid - 20}" x2="150" y2="${mid + 20}" class="wire"/><circle cx="150" cy="${mid}" r="4" class="pt"/><line x1="150" y1="${mid}" x2="240" y2="${mid}" class="wire"/><text x="246" y="${mid + 4}" class="gt">Vout = ${fix(vout, 2)} V</text>
        <rect x="130" y="${mid + 20}" width="40" height="${bot - mid - 40}" class="${probeTop ? 'res' : 'res probe'}"/><text x="180" y="${(mid + bot) / 2 + 8}" class="gt">${probeTop ? 'R1' : 'Đầu dò Rp'}</text>
        <line x1="150" y1="${bot - 20}" x2="150" y2="${bot + 10}" class="wire"/><text x="150" y="${bot + 28}" text-anchor="middle" class="gt">GND</text>`;
    };
    ['dV', 'dR1', 'dR2', 'dPos'].forEach((i) => g(i).addEventListener('input', upd)); upd();
    mcq($('#dQ', box), { q: 'Cố định Vcc = 5 V và R1 = 10 kΩ, đầu dò ở phía GND. Rp bằng 10 kΩ thì điện áp ra là bao nhiêu?', opts: ['2,5 V', '5 V', '10 V'], a: 0, why: 'Vout = 5 × 10 / (10 + 10) = 2,5 V. Hai điện trở bằng nhau thì điện áp chia đều.' }, 'lab:divider', 10, 'Hoàn thành thí nghiệm chia áp');
  }

  /* --- 3. PWM --- */
  function labPwm(box) {
    box.innerHTML = labCard('PWM và công suất bơm', 'Chân D5 chỉ xuất 0 V hoặc 5 V. Tải (bơm qua MOSFET) có quán tính nên chỉ thấy giá trị trung bình. Hãy thay đổi chu kỳ làm việc và quán tính của tải.',
      `<div class="grid2"><div><div class="ctl">${slider('pD', 'Công suất (%)', 0, 100, 80)}${slider('pT', 'Quán tính của tải (ms)', 1, 40, 12)}</div><div class="row"><label for="pF"><b>Tần số PWM:</b></label><select id="pF"><option value="980">980 Hz (chân 5 và 6)</option><option value="490">490 Hz (chân 3, 9, 10, 11)</option></select></div><div class="pipe" id="pOut"></div><p class="frame-info" id="pNote"></p></div><div>${svgOpen(420, 260)}<g id="pDraw"></g></svg><p class="hint">Đường xanh dương: điện áp đặt lên tải (12 V khi MOSFET mở). Đường cam: dòng hoặc tốc độ của tải sau khi bị quán tính làm mượt (đã chuẩn hóa).</p></div></div>`) + qcard('pQ');
    const g = (i) => $('#' + i, box);
    const upd = () => {
      const D = +g('pD').value / 100, tau = +g('pT').value / 1000, f = +g('pF').value, T = 1 / f; g('pDO').textContent = Math.round(D * 100) + '%'; g('pTO').textContent = g('pT').value + ' ms';
      const cycles = 4, N = 800, total = cycles * T, dt = total / N; let y = 0, dv = '', dy = ''; let ymin = 1e9, ymax = -1e9;
      for (let k = 0; k <= N; k++) { const t = k * dt, ph = (t % T) / T, v = ph < D ? 1 : 0; y += (v - y) * dt / Math.max(tau, 1e-6); const x = 30 + t / total * 380; dv += (k ? 'L' : 'M') + x + ' ' + (110 - v * 80) + ' '; dy += (k ? 'L' : 'M') + x + ' ' + (240 - y * 80) + ' '; if (k > N / 2) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); } }
      g('pDraw').innerHTML = `<text x="30" y="20" class="gt">Điện áp trên tải</text><path d="${dv}" class="cv1"/><line x1="30" y1="${110 - D * 80}" x2="410" y2="${110 - D * 80}" class="cal"/><text x="30" y="140" class="gt">Sau khi bị quán tính làm mượt</text><path d="${dy}" class="cv2"/><line x1="30" y1="${240 - D * 80}" x2="410" y2="${240 - D * 80}" class="cal"/>`;
      const ripple = Math.max(0, ymax - ymin);
      g('pOut').innerHTML = [['analogWrite', Math.round(D * 255)], ['Điện áp trung bình', fix(D * 12, 1) + ' V'], ['Chu kỳ', fix(T * 1000, 2) + ' ms'], ['Gợn của tải', Math.round(ripple * 100) + '%']].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('<i></i>');
      g('pNote').textContent = ripple > 0.3 ? 'Quán tính của tải nhỏ so với chu kỳ PWM nên đáp ứng của tải dao động mạnh theo từng xung. Tải thật sẽ rung và nóng hơn.' : 'Quán tính của tải lớn hơn chu kỳ PWM nhiều nên đáp ứng gần như phẳng và bằng giá trị trung bình.';
    };
    ['pD', 'pT', 'pF'].forEach((i) => g(i).addEventListener('input', upd)); upd();
    mcq($('#pQ', box), { q: 'Quán tính của tải rất nhỏ so với chu kỳ PWM. Hiện tượng nào xảy ra?', opts: ['Tải đáp ứng theo từng xung bật tắt thay vì theo giá trị trung bình', 'Điện áp trung bình tăng lên', 'Chu kỳ làm việc tự đổi'], a: 0, why: 'Cơ chế làm trung bình nằm ở tải. Nếu tải đủ nhanh để theo từng xung thì không còn hiệu ứng làm mượt, nên cần tần số PWM cao hơn nhiều so với thời hằng của tải.' }, 'lab:pwm', 10, 'Hoàn thành thí nghiệm PWM');
  }

  /* --- 4. hai byte --- */
  function labBinary(box) {
    box.innerHTML = labCard('Hai byte ghép thành một số', 'Một byte chỉ chứa 0 đến 255. Số lớn hơn được tách thành byte thấp và byte cao rồi ghép lại ở phía nhận.',
      `<div class="ctl">${slider('bN', 'Giá trị cần gửi', 0, 1023, 610)}</div><div class="row"><button type="button" class="ghost" data-p="610">ADC 610</button><button type="button" class="ghost" data-p="285">Nhiệt độ 28,5 ×10 = 285</button><button type="button" class="ghost" data-p="1023">Giá trị lớn nhất của ADC</button></div><div id="bOut"></div>`) + qcard('bQ');
    const g = (i) => $('#' + i, box);
    const bits = (v, n) => v.toString(2).padStart(n, '0');
    const upd = () => {
      const n = +g('bN').value; g('bNO').textContent = n; const lo = n & 255, hi = n >> 8;
      g('bOut').innerHTML = `<div class="bitrow"><small>16 bit</small><code>${bits(hi, 8)} ${bits(lo, 8)}</code></div><div class="pipe"><div><small>Byte cao</small><b>0x${hi.toString(16).toUpperCase().padStart(2, '0')}</b><span>${hi} = ${bits(hi, 8)}</span></div><i>×256 +</i><div><small>Byte thấp</small><b>0x${lo.toString(16).toUpperCase().padStart(2, '0')}</b><span>${lo} = ${bits(lo, 8)}</span></div><i>=</i><div><small>Giá trị ghép lại</small><b>${hi * 256 + lo}</b><span>${hi} × 256 + ${lo}</span></div></div><p class="frame-info">Trong khung I²C của dự án, byte thấp được gửi trước, byte cao gửi sau. Nếu phía nhận đọc ngược thứ tự thì giá trị ${n} bị hiểu thành ${lo * 256 + hi}.</p>`;
    };
    g('bN').addEventListener('input', upd); $$('[data-p]', box).forEach((b) => b.addEventListener('click', () => { g('bN').value = b.dataset.p; upd(); })); upd();
    mcq($('#bQ', box), { q: 'Giá trị 1023 (lớn nhất của ADC 10 bit) được tách thành byte cao và byte thấp là bao nhiêu?', opts: ['Byte cao 3 và byte thấp 255', 'Byte cao 4 và byte thấp 0', 'Byte cao 10 và byte thấp 23'], a: 0, why: '1023 = 3 × 256 + 255. Ở dạng nhị phân là 0000 0011 1111 1111.' }, 'lab:binary', 10, 'Hoàn thành thí nghiệm hai byte');
  }

  /* --- 5. XOR --- */
  function labXor(box) {
    const hex = (v) => '0x' + v.toString(16).toUpperCase().padStart(2, '0');
    box.innerHTML = labCard('Checksum XOR', 'Khung lệnh gồm 4 byte: byte mở đầu 0xC1, công suất, đèn và checksum. Hãy gây nhiễu bằng cách bấm vào từng bit của khung nhận, rồi xem phía nhận có phát hiện được không.',
      `<div class="ctl">${slider('xP', 'Công suất (0 đến 255)', 0, 255, 204)}<label for="xL">Đèn</label><select id="xL"><option value="0">0: tắt</option><option value="1" selected>1: đỏ</option><option value="2">2: xanh</option><option value="3">3: vàng</option></select><span></span></div>
      <div id="xGrid"></div><div class="btns"><button type="button" class="alt" id="xOne">Đảo 1 bit ngẫu nhiên</button><button type="button" class="alt" id="xTwo">Đảo 2 bit cùng một cột</button><button type="button" class="ghost" id="xRst">Khôi phục</button></div><div id="xRes"></div>`) + qcard('xQ');
    const g = (i) => $('#' + i, box);
    let sent = [], recv = [];
    const rebuild = () => { const p = +g('xP').value, l = +g('xL').value; g('xPO').textContent = p; const b = [0xC1, p, l]; sent = [...b, b[0] ^ b[1] ^ b[2]]; recv = [...sent]; draw(); };
    const draw = () => {
      const names = ['Byte mở đầu', 'Công suất', 'Đèn', 'Checksum'];
      g('xGrid').innerHTML = `<div class="bitgrid"><div class="bh"><span></span>${[7, 6, 5, 4, 3, 2, 1, 0].map((k) => `<span>bit ${k}</span>`).join('')}<span>Hex</span></div>${recv.map((v, r) => `<div class="br"><span class="bn2">${names[r]}</span>${[7, 6, 5, 4, 3, 2, 1, 0].map((k) => `<button type="button" class="bit${(v >> k) & 1 ? ' one' : ''}${((v ^ sent[r]) >> k) & 1 ? ' flip' : ''}" data-r="${r}" data-k="${k}" aria-label="${names[r]} bit ${k}">${(v >> k) & 1}</button>`).join('')}<code>${hex(v)}</code></div>`).join('')}</div>`;
      $$('.bit', box).forEach((b) => b.addEventListener('click', () => { recv[+b.dataset.r] ^= 1 << +b.dataset.k; draw(); }));
      const calc = recv[0] ^ recv[1] ^ recv[2], ok = calc === recv[3], changed = recv.some((v, i) => v !== sent[i]);
      const accepted = ok && recv[0] === 0xC1; const wrongData = accepted && changed;
      g('xRes').innerHTML = `<div class="pipe"><div><small>Checksum tính lại ở phía nhận</small><b>${hex(calc)}</b><span>${hex(recv[0])} XOR ${hex(recv[1])} XOR ${hex(recv[2])}</span></div><i>so với</i><div><small>Checksum nhận được</small><b>${hex(recv[3])}</b></div><i>→</i><div><small>Kết luận</small><b class="${accepted ? (wrongData ? 'badtxt' : 'oktxt') : 'badtxt'}">${accepted ? 'Chấp nhận' : 'Loại bỏ'}</b></div></div><p class="frame-info">${!changed ? 'Khung nguyên vẹn nên được chấp nhận.' : wrongData ? 'Khung đã bị sai nhưng checksum vẫn khớp nên được chấp nhận. Đây là điểm yếu của XOR: hai bit sai cùng một cột triệt tiêu nhau.' : 'Khung bị sai và phía nhận phát hiện nên loại bỏ khung.'}</p>`;
    };
    g('xP').addEventListener('input', rebuild); g('xL').addEventListener('input', rebuild); g('xRst').addEventListener('click', rebuild);
    g('xOne').addEventListener('click', () => { rebuild(); recv[Math.floor(Math.random() * 4)] ^= 1 << Math.floor(Math.random() * 8); draw(); });
    g('xTwo').addEventListener('click', () => { rebuild(); const k = Math.floor(Math.random() * 8); const r1 = Math.floor(Math.random() * 3); let r2 = (r1 + 1 + Math.floor(Math.random() * 2)) % 3; if (r2 === r1) r2 = (r1 + 1) % 3; recv[r1] ^= 1 << k; recv[r2] ^= 1 << k; draw(); });
    rebuild();
    mcq($('#xQ', box), { q: 'Bấm Đảo 2 bit cùng một cột vài lần. Kết quả quan sát được là gì?', opts: ['Checksum vẫn khớp nên khung sai vẫn được chấp nhận', 'Checksum luôn khác nên khung luôn bị loại', 'Khung tự được sửa lại'], a: 0, why: 'Mỗi cột bit bị đảo hai lần nên tính chẵn lẻ của cột không đổi và XOR không đổi. Muốn phát hiện loại lỗi này cần CRC.' }, 'lab:xor', 15, 'Hoàn thành thí nghiệm XOR');
  }

  /* --- 6. QoS --- */
  function labQos(box) {
    box.innerHTML = labCard('QoS 0 và QoS 1 trên đường truyền mất gói', 'Gửi 30 bản tin qua đường truyền có xác suất mất gói. QoS 0 gửi một lần. QoS 1 gửi lại khi chưa nhận được PUBACK, tối đa 5 lần mỗi bản tin. Mất gói áp dụng cho cả bản tin lẫn PUBACK.',
      `<div class="ctl">${slider('qL', 'Xác suất mất gói', 0, 60, 30)}</div><div class="btns"><button type="button" id="qGo">Chạy mô phỏng</button></div><div id="qOut"></div>`) + qcard('qQ');
    const g = (i) => $('#' + i, box);
    const run = () => {
      const p = +g('qL').value / 100, N = 30; g('qLO').textContent = Math.round(p * 100) + '%'; const lose = () => Math.random() < p;
      let d0 = 0, tx0 = N; for (let i = 0; i < N; i++) if (!lose()) d0++;
      let d1 = 0, dup = 0, tx1 = 0, giveUp = 0;
      for (let i = 0; i < N; i++) { let arrivals = 0, acked = false; for (let a = 0; a < 5 && !acked; a++) { tx1++; if (!lose()) { arrivals++; if (!lose()) acked = true; } } if (arrivals > 0) d1++; else giveUp++; dup += Math.max(0, arrivals - 1); }
      g('qOut').innerHTML = `<table class="tbl"><thead><tr><th>Chế độ</th><th>Số bản tin đến nơi</th><th>Số bản tin trùng</th><th>Số lần gửi</th></tr></thead><tbody><tr><td>QoS 0</td><td>${d0}/${N}</td><td>0</td><td>${tx0}</td></tr><tr><td>QoS 1</td><td>${d1}/${N}${giveUp ? ` (${giveUp} bản tin bỏ cuộc)` : ''}</td><td>${dup}</td><td>${tx1}</td></tr></tbody></table><p class="frame-info">QoS 1 tăng khả năng đến nơi nhưng tốn thêm lượt gửi và có thể làm bên nhận thấy bản tin hai lần. Ứng dụng phải chịu được bản tin trùng (cmdId giúp việc này).</p>`;
    };
    g('qL').addEventListener('input', () => { g('qLO').textContent = g('qL').value + '%'; }); g('qGo').addEventListener('click', run); g('qLO').textContent = '30%'; run();
    mcq($('#qQ', box), { q: 'Với số đo gửi mỗi 2 giây, vì sao QoS 0 là lựa chọn hợp lý?', opts: ['Mất một mẫu không quan trọng vì 2 giây sau có mẫu mới thay thế', 'QoS 0 luôn đến nơi', 'QoS 0 được mã hóa mạnh hơn'], a: 0, why: 'Chi phí của việc mất một số đo thấp, còn QoS cao hơn tốn thêm gói tin và bộ nhớ trên thiết bị nhỏ. Lệnh đổi Wi-Fi hiếm và quan trọng nên dùng QoS 1.' }, 'lab:qos', 15, 'Hoàn thành thí nghiệm QoS');
  }

  /* --- 7. thời gian nghỉ --- */
  function labSoak(box) {
    box.innerHTML = labCard('Thời gian nghỉ sau khi bơm', 'Nước từ vòi mất thời gian mới thấm tới đầu dò, nên số đo trễ so với độ ẩm thực. Hãy bật và tắt thời gian nghỉ 60 giây, thay đổi độ trễ, và xem độ ẩm thực có vượt ngưỡng cao hay không. Đây là mô hình minh họa, không phải số đo thực tế.',
      `<div class="grid2"><div><div class="ctl">${slider('kD', 'Độ trễ nước thấm tới đầu dò (s)', 5, 90, 50)}</div><div class="row"><label class="switch"><input id="kS" type="checkbox" checked> Bật thời gian nghỉ 60 giây sau mỗi đợt bơm</label></div><div class="pipe" id="kOut"></div><p class="frame-info" id="kNote"></p></div><div>${svgOpen(420, 280)}<g id="kDraw"></g></svg><p class="hint">Đường liền: độ ẩm thực. Đường nét đứt: số đo của cảm biến (trễ). Vạch ngang: ngưỡng 30% và 60%. Vùng tô: bơm đang chạy.</p></div></div>`) + qcard('kQ');
    const g = (i) => $('#' + i, box);
    const sim = (delay, soak) => {
      const T = 330, RATE = 0.6, LOW = 30, MAX = 45, REST = 60; const th = [], rd = []; const pump = []; let theta = 15, runAt = null, until = 0, peak = theta, runs = 0, pumped = 0;
      for (let t = 0; t < T; t++) {
        th.push(theta); const idx = t - delay; const target = idx >= 0 ? th[idx] : th[0]; const prev = rd.length ? rd[rd.length - 1] : th[0]; const reading = prev + (target - prev) * 0.25; rd.push(reading);
        let on = false;
        if (runAt !== null) { if (reading >= LOW || t - runAt >= MAX) { runAt = null; if (soak) until = t + REST; } else on = true; }
        else if (reading < LOW && t >= until) { runAt = t; on = true; runs++; }
        pump.push(on); if (on) { theta += RATE; pumped++; } peak = Math.max(peak, theta);
      }
      return { th, rd, pump, peak, runs, pumped, T };
    };
    const upd = () => {
      const d = +g('kD').value, soak = g('kS').checked; g('kDO').textContent = d + ' s'; const r = sim(d, soak);
      const X = (t) => 40 + t / r.T * 370, Y = (v) => 250 - v / 100 * 220; let h = '';
      for (let k = 0; k <= 4; k++) { const y = Y(k * 25); h += `<line x1="40" y1="${y}" x2="410" y2="${y}" class="gl"/><text x="34" y="${y + 4}" text-anchor="end" class="gt">${k * 25}%</text>`; }
      for (let k = 0; k <= 5; k++) h += `<text x="${X(k * 60)}" y="272" text-anchor="middle" class="gt">${k * 60} s</text>`;
      r.pump.forEach((on, t) => { if (on) h += `<rect x="${X(t)}" y="30" width="${370 / r.T + 0.3}" height="220" class="pumpbar"/>`; });
      [30, 60].forEach((v) => { h += `<line x1="40" y1="${Y(v)}" x2="410" y2="${Y(v)}" class="cal"/>`; });
      const path = (a) => a.map((v, t) => (t ? 'L' : 'M') + X(t) + ' ' + Y(Math.min(100, v))).join(' ');
      h += `<path d="${path(r.th)}" class="cv1"/><path d="${path(r.rd)}" class="cv2 dash"/>`; g('kDraw').innerHTML = h;
      g('kOut').innerHTML = [['Độ ẩm thực cao nhất', Math.round(r.peak) + '%'], ['Số đợt bơm', r.runs], ['Tổng thời gian bơm', r.pumped + ' s']].map(([k, v]) => `<div><small>${k}</small><b class="${k.startsWith('Độ ẩm') && r.peak > 60 ? 'badtxt' : ''}">${v}</b></div>`).join('<i></i>');
      g('kNote').textContent = r.peak > 60 ? 'Độ ẩm thực vượt ngưỡng cao 60%: đất bị tưới quá mức vì bộ điều khiển bơm tiếp theo số đo cũ.' : soak ? 'Nhờ thời gian nghỉ, bộ điều khiển chờ nước thấm tới đầu dò rồi mới đo lại nên không bơm thừa.' : 'Với độ trễ này chưa thấy tưới thừa. Hãy tăng độ trễ để thấy ảnh hưởng.';
    };
    g('kD').addEventListener('input', upd); g('kS').addEventListener('change', upd); upd();
    mcq($('#kQ', box), { q: 'Đặt độ trễ 60 giây, tắt thời gian nghỉ. Vì sao độ ẩm thực vượt ngưỡng cao?', opts: ['Hết đợt bơm tối đa mà số đo vẫn thấp nên bơm khởi động lại ngay, trong khi nước chưa tới đầu dò', 'Bơm tự tăng công suất', 'Cảm biến đo sai độ ẩm của không khí'], a: 0, why: 'Số đo phản ánh độ ẩm cách đây một khoảng trễ. Không có thời gian nghỉ thì bộ điều khiển hành động theo thông tin cũ. Thời gian nghỉ cho phép thông tin kịp cập nhật.' }, 'lab:soak', 15, 'Hoàn thành thí nghiệm thời gian nghỉ');
  }

  return { open };
}
