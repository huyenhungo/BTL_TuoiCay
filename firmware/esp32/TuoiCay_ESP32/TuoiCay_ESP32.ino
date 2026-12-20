// Tưới cây thông minh - Nhóm 3: firmware ESP32.
// ESP32 chỉ làm cầu nối: đọc Arduino Uno qua I2C, gửi số đo lên server và làm theo lệnh bơm của server.
// Toàn bộ logic Thủ công/Tự động, ngưỡng, cơ sở dữ liệu nằm trên server.
//
// Thư viện cần cài (Library Manager): PubSubClient (Nick O'Leary), WiFiManager (tzapu), ArduinoJson (phiên bản 7).
//
// Topic (tiền tố MQTT_TOPIC_PREFIX, ví dụ btl/tuoicay03):
//   sensor       ESP32 -> server  số đo mỗi 2 giây
//   pump/set     server -> ESP32  {"cmdId":"..","pwm":0-100,"led":0-3}
//   pump/state   ESP32 -> server  {"cmdId":"..","pwm":..,"ok":true|false,"reason":".."}
//   wifi/set     server -> ESP32  {"cmdId":"..","ssid":"..","pass":".."}
//   wifi/result  ESP32 -> server  {"cmdId":"..","ok":true|false,"reason":".."}
//   status       ESP32 -> server  online / offline (Last Will, giữ lại)
#include <ArduinoJson.h>
#include <PubSubClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <WiFiManager.h>
#include <Wire.h>
#include <esp_system.h>
#include <time.h>
#include "device_config.h"

constexpr uint8_t UNO_ADDRESS = 7;
constexpr uint32_t SAMPLE_INTERVAL_MS = 2000;     // chu kỳ gửi số đo
constexpr uint32_t UNO_STALE_MS = 6000;           // Uno không đổi số thứ tự quá 6 giây thì coi là mất
constexpr uint32_t MQTT_RETRY_MS = 5000;          // thử nối lại broker mỗi 5 giây
constexpr uint32_t WIFI_BOOT_WAIT_MS = 15000;     // chờ nối Wi-Fi lúc khởi động
constexpr uint32_t WIFI_LOST_AP_MS = 60000;       // mất Wi-Fi quá 60 giây thì mở Wi-Fi cấu hình
constexpr uint32_t PORTAL_TIMEOUT_S = 300;        // Wi-Fi cấu hình mở 5 phút rồi thử lại mạng cũ
constexpr uint32_t WIFI_TRY_MS = 20000;           // thời gian thử một mạng Wi-Fi khi đổi mạng
constexpr char PORTAL_SSID[] = "TuoiCay-ESP32";

constexpr char TOPIC_SENSOR[] = MQTT_TOPIC_PREFIX "/sensor";
constexpr char TOPIC_PUMP_SET[] = MQTT_TOPIC_PREFIX "/pump/set";
constexpr char TOPIC_PUMP_STATE[] = MQTT_TOPIC_PREFIX "/pump/state";
constexpr char TOPIC_WIFI_SET[] = MQTT_TOPIC_PREFIX "/wifi/set";
constexpr char TOPIC_WIFI_RESULT[] = MQTT_TOPIC_PREFIX "/wifi/result";
constexpr char TOPIC_STATUS[] = MQTT_TOPIC_PREFIX "/status";

WiFiClientSecure network;
PubSubClient mqtt(network);

uint32_t lastSampleAt = 0;
uint32_t lastReconnectAt = 0;
uint32_t lastUnoSampleAt = 0;
uint32_t wifiLostAt = 0;
int lastUnoSequence = -1;
bool unoReady = false;
bool wifiWasLost = false;
bool timeSyncStarted = false;

// Lệnh bơm hiện tại và việc chờ xác nhận từ Uno
char cmdId[25] = "";
uint8_t cmdPwm = 0;
bool ackPending = false;
uint32_t ackAt = 0;
uint32_t ackDeadline = 0;

// Yêu cầu đổi Wi-Fi từ web (xử lý trong loop, không xử lý trong hàm nhận MQTT)
struct {
  bool requested = false;
  char id[25] = "";
  char ssid[33] = "";
  char pass[64] = "";
} wifiReq;
struct {
  bool pending = false;
  char id[25] = "";
  bool ok = false;
  uint8_t sent = 0;
  uint32_t nextAt = 0;
} wifiResult;

uint8_t checksum(const uint8_t* data, size_t size) {
  uint8_t result = 0;
  for (size_t index = 0; index < size; ++index) result ^= data[index];
  return result;
}

