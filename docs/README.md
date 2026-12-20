# Học hệ thống IoT tưới cây thông minh (nhóm 3, môn Internet of Things)

Trang tĩnh, không cần server. Các mục:

| Mục | Nội dung |
|---|---|
| Bản đồ học | Lộ trình, điểm và cấp độ |
| Các thành phần | 7 thành phần, nhiệm vụ, chi tiết đáng chú ý và việc thành phần đó không làm |
| Luồng hoạt động, Bản tin | Đường đi của số đo và lệnh bơm, khung 11 byte và 4 byte |
| Phòng thử nghiệm | Hệ thống ảo chạy theo đồng hồ ảo, 11 nhiệm vụ |
| Giải mã code, Tự gõ code | Đọc và tự viết 5 hàm thật, phần cứng ảo chạy theo từng dòng |
| Kiến thức nền | 45 khái niệm, mỗi khái niệm 6 lớp (câu hỏi dẫn, cơ chế, kiểm tra, giới hạn, mở rộng, tài liệu), 7 thí nghiệm tương tác, Sổ thắc mắc |
| Xưởng lắp ráp | Chặng 1 đến 3: kéo thả module và chọn giao tiếp; chặng 4: vận hành, mô phỏng sự cố, dự đoán rồi kiểm chứng; chặng 5: thiết kế hệ thống khác theo khung 6 tầng và câu hỏi mở |
| Xếp hạng | Xuất và nhập mã tiến trình, bảng xếp hạng (tùy chọn) |

Cảm biến độ ẩm đất trong dự án là loại điện trở hai thanh kim loại (mạch LM393, chân AO nối A0). Mục Kiến thức nền giải thích vì sao đất ướt cho số ADC nhỏ, và thí nghiệm "Từ độ ẩm đến số ADC" cho phép thay đổi từng đại lượng.

## Tệp

- `index.html`, `style.css`: giao diện.
- `app.js`: điều hướng, điểm, các tab chính.
- `content.js`, `data.js`: nội dung các tab, từ điển 45 thuật ngữ.
- `deep.js`, `knowledge.js`: nội dung và giao diện của Kiến thức nền.
- `workshop.js`: Xưởng lắp ráp.
- `sim.js`, `typing.js`: hệ thống ảo và bài tự gõ code.
- `progress.js`, `config.js`, `supabase/leaderboard.sql`: tiến trình và bảng xếp hạng.

Điểm kinh nghiệm được lưu trong trình duyệt của từng người (localStorage). Mã tiến trình dùng để chuyển sang thiết bị khác.

Bật GitHub Pages: Settings, Pages, Source Deploy from a branch, Branch `main`, thư mục `/docs`.

Chạy thử trên máy: mở `index.html` bằng trình duyệt.

Không đưa `.env` hoặc `device_config.h` lên GitHub.

## Bảng xếp hạng (tùy chọn)

1. Supabase, SQL Editor, dán và chạy file `docs/supabase/leaderboard.sql`. Mỗi lần file này thay đổi (ví dụ thêm loại bài mới) cần chạy lại.
2. Settings, API: lấy Project URL (dạng `https://<mã>.supabase.co`, không thêm `/rest/v1`) và khoá `anon` hoặc `publishable` (khoá công khai).
3. Dán hai giá trị đó vào `docs/config.js`, commit và push.

Không dán `service_role`, secret key hay mật khẩu database vào `config.js`.

## Kiểm tra câu chữ

Chạy `node tools/lint-wording.cjs` ở thư mục gốc để tìm từ không dùng và dấu ngoặc kép trong văn xuôi.
