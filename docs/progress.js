/* Hồ sơ: xuất/nhập mã tiến trình và bảng xếp hạng. */
(function () {
  // Bảng điểm tối đa theo tiền tố (khớp với supabase/leaderboard.sql)
  const RULES = [['term:', 2], ['met:', 5], ['cast:q:', 10], ['mail:', 10], ['story:', 10], ['order:', 20], ['codeq:', 10], ['typed:', 5], ['typedlab:', 25],
    ['deep:', 15], ['lab:', 15], ['ask:', 5], ['build:m:', 3], ['build:l:', 4], ['build:s', 20], ['build:cap:', 5], ['predict:', 10], ['gen:', 25], ['gen:open', 20],
    ['m-pump', 30], ['m-timeout', 30], ['m-maxrun', 30], ['m-auto', 30], ['m-null', 20], ['m-user', 20], ['m-ap', 30], ['m-recover', 20], ['m-wbad', 30], ['m-wgood', 20], ['m-broker', 20]];
  const maxXp = (id) => { let best = null; for (const [p, x] of RULES) if (id.startsWith(p) && (!best || p.length > best[0].length)) best = [p, x]; return best ? best[1] : 0; };
  const capOf = (ids) => ids.reduce((s, id) => s + maxXp(id), 0);
  const ID_OK = /^[A-Za-z0-9:_.\-]{1,64}$/, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const PKEY = 'btl-tuoicay-nhom3-profile';
  const loadProf = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}'); } catch (e) { return {}; } };
  const saveProf = (p) => { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) { /* bỏ qua */ } };
  const newId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (crypto.getRandomValues(new Uint8Array(1))[0] & 15); return (c === 'x' ? r : (r & 3) | 8).toString(16); }));

  // ---- mã hoá: JSON -> nén -> base64 an toàn cho URL ----
  const b64 = (u8) => { let s = ''; u8.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0').slice(0, 6); };
  const pipe = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());
  async function encode(obj) {
    const raw = new TextEncoder().encode(JSON.stringify(obj));
    let ver = 'BTL0', body = raw;
    if (window.CompressionStream) { try { body = await pipe(raw, new CompressionStream('deflate-raw')); ver = 'BTL1'; } catch (e) { body = raw; ver = 'BTL0'; } }
    const payload = b64(body); return `${ver}.${payload}.${fnv(payload)}`;
  }
  async function decode(text) {
    const t = String(text || '').replace(/\s+/g, ''); const m = /^(BTL[01])\.([A-Za-z0-9_-]+)\.([0-9a-f]{6})$/.exec(t);
    if (!m) throw new Error('Mã không đúng dạng. Mã hợp lệ bắt đầu bằng BTL1. và kết thúc bằng 6 ký tự.');
    if (fnv(m[2]) !== m[3]) throw new Error('Mã bị thiếu hoặc sai ký tự (kiểm tra lại, hãy copy toàn bộ).');
    let bytes = unb64(m[2]);
    if (m[1] === 'BTL1') { if (!window.DecompressionStream) throw new Error('Trình duyệt này quá cũ để đọc mã. Hãy dùng Chrome, Edge hoặc Safari bản mới.'); bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); }
    let o; try { o = JSON.parse(new TextDecoder().decode(bytes)); } catch (e) { throw new Error('Không đọc được nội dung của mã.'); }
    if (!o || !Array.isArray(o.d) || o.d.length > 400) throw new Error('Nội dung mã không hợp lệ.');
    const ids = [...new Set(o.d.filter((x) => typeof x === 'string' && ID_OK.test(x) && maxXp(x) > 0))];
    return { ids, xp: Number.isFinite(o.x) ? Math.max(0, Math.min(o.x, capOf(ids))) : capOf(ids), pid: typeof o.p === 'string' && UUID.test(o.p) ? o.p : null, name: typeof o.n === 'string' ? o.n.slice(0, 20) : '' };
  }

  window.initProfile = function (root, api) {
    const { esc, P, merge, titleOf, toast } = api;
    const cfg = window.BTL_CONFIG || {}; const enabled = !!(/^https:\/\//.test(cfg.SUPABASE_URL || '') && cfg.SUPABASE_ANON_KEY);
    const base = (cfg.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '').replace(/\/+$/, '');
    const $ = (s) => root.querySelector(s);
    let prof = loadProf(); if (!prof.pid) { prof.pid = newId(); saveProf(prof); }
    async function rpc(fn, body) {
      const h = { 'Content-Type': 'application/json', apikey: cfg.SUPABASE_ANON_KEY }; if (cfg.SUPABASE_ANON_KEY.startsWith('eyJ')) h.Authorization = 'Bearer ' + cfg.SUPABASE_ANON_KEY;
      let r; try { r = await fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body) }); } catch (e) { throw new Error('Không kết nối được tới bảng xếp hạng. Kiểm tra mạng rồi thử lại.'); }
      const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* bỏ qua */ }
      if (!r.ok) { const m = (j && j.message) || ''; const det = ` Chi tiết kỹ thuật: HTTP ${r.status}${j && j.code ? ', mã ' + j.code : ''}${m ? ', ' + m.slice(0, 160) : ''}.`; throw new Error((j && j.code === 'PGRST125' ? 'Địa chỉ Supabase trong config.js chưa đúng đường dẫn.' : /qua nhanh/.test(m) ? 'Bạn gửi hơi nhanh, đợi vài giây rồi thử lại.' : /ten phai/.test(m) ? 'Biệt danh phải dài từ 2 đến 20 ký tự.' : /day/.test(m) ? 'Bảng xếp hạng đã đủ người.' : r.status === 404 ? 'Supabase không tìm thấy các hàm của bảng xếp hạng: file SQL chưa chạy thành công, hoặc Supabase chưa làm mới danh sách hàm.' : 'Bảng xếp hạng báo lỗi.') + det); }
      return j;
    }
    const ago = (iso) => { const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); return s < 90 ? 'vừa xong' : s < 5400 ? Math.round(s / 60) + ' phút trước' : s < 129600 ? Math.round(s / 3600) + ' giờ trước' : Math.round(s / 86400) + ' ngày trước'; };

    root.innerHTML = `
      <div class="card"><h2>Hồ sơ của bạn</h2><p class="lead">Điểm của bạn đang lưu trong trình duyệt này. Muốn mang sang máy khác, hãy xuất ra một <b>mã tiến trình</b>. Muốn so điểm với bạn học, hãy bật <b>bảng xếp hạng</b> ở dưới.</p>
        <div class="row"><b id="pSum"></b></div></div>
      <div class="tgrid"><div class="card"><h3>Mã tiến trình</h3>
        <p class="hint">Bấm nút Tạo mã của tôi, sao chép đoạn chữ, rồi dán vào ô Nhập mã ở máy hoặc trình duyệt khác. Dán xong là điểm được <b>gộp</b> vào, không làm mất điểm đang có.</p>
        <div class="btns"><button type="button" id="pMake">Tạo mã của tôi</button><button type="button" id="pCopy" class="alt" hidden>Sao chép mã</button></div>
        <textarea id="pOut" class="codearea" readonly rows="4" placeholder="Mã sẽ hiện ở đây" aria-label="Mã tiến trình của bạn"></textarea>
        <h3 style="margin-top:16px">Nhập mã</h3><textarea id="pIn" class="codearea" rows="4" placeholder="Dán mã BTL1... vào đây" aria-label="Dán mã tiến trình"></textarea>
        <div class="btns"><button type="button" id="pImp">Nhập mã</button></div><div id="pMsg" class="fbline" aria-live="polite"></div>
        <details class="mech"><summary>Mã này hoạt động thế nào?</summary><div class="mechbody">
          <p>Trang không có máy chủ để ghi nhớ bạn, nên việc lưu tiến trình nghĩa là <b>chép tình trạng của bạn ra một đoạn chữ</b>.</p>
          <ol><li><b>Gom lại:</b> trang lấy danh sách mã các mục bạn đã làm (ví dụ <code>term:mqtt</code>, <code>m-pump</code>) cùng số XP.</li>
          <li><b>Nén:</b> danh sách khá dài nên được nén lại cho ngắn bằng thuật toán deflate, giống như file zip.</li>
          <li><b>Đổi thành chữ:</b> dữ liệu sau khi nén là các byte không đọc được. Nó được đổi sang <b>base64</b> để chỉ còn chữ và số, copy dán qua tin nhắn được.</li>
          <li><b>Gắn mã kiểm tra:</b> 6 ký tự cuối là checksum, cùng ý tưởng với checksum I²C của hệ thống tưới. Thiếu hoặc sai một ký tự là trang biết ngay.</li></ol>
          <p>Nhập mã là chạy ngược lại: kiểm tra checksum, giải mã, giải nén, rồi gộp vào điểm hiện có. Trang chỉ nhận những mã mục nó biết và tính lại điểm tối đa cho từng mục.</p>
          <p class="hint">Lưu ý: mã không phải chìa khoá bảo mật. Ai cũng tự tạo được một mã, nên đừng dùng nó để chứng minh điểm số. Nó chỉ để chuyển tiến trình giữa các máy.</p></div></details></div>
        <div class="card" id="lbCard"></div></div>`;

    const refreshSum = () => { const p = P(); $('#pSum').textContent = `${p.xp} XP · ${Object.keys(p.done).length} mục đã làm · ${titleOf(p.xp)}`; };
    refreshSum();
    $('#pMake').addEventListener('click', async () => {
      const p = P(); const code = await encode({ d: Object.keys(p.done).filter((k) => maxXp(k) > 0), x: p.xp, p: prof.pid, n: prof.name || '' });
      $('#pOut').value = code; $('#pCopy').hidden = false; $('#pMsg').className = 'fbline'; $('#pMsg').textContent = `Mã dài ${code.length} ký tự. Hãy copy toàn bộ.`;
    });
    $('#pCopy').addEventListener('click', async () => { const o = $('#pOut'); o.select(); try { await navigator.clipboard.writeText(o.value); toast('Đã copy mã tiến trình'); } catch (e) { document.execCommand && document.execCommand('copy'); toast('Đã chọn sẵn mã, bấm Ctrl+C để copy'); } });
    $('#pImp').addEventListener('click', async () => {
      const msg = $('#pMsg');
      try {
        const c = await decode($('#pIn').value); const p = P(); const have = new Set(Object.keys(p.done));
        const union = [...new Set([...have, ...c.ids])]; const addNew = c.ids.filter((i) => !have.has(i)).length;
        const sub = c.ids.every((i) => have.has(i)), sup = [...have].every((i) => c.ids.includes(i) || maxXp(i) === 0);
        const xp = sub ? p.xp : sup ? Math.min(Math.max(c.xp, p.xp), capOf(union)) : capOf(union);
        merge(union, xp);
        if (!prof.submitted && c.pid) { prof.pid = c.pid; if (c.name) prof.name = c.name; saveProf(prof); }
        msg.className = 'fbline ok'; msg.textContent = addNew ? `Đã nhập: thêm ${addNew} mục mới. Điểm hiện tại: ${P().xp} XP.` : 'Mã hợp lệ, nhưng bạn đã có đủ các mục trong mã này rồi.';
        $('#pIn').value = ''; refreshSum(); if (enabled) load(); else drawLb(); toast('Đã gộp tiến trình');
      } catch (e) { msg.className = 'fbline bad'; msg.textContent = e.message; }
    });

    // ---- bảng xếp hạng ----
    const lb = $('#lbCard'); let rows = null, err = '';
    function drawLb() {
      if (!enabled) { lb.innerHTML = `<h3>Bảng xếp hạng</h3><p class="hint">Bảng xếp hạng chưa được bật. Người quản lý trang cần chạy file <code>supabase/leaderboard.sql</code> trong Supabase, rồi điền địa chỉ và khoá công khai vào <code>docs/config.js</code>. Các phần còn lại của trang vẫn dùng bình thường.</p>`; return; }
      const p = P();
      lb.innerHTML = `<h3>Bảng xếp hạng</h3>
        <p class="hint">Chỉ <b>biệt danh</b> và điểm của bạn được hiện công khai. Đừng dùng họ tên đầy đủ, email hay số điện thoại. Bạn có thể xoá mình khỏi bảng bất cứ lúc nào.</p>
        <div class="ctl2"><label for="lbName">Biệt danh (2 đến 20 ký tự)</label><input id="lbName" type="text" maxlength="20" autocomplete="off" value="${esc(prof.name || '')}" placeholder="Ví dụ: Kỹ sư Mưa"></div>
        <label class="switch"><input id="lbOk" type="checkbox" ${prof.submitted ? 'checked' : ''}> Mình đồng ý hiện biệt danh và điểm của mình trên bảng xếp hạng công khai</label>
        <div class="btns"><button type="button" id="lbSend">${prof.submitted ? 'Cập nhật điểm của tôi' : 'Gửi điểm lên bảng'}</button><button type="button" id="lbRef" class="ghostb2">Làm mới bảng</button>${prof.submitted ? '<button type="button" id="lbDel" class="ghostb2">Xoá tôi khỏi bảng</button>' : ''}</div>
        <div id="lbMsg" class="fbline" aria-live="polite">${esc(err)}</div>
        <div id="lbTable">${rows === null ? '<p class="hint">Đang tải bảng...</p>' : tableHtml()}</div>`;
      $('#lbSend').addEventListener('click', () => submit(true)); $('#lbRef').addEventListener('click', () => load());
      const d = $('#lbDel'); if (d) d.addEventListener('click', async () => { try { await rpc('lb_delete', { p_id: prof.pid }); prof.submitted = false; saveProf(prof); err = ''; toast('Đã xoá bạn khỏi bảng xếp hạng'); await load(); } catch (e) { $('#lbMsg').className = 'fbline bad'; $('#lbMsg').textContent = e.message; } });
    }
    function tableHtml() {
      if (!rows.length) return '<p class="hint">Chưa có ai trên bảng. Hãy là người đầu tiên!</p>';
      return `<table class="lbt"><thead><tr><th>#</th><th>Biệt danh</th><th>Cấp</th><th>XP</th><th>Mục</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}${i < 3 ? ' top' + (i + 1) : ''}"><td>${i + 1}</td><td>${esc(r.nickname)}${r.me ? ' <small>(bạn)</small>' : ''}<small class="ago">${esc(ago(r.updated_at))}</small></td><td>${esc(titleOf(r.xp))}</td><td><b>${r.xp}</b></td><td>${r.items}</td></tr>`).join('')}</tbody></table>`;
    }
    async function load() { try { rows = await rpc('lb_top', { p_limit: 50, p_me: prof.pid }); err = ''; const mine = rows.find((r) => r.me); if (mine && !prof.submitted) { prof.submitted = true; prof.name = mine.nickname; saveProf(prof); } } catch (e) { err = e.message; if (rows === null) rows = []; } drawLb(); if (err) $('#lbMsg').className = 'fbline bad'; }
    async function submit(manual) {
      const name = ($('#lbName') ? $('#lbName').value : prof.name || '').trim(); const msg = $('#lbMsg');
      if (manual) { if (!$('#lbOk').checked) { msg.className = 'fbline bad'; msg.textContent = 'Hãy tick ô đồng ý trước khi gửi.'; return; } if (name.length < 2 || name.length > 20) { msg.className = 'fbline bad'; msg.textContent = 'Biệt danh phải dài từ 2 đến 20 ký tự.'; return; } }
      const p = P();
      try { await rpc('lb_submit', { p_id: prof.pid, p_name: name || prof.name, p_done: Object.keys(p.done).filter((k) => maxXp(k) > 0), p_xp: p.xp }); prof.name = name || prof.name; prof.submitted = true; saveProf(prof); if (manual) toast('Đã gửi điểm lên bảng xếp hạng'); err = ''; await load(); }
      catch (e) { if (manual) { msg.className = 'fbline bad'; msg.textContent = e.message; } else { err = e.message; } }
    }
    drawLb();
    if (enabled) { if (prof.submitted && prof.name) submit(false); else load(); }
  };
})();