uint8_t pctToRaw(uint8_t percent) { return (uint8_t)((percent * 255 + 50) / 100); }
uint8_t rawToPct(uint8_t raw) { return (uint8_t)((raw * 100 + 127) / 255); }

void writeUno(uint8_t rawPwm, uint8_t led) {
  uint8_t frame[] = {0xC1, rawPwm, led, 0};
  frame[3] = checksum(frame, 3);
  Wire.beginTransmission(UNO_ADDRESS);
  Wire.write(frame, sizeof(frame));
  if (Wire.endTransmission() != 0) unoReady = false;
}

// Đọc một khung từ Uno, chỉ kiểm tra đúng định dạng.
bool readUnoFrame(uint8_t (&frame)[11]) {
  if (Wire.requestFrom(UNO_ADDRESS, sizeof(frame)) != sizeof(frame)) return false;
  for (uint8_t &value : frame) value = Wire.read();
  return frame[0] == 0xA1 && frame[10] == checksum(frame, 10);
}

// Đọc khung để gửi số đo: ngoài đúng định dạng còn kiểm tra Uno còn đang lấy mẫu mới.
bool readUno(uint8_t (&frame)[11], uint32_t now) {
  if (!readUnoFrame(frame)) return false;
  if (frame[9] != lastUnoSequence) {
    lastUnoSequence = frame[9];
    lastUnoSampleAt = now;
  }
  return now - lastUnoSampleAt < UNO_STALE_MS;
}

void publishPumpState(bool ok, const char* reason, uint8_t pwm) {
  char payload[160];
  if (ok) {
    snprintf(payload, sizeof(payload), "{\"cmdId\":\"%s\",\"pwm\":%u,\"ok\":true}", cmdId, pwm);
  } else {
    snprintf(payload, sizeof(payload), "{\"cmdId\":\"%s\",\"pwm\":%u,\"ok\":false,\"reason\":\"%s\"}", cmdId, pwm, reason);
  }
  mqtt.publish(TOPIC_PUMP_STATE, payload);
}

void handlePumpSet(JsonDocument& doc) {
  const char* id = doc["cmdId"] | "";
  const int pwm = doc["pwm"] | -1;
  const int led = doc["led"] | -1;
  if (!id[0] || strlen(id) >= sizeof(cmdId) || pwm < 0 || pwm > 100 || led < 0 || led > 3) return;
  if (wifiReq.requested) return;  // đang chuẩn bị đổi Wi-Fi: bỏ qua lệnh bơm
  const bool isNew = strcmp(id, cmdId) != 0;
  // Lệnh cũ gửi lại định kỳ chỉ để Uno biết server còn sống; lệnh mới thì phải báo kết quả.
  writeUno(unoReady ? pctToRaw(pwm) : 0, unoReady ? led : 0);
  if (isNew) {
    strlcpy(cmdId, id, sizeof(cmdId));
    cmdPwm = pwm;
    ackPending = true;
    ackAt = millis() + 250;
    ackDeadline = millis() + 2500;
  }
}

void handleWifiSet(JsonDocument& doc) {
  const char* id = doc["cmdId"] | "";
  const char* ssid = doc["ssid"] | "";
  const char* pass = doc["pass"] | "";
  if (wifiReq.requested || !id[0] || strlen(id) >= sizeof(wifiReq.id)) return;
  const size_t ssidLength = strlen(ssid);
  const size_t passLength = strlen(pass);
  if (ssidLength < 1 || ssidLength > 32 || passLength > 63 || (passLength > 0 && passLength < 8)) return;
  strlcpy(wifiReq.id, id, sizeof(wifiReq.id));
  strlcpy(wifiReq.ssid, ssid, sizeof(wifiReq.ssid));
  strlcpy(wifiReq.pass, pass, sizeof(wifiReq.pass));
  wifiReq.requested = true;
}

void onMessage(char* topic, byte* payload, unsigned int length) {
  if (length == 0 || length > 400) return;
  JsonDocument doc;
  if (deserializeJson(doc, payload, length)) return;
  if (strcmp(topic, TOPIC_PUMP_SET) == 0) handlePumpSet(doc);
  else if (strcmp(topic, TOPIC_WIFI_SET) == 0) handleWifiSet(doc);
}

void connectBroker() {
  char clientId[28];
  snprintf(clientId, sizeof(clientId), "tuoicay-%012llx", (unsigned long long)ESP.getEfuseMac());
  if (!mqtt.connect(clientId, MQTT_USER, MQTT_PASSWORD, TOPIC_STATUS, 1, true, "offline")) {
    Serial.printf("MQTT loi, ma=%d (-4 het gio, -2 khong noi duoc, 4 sai tai khoan)\n", mqtt.state());
    return;
  }
  if (!mqtt.subscribe(TOPIC_PUMP_SET, 0) || !mqtt.subscribe(TOPIC_WIFI_SET, 1) ||
      !mqtt.publish(TOPIC_STATUS, "online", true)) {
    mqtt.disconnect();
    return;
  }
  Serial.println("Da ket noi MQTT");
}

