#pragma once
// Sao chép file này thành "device_config.h" (cùng thư mục) rồi điền thông tin thật.
// KHÔNG đưa device_config.h lên GitHub.

// --- EMQX Cloud (MQTT qua TLS) ---
#define MQTT_HOST "w91604a6.ala.asia-southeast1.emqxsl.com"
#define MQTT_PORT 8883
#define MQTT_TOPIC_PREFIX "btl/tuoicay03"
#define MQTT_USER "esp32_tuoicay03"
#define MQTT_PASSWORD "dien-mat-khau-esp32-vao-day"

// --- Wi-Fi tự phát để cấu hình khi mất mạng (tên mạng: TuoiCay-ESP32) ---
// Đặt mật khẩu tối thiểu 8 ký tự, dùng khi nối điện thoại vào Wi-Fi này.
#define WIFI_SETUP_PASSWORD "dien-mat-khau-cau-hinh"

// --- Chứng chỉ CA của EMQX (khuyến nghị, để ESP32 kiểm tra đúng máy chủ) ---
// Tải file CA trong trang tổng quan cụm EMQX, mở bằng Notepad, dán toàn bộ nội dung
// vào giữa hai dấu ngoặc của R"EOF( ... )EOF" rồi bỏ dấu // ở hai dòng dưới.
// const char MQTT_CA_CERT[] = R"EOF(
// -----BEGIN CERTIFICATE-----
// ...
// -----END CERTIFICATE-----
// )EOF";
// #define MQTT_USE_CA
