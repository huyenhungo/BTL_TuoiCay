// Kiểm tra câu chữ trong các file nội dung của trang học: từ cấm và dấu ngoặc kép trong văn xuôi.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'docs');
const FILES = ['content.js', 'deep.js', 'knowledge.js', 'workshop.js', 'data.js', 'sim.js', 'typing.js', 'progress.js', 'app.js', 'index.html'];
const BAD = ['số bậy', 'đo hỏng', 'bịa', 'cậu', 'đo đạc', 'bưu điện', 'bộ não', 'nhịp tim', 'lộn xộn', 'tuyệt vời', 'nhé', 'nha ', 'mất tích', 'hỏng', 'quá đỉnh', 'siêu '];
let n = 0;
for (const f of FILES) {
  const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  lines.forEach((ln, i) => {
    const low = ln.toLowerCase();
    for (const w of BAD) if (new RegExp('(?<![\\p{L}])' + w.trim() + '(?![\\p{L}])', 'u').test(low)) { console.log(`${f}:${i + 1} từ cấm "${w.trim()}": ${ln.trim().slice(0, 110)}`); n++; }
    if (/[“”‘’]/.test(ln)) { console.log(`${f}:${i + 1} dấu ngoặc kép cong: ${ln.trim().slice(0, 110)}`); n++; }
  });
}
console.log(n ? `Có ${n} vấn đề` : 'Không có vấn đề');
process.exit(n ? 1 : 0);
