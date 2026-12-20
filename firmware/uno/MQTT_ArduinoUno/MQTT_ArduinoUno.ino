#include <Wire.h>
#include <DHT.h>
#include <util/atomic.h>

constexpr uint8_t PUMP_PIN = 5;
constexpr uint8_t LED_PINS[] = {11, 10, 9}; // Đỏ, xanh, vàng
constexpr uint8_t DHT_PIN = 12;
constexpr uint8_t SOIL_PIN = A0;
constexpr uint8_t UNO_ADDRESS = 7;

constexpr int SOIL_DRY_RAW = 950; // Hiệu chuẩn theo đầu dò và đất thực tế.
constexpr int SOIL_WET_RAW = 300;
constexpr uint8_t SOIL_UNAVAILABLE = 255;
constexpr int16_t TEMP_UNAVAILABLE = INT16_MIN;
constexpr uint32_t COMMAND_TIMEOUT_MS = 8000;
constexpr uint32_t MAX_PUMP_RUN_MS = 60000;

DHT dht(DHT_PIN, DHT11);
volatile bool commandReady = false;
volatile uint8_t requestedPwm = 0;
volatile uint8_t requestedLed = 0;
uint8_t telemetry[11] = {};
uint8_t pwm = 0;
uint8_t led = 0;
bool runLimited = false;
uint32_t pumpStartedAt = 0;
uint32_t lastCommandAt = 0;
uint32_t lastSampleAt = 0;
uint8_t sampleSequence = 0;
uint8_t soil = SOIL_UNAVAILABLE;
uint16_t soilRaw = 0;
int16_t temperature = TEMP_UNAVAILABLE;

uint8_t checksum(const uint8_t* data, size_t size) {
  uint8_t result = 0;
  for (size_t index = 0; index < size; ++index) result ^= data[index];
  return result;
}

// Wire gọi hai hàm này trong ngắt. Chỉ trao đổi khung byte cố định.
void receiveCommand(int size) {
  uint8_t frame[4];
  if (size != sizeof(frame)) {
    while (Wire.available()) Wire.read();
    return;
  }
  for (uint8_t &value : frame) value = Wire.read();
  if (frame[0] != 0xC1 || frame[2] > 3 || frame[3] != checksum(frame, 3)) return;
  requestedPwm = frame[1];
  requestedLed = frame[2];
  commandReady = true;
}

void sendTelemetry() {
  Wire.write(telemetry, sizeof(telemetry));
}

void updateTelemetry() {
  const uint16_t tempBits = uint16_t(temperature);
  uint8_t frame[] = {
    0xA1, soil, uint8_t(soilRaw), uint8_t(soilRaw >> 8),
    uint8_t(tempBits), uint8_t(tempBits >> 8), pwm, led,
    uint8_t(runLimited), sampleSequence, 0
  };
  frame[10] = checksum(frame, 10);
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    memcpy(telemetry, frame, sizeof(frame));
  }
}

void setOutputs(uint8_t nextPwm, uint8_t nextLed) {
  if (nextPwm != pwm) {
    analogWrite(PUMP_PIN, nextPwm);
    pwm = nextPwm;
  }
  if (nextLed != led) {
    for (uint8_t index = 0; index < sizeof(LED_PINS); ++index) {
      digitalWrite(LED_PINS[index], nextLed == index + 1 ? HIGH : LOW);
    }
    led = nextLed;
  }
}

void updateOutputs(uint32_t now) {
  uint8_t nextPwm = 0;
  uint8_t nextLed = 0;
  bool received;
  ATOMIC_BLOCK(ATOMIC_RESTORESTATE) {
    received = commandReady;
    if (received) {
      nextPwm = requestedPwm;
      nextLed = requestedLed;
      commandReady = false;
    }
  }

  if (pwm && now - pumpStartedAt >= MAX_PUMP_RUN_MS) {
    runLimited = true;
    setOutputs(0, led);
  }
  if (received) {
    lastCommandAt = now;
    if (nextPwm == 0) runLimited = false;
    if (runLimited || soil == SOIL_UNAVAILABLE) nextPwm = 0;
    if (nextPwm && !pwm) pumpStartedAt = now;
    setOutputs(nextPwm, soil == SOIL_UNAVAILABLE ? 0 : nextLed);
  }
  if (now - lastCommandAt >= COMMAND_TIMEOUT_MS || soil == SOIL_UNAVAILABLE) {
    setOutputs(0, 0);
  }
}

void setup() {
  digitalWrite(PUMP_PIN, LOW);
  pinMode(PUMP_PIN, OUTPUT);
  for (uint8_t pin : LED_PINS) pinMode(pin, OUTPUT);
  dht.begin();
  updateTelemetry();
  Wire.begin(UNO_ADDRESS);
  Wire.onReceive(receiveCommand);
  Wire.onRequest(sendTelemetry);
}

void loop() {
  const uint32_t now = millis();
  updateOutputs(now);
  if (now - lastSampleAt >= 2000) {
    lastSampleAt = now;
    soilRaw = analogRead(SOIL_PIN);
    soil = (soilRaw <= 3 || soilRaw >= 1020)
      ? SOIL_UNAVAILABLE
      : uint8_t(constrain(map(soilRaw, SOIL_DRY_RAW, SOIL_WET_RAW, 0, 100), 0, 100));
    const float reading = dht.readTemperature();
    temperature = isnan(reading) ? TEMP_UNAVAILABLE : int16_t(roundf(reading * 10));
    ++sampleSequence;
    updateOutputs(millis());
  }
  updateTelemetry();
}
