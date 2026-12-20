# Hành trình của một giọt nước (trang học hệ thống tưới cây, nhóm 3)

Trang tĩnh, không cần server. Gồm: Bản đồ nhiệm vụ, Gặp nhân vật, Xem câu chuyện, Đọc thư, Phòng thử nghiệm (hệ thống ảo + nhiệm vụ), Giải mã code, Tự gõ code (5 hàm thật, phần cứng ảo chạy theo từng dòng), Hồ sơ và xếp hạng (xuất/nhập mã tiến trình, bảng xếp hạng), Từ điển.

Điểm kinh nghiệm được lưu trong trình duyệt của từng người (localStorage), không gửi đi đâu.

Bật GitHub Pages: Settings, Pages, Source "Deploy from a branch", Branch `main`, thư mục `/docs`.

Chạy thử trên máy: mở `index.html` bằng trình duyệt.

Không đưa `.env` hoặc `device_config.h` lên GitHub.

## Bảng xếp hạng (tuỳ chọn)

1. Supabase, SQL Editor, dán và chạy file `supabase/leaderboard.sql` (ở thư mục gốc repo).
2. Settings, API: lấy Project URL và khoá `anon` hoặc `publishable` (khoá công khai).
3. Dán hai giá trị đó vào `docs/config.js`, commit và push.

Không dán `service_role`, secret key hay mật khẩu database vào `config.js`.