void publishTelemetry(uint32_t now) {
  uint8_t frame[11];
  const bool linkOk = readUno(frame, now);
  unoReady = linkOk && frame[1] <= 100;
  if (!unoReady) writeUno(0, 0);

  // Giá trị lỗi luôn gửi là null để server không bao giờ nhận nhầm lỗi thành số liệu thật.
  char soil[5] = "null";
  char raw[6] = "null";
  char temperature[12] = "null";
  char pwm[5] = "null";
  char led[5] = "null";
  if (linkOk) {
    if (unoReady) snprintf(soil, sizeof(soil), "%u", frame[1]);
    snprintf(raw, sizeof(raw), "%u", (uint16_t(frame[3]) << 8) | frame[2]);
    const int16_t temp = (uint16_t(frame[5]) << 8) | frame[4];
    if (temp != INT16_MIN) snprintf(temperature, sizeof(temperature), "%.1f", temp / 10.0);
    snprintf(pwm, sizeof(pwm), "%u", rawToPct(frame[6]));
    snprintf(led, sizeof(led), "%u", frame[7]);
  }
  char payload[160];
  snprintf(payload, sizeof(payload),
           "{\"soil\":%s,\"raw\":%s,\"temp\":%s,\"pwm\":%s,\"led\":%s,\"uno\":%s,\"limited\":%s}",
           soil, raw, temperature, pwm, led, linkOk ? "true" : "false",
           linkOk && frame[8] ? "true" : "false");
  mqtt.publish(TOPIC_SENSOR, payload);
}

// Sau khi gửi lệnh, đọc lại Uno để biết bơm có thật sự chạy đúng công suất không rồi báo cho server.
void processAck(uint32_t now) {
  if (!ackPending || (int32_t)(now - ackAt) < 0) return;
  uint8_t frame[11];
  const bool expired = (int32_t)(now - ackDeadline) >= 0;
  if (readUnoFrame(frame)) {
    const int actual = rawToPct(frame[6]);
    if (abs(actual - (int)cmdPwm) <= 1) {
      publishPumpState(true, nullptr, cmdPwm);
      ackPending = false;
      return;
    }
    if (expired) {
      const char* reason = frame[8] ? "Uno giới hạn thời gian bơm"
                         : frame[1] > 100 ? "Cảm biến đất không đọc được"
                         : "Uno không thực hiện lệnh";
      publishPumpState(false, reason, actual);
      ackPending = false;
      return;
    }
  } else if (expired) {
    publishPumpState(false, "Uno không phản hồi", 0);
    ackPending = false;
    return;
  }
  ackAt = now + 150;
}

bool joinWifi(const char* ssid, const char* pass, uint32_t timeoutMs) {
  WiFi.disconnect();
  delay(100);
  WiFi.begin(ssid, pass[0] ? pass : nullptr);
  const uint32_t startedAt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startedAt < timeoutMs) delay(250);
  return WiFi.status() == WL_CONNECTED;
}

// Đổi Wi-Fi theo yêu cầu từ web: thử mạng mới, lỗi thì quay về mạng cũ, rồi báo kết quả.
void processWifiRequest() {
  if (!wifiReq.requested) return;
  wifiReq.requested = false;
  writeUno(0, 0);
  const String oldSsid = WiFi.SSID();
  const String oldPass = WiFi.psk();
  Serial.printf("Doi Wi-Fi sang: %s\n", wifiReq.ssid);
  if (mqtt.connected()) mqtt.disconnect();
  network.stop();
  const bool ok = joinWifi(wifiReq.ssid, wifiReq.pass, WIFI_TRY_MS);
  if (!ok && oldSsid.length() > 0) {
    Serial.println("Mang moi loi, quay ve mang cu");
    joinWifi(oldSsid.c_str(), oldPass.c_str(), WIFI_TRY_MS);
  }
  strlcpy(wifiResult.id, wifiReq.id, sizeof(wifiResult.id));
  wifiResult.ok = ok;
  wifiResult.sent = 0;
  wifiResult.nextAt = 0;
  wifiResult.pending = true;
  memset(wifiReq.pass, 0, sizeof(wifiReq.pass));  // không giữ mật khẩu Wi-Fi trong bộ nhớ
  lastReconnectAt = 0;
}

