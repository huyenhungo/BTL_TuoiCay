# BTL Tưới cây thông minh - Nhóm 3

Backend Node.js + Supabase (PostgreSQL) + EMQX Cloud (MQTT qua TLS) + ESP32 + Arduino Uno.
Toàn bộ logic (chế độ Manual/Auto, ngưỡng, lệnh bơm, thống kê) nằm trên server. ESP32 chỉ chuyển tiếp.

## Chạy lần đầu (Windows PowerShell, trong thư mục D:\BTL_TuoiCay)

1. Cài thư viện: `npm ci --omit=dev` (nếu ổ C đầy: `npm ci --omit=dev --cache D:\npm-cache`)
2. Tạo file cấu hình: `Copy-Item .env.example .env` rồi mở `.env` điền DATABASE_URL (Supabase), MQTT_URL và MQTT_PASSWORD (EMQX).
3. Tạo tài khoản quản trị: `npm run create-admin` (tự nhập tên và mật khẩu, mật khẩu không hiện khi gõ).
4. Chạy server: `npm start` rồi mở http://127.0.0.1:8080

## Topic MQTT (tiền tố btl/tuoicay03)

| Topic | Hướng | Nội dung |
|---|---|---|
| `btl/tuoicay03/sensor` | ESP32 → server | `{"soil":42,"raw":610,"temp":28.5,"pwm":0,"led":2,"uno":true,"limited":false}` |
| `btl/tuoicay03/pump/set` | server → ESP32 | `{"cmdId":"a1","pwm":80,"led":1}` |
| `btl/tuoicay03/pump/state` | ESP32 → server | `{"cmdId":"a1","pwm":80,"ok":true}` |
| `btl/tuoicay03/wifi/set` | server → ESP32 | `{"cmdId":"w1","ssid":"...","pass":"..."}` |
| `btl/tuoicay03/wifi/result` | ESP32 → server | `{"cmdId":"w1","ok":true}` |
| `btl/tuoicay03/status` | ESP32 / broker → server | `online` hoặc `offline` (Last Will, retained) |

## Kiểm thử tự động

`npm install` (có cả thư viện kiểm thử) rồi `npm test`. Bộ test dùng broker MQTT giả, PostgreSQL giả lập và ESP32 giả, không cần Internet.

## Bảo mật

- Không đưa `.env` và `firmware/esp32/device_config.h` lên GitHub (đã nằm trong `.gitignore`).
- Mật khẩu web lưu dạng băm scrypt. Mật khẩu Wi-Fi gửi cho ESP32 không được lưu hay ghi log.
- Deploy: đặt `HOST=0.0.0.0`, `COOKIE_SECURE=true`, `TRUST_PROXY=true`; kiểm tra sức khoẻ tại `/healthz`.