// Kết quả đổi Wi-Fi gửi 2 lần cho chắc (server bỏ qua bản trùng).
void sendWifiResult(uint32_t now) {
  if (!wifiResult.pending || !mqtt.connected() || (int32_t)(now - wifiResult.nextAt) < 0) return;
  char payload[200];
  if (wifiResult.ok) {
    snprintf(payload, sizeof(payload), "{\"cmdId\":\"%s\",\"ok\":true}", wifiResult.id);
  } else {
    snprintf(payload, sizeof(payload),
             "{\"cmdId\":\"%s\",\"ok\":false,\"reason\":\"Không vào được mạng mới, đã quay về mạng cũ\"}", wifiResult.id);
  }
  mqtt.publish(TOPIC_WIFI_RESULT, payload);
  wifiResult.nextAt = now + 1500;
  if (++wifiResult.sent >= 2) wifiResult.pending = false;
}

// Mở Wi-Fi tự phát "TuoiCay-ESP32" để cấu hình tại chỗ bằng điện thoại (chặn tối đa 5 phút).
void openSetupPortal() {
  writeUno(0, 0);
  if (mqtt.connected()) mqtt.disconnect();
  network.stop();
  Serial.println("Mo Wi-Fi cau hinh TuoiCay-ESP32 (5 phut)");
  WiFiManager portal;
  portal.setConfigPortalTimeout(PORTAL_TIMEOUT_S);
  portal.setConnectTimeout(20);
  portal.startConfigPortal(PORTAL_SSID, WIFI_SETUP_PASSWORD);
  WiFi.mode(WIFI_STA);
  if (WiFi.status() != WL_CONNECTED) WiFi.begin();  // hết 5 phút: thử lại mạng cũ
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22, 100000);
  Wire.setTimeOut(25);
  writeUno(0, 0);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin();  // dùng Wi-Fi đã lưu lần trước
  const uint32_t startedAt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startedAt < WIFI_BOOT_WAIT_MS) delay(250);
  if (WiFi.status() != WL_CONNECTED) openSetupPortal();
  Serial.print("ESP32 IP: ");
  Serial.println(WiFi.localIP());

#ifdef MQTT_USE_CA
  network.setCACert(MQTT_CA_CERT);
#else
  network.setInsecure();  // vẫn mã hoá nhưng không kiểm tra máy chủ. Hãy thêm CA vào device_config.h.
  Serial.println("CANH BAO: chua co chung chi CA, chi nen dung de thu");
#endif
  network.setHandshakeTimeout(5);
  network.setConnectionTimeout(3000);
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setBufferSize(512);
  mqtt.setSocketTimeout(3);
  mqtt.setKeepAlive(15);  // mất kết nối khoảng 22 giây thì broker báo offline
  mqtt.setCallback(onMessage);
}

void loop() {
  const uint32_t now = millis();

  // R9 + R8: mất Wi-Fi thì tắt bơm, tự nối lại; quá 60 giây thì mở Wi-Fi cấu hình.
  if (WiFi.status() != WL_CONNECTED) {
    writeUno(0, 0);
    if (!wifiWasLost) {
      wifiWasLost = true;
      wifiLostAt = now;
      network.stop();
      Serial.println("Mat Wi-Fi, dang tu noi lai");
    }
    if (now - wifiLostAt >= WIFI_LOST_AP_MS) {
      openSetupPortal();
      wifiLostAt = millis();
    }
    delay(100);
    return;
  }
  if (wifiWasLost) {
    wifiWasLost = false;
    network.stop();
    Serial.println("Da co lai Wi-Fi");
  }

  processWifiRequest();
  if (WiFi.status() != WL_CONNECTED) return;

  if (!mqtt.connected()) {
    if (now - lastReconnectAt < MQTT_RETRY_MS && lastReconnectAt != 0) return;
    lastReconnectAt = now;
    writeUno(0, 0);
    if (!timeSyncStarted) {
      configTime(0, 0, "pool.ntp.org", "time.google.com");  // TLS cần đồng hồ đúng
      timeSyncStarted = true;
    }
    if (time(nullptr) < 1700000000) return;
    connectBroker();
    if (!mqtt.connected()) return;
  }
  if (!mqtt.loop()) {
    writeUno(0, 0);
    return;
  }
  processAck(now);
  sendWifiResult(now);

  const uint32_t sampledAt = millis();
  if (sampledAt - lastSampleAt >= SAMPLE_INTERVAL_MS) {
    lastSampleAt = sampledAt;
    publishTelemetry(sampledAt);
  }
}
