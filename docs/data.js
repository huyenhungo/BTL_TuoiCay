/* Dữ liệu mô hình hoá hệ thống tưới cây nhóm 3: các khối, luồng hoạt động, đoạn code giải nghĩa. */
const LANES = [
  { id: 'uno', name: 'Arduino Uno', color: '#0d9488', icon: 'uno' },
  { id: 'esp', name: 'ESP32', color: '#2563eb', icon: 'chip' },
  { id: 'mqtt', name: 'EMQX (MQTT)', color: '#ea580c', icon: 'cloud' },
  { id: 'srv', name: 'Server Node.js', color: '#7c3aed', icon: 'server' },
  { id: 'db', name: 'Supabase (DB)', color: '#16a34a', icon: 'db' },
  { id: 'web', name: 'Trang web', color: '#db2777', icon: 'web' },
];

const NODES = {
  sensors: { name: 'Cảm biến, bơm', icon: 'drops', color: '#0284c7',
    role: 'Đo độ ẩm đất, nhiệt độ và chạy bơm.',
    detail: ['Cảm biến độ ẩm đất LM393 (chân A0), DHT11 đo nhiệt độ (D12).', 'Bơm 12 V điều khiển bằng MOSFET, chân PWM D5. Ba đèn: đỏ D11, xanh D10, vàng D9.'],
    where: 'Phần cứng ở vườn' },
  uno: { name: 'Arduino Uno', icon: 'uno', color: '#0d9488',
    role: 'Đọc cảm biến, chạy bơm, tự bảo vệ.',
    detail: ['Lấy mẫu mỗi 2 giây, bỏ giá trị lỗi (ADC ≤ 3 hoặc ≥ 1020 là mất tín hiệu).', 'Là thiết bị phụ I²C địa chỉ 7. Tự tắt bơm nếu 8 giây không có lệnh hoặc bơm chạy quá 60 giây.'],
    where: 'firmware/uno/MQTT_ArduinoUno' },
  esp: { name: 'ESP32', icon: 'chip', color: '#2563eb',
    role: 'Cầu nối giữa Uno và Internet.',
    detail: ['Không chứa logic tưới. Chỉ đọc Uno, gửi số đo lên server và làm theo lệnh của server.', 'Có Wi-Fi tự phát TuoiCay-ESP32 để cấu hình khi mất mạng, và tự nối lại Wi-Fi, MQTT.'],
    where: 'firmware/esp32/TuoiCay_ESP32, cấu hình trong device_config.h' },
  mqtt: { name: 'EMQX Cloud', icon: 'cloud', color: '#ea580c',
    role: 'Broker MQTT: bưu điện chuyển tin giữa ESP32 và server.',
    detail: ['Mã hoá TLS cổng 8883. Mỗi bên có một tài khoản riêng: esp32_tuoicay03 và server_tuoicay03.', 'Giữ trạng thái online/offline của thiết bị nhờ Last Will.'],
    where: 'Dịch vụ EMQX Cloud Serverless' },
  srv: { name: 'Server Node.js', icon: 'server', color: '#7c3aed',
    role: 'Bộ não: chế độ Thủ công/Tự động, ngưỡng, lệnh bơm, đăng nhập, thống kê.',
    detail: ['Nhận số đo, quyết định bơm, gửi lệnh có cmdId và chờ xác nhận trong 5 giây.', 'Phục vụ trang web, API có phân quyền admin/user và đẩy dữ liệu trực tiếp (SSE).'],
    where: 'server/ (app.js, device.js, irrigation.js, db.js, auth.js)' },
  db: { name: 'Supabase', icon: 'db', color: '#16a34a',
    role: 'Cơ sở dữ liệu PostgreSQL trên đám mây.',
    detail: ['Các bảng: users, sessions, devices, readings, pump_commands, wifi_requests.', 'Mỗi số đo lưu kèm mã thiết bị và thời gian. Mật khẩu chỉ lưu dạng băm scrypt.'],
    where: 'Dịch vụ Supabase, chuỗi nối Session pooler trong .env' },
  web: { name: 'Trang web', icon: 'web', color: '#db2777',
    role: 'Giao diện cho admin và user.',
    detail: ['Dashboard, Thống kê (24 giờ, 7 ngày), Lịch sử, Thiết lập, Quản trị.', 'admin được điều khiển và thay đổi, user chỉ xem.'],
    where: 'web/ (index.html, app.js, style.css)' },
};

/* Mỗi bước: f = khối gửi, t = khối nhận (trùng nhau là việc tự xử lý), alt = nhánh lỗi. */
const FLOWS = [
  { id: 'do', title: 'Đo và gửi số đo', req: 'R1 R2 R3 R5',
    summary: 'Cứ 2 giây, một số đo đi từ cảm biến lên trang web, không cần tải lại trang.',
    steps: [
      { f: 'uno', t: 'uno', text: 'Đọc cảm biến, bỏ giá trị lỗi', time: 'mỗi 2 s',
        detail: 'Uno đọc độ ẩm đất ở A0 và nhiệt độ DHT11. Nếu giá trị ADC ≤ 3 hoặc ≥ 1020 thì cảm biến coi như rút dây: độ ẩm được đánh dấu "không có", không bao giờ để số lỗi lọt thành số liệu thật (R1).' },
      { f: 'esp', t: 'uno', text: 'Xin khung 11 byte qua I²C', time: 'mỗi 2 s',
        detail: 'ESP32 gọi Wire.requestFrom(7, 11) để xin dữ liệu của Uno.', payload: 'Khung: A1 | soil | raw (2 byte) | temp (2 byte) | pwm | led | limited | seq | checksum' },
      { f: 'uno', t: 'esp', text: 'Trả khung nhị phân có checksum', detail: 'Uno trả đúng 11 byte. ESP32 kiểm tra byte đầu là 0xA1 và checksum (XOR) khớp, sai thì bỏ cả khung. Nếu số thứ tự không đổi trong 6 giây thì coi như Uno đã mất.' },
      { f: 'esp', t: 'esp', text: 'Ghép thành JSON, lỗi để null', detail: 'ESP32 đổi các byte thành chữ JSON. Giá trị lỗi gửi là null để server không nhận nhầm.', payload: '{"soil":42,"raw":610,"temp":28.5,"pwm":0,"led":2,"uno":true,"limited":false}' },
      { f: 'esp', t: 'mqtt', text: 'PUBLISH lên topic sensor (TLS 8883)', topic: 'btl/tuoicay03/sensor', time: 'QoS 0',
        detail: 'ESP32 đăng nhập EMQX bằng tài khoản esp32_tuoicay03, đường truyền mã hoá TLS.' },
      { f: 'mqtt', t: 'srv', text: 'Chuyển tiếp cho server', detail: 'Server đã đăng ký (subscribe) topic btl/+/sensor nên nhận được ngay.' },
      { f: 'srv', t: 'srv', text: 'Kiểm tra JSON, cập nhật trạng thái', detail: 'parseSensor kiểm tra từng trường (độ ẩm 0–100, ADC 0–1023…). Bản tin sai bị bỏ. Nếu 7 giây không có số đo mới, server coi thiết bị là offline.' },
      { f: 'srv', t: 'db', text: 'Lưu số đo kèm mã thiết bị và thời gian', time: '30 s hoặc khi PWM đổi', detail: 'INSERT vào bảng readings (device_id, soil, raw, temp, pwm, recorded_at). Lưu thưa hơn (30 giây) để tiết kiệm dung lượng, nhưng ghi ngay khi công suất bơm thay đổi.' },
      { f: 'srv', t: 'web', text: 'Đẩy lên trang bằng SSE', time: '≤ 2 s', topic: 'GET /api/events', detail: 'Server đẩy ngay trạng thái mới tới mọi trình duyệt đang mở. Trang tự cập nhật, không cần tải lại (R2).' },
    ] },
  { id: 'bom', title: 'Bơm thủ công có phản hồi', req: 'R4 R10',
    summary: 'Admin bấm chạy bơm. Lệnh có mã cmdId, và thiết bị phải báo lại trong 5 giây.',
    steps: [
      { f: 'web', t: 'srv', text: 'PUT /api/pump {"power":80}', detail: 'Trình duyệt gửi kèm cookie phiên đăng nhập.', topic: 'PUT /api/pump' },
      { f: 'srv', t: 'srv', text: 'Kiểm tra quyền và điều kiện', detail: 'Chưa đăng nhập: 401. Không phải admin: 403. Đang ở chế độ Tự động, chưa có số đo hợp lệ, hoặc bơm đang nghỉ 60 giây: 409.' },
      { f: 'srv', t: 'db', text: 'Ghi lệnh trạng thái pending', detail: 'INSERT vào pump_commands (cmd_id, pwm, source=manual, user_id, status=pending).' },
      { f: 'srv', t: 'mqtt', text: 'PUBLISH lệnh bơm có cmdId', topic: 'btl/tuoicay03/pump/set', payload: '{"cmdId":"c1a2","pwm":80,"led":1}', detail: 'Server bắt đầu đếm 5 giây. Lệnh được gửi lại mỗi 3 giây cùng cmdId để Uno biết server còn sống.' },
      { f: 'mqtt', t: 'esp', text: 'Chuyển lệnh cho ESP32', detail: 'ESP32 đã subscribe topic pump/set.' },
      { f: 'esp', t: 'uno', text: 'Ghi lệnh 4 byte qua I²C', payload: 'C1 | pwm (0–255) | led | checksum', detail: 'ESP32 đổi phần trăm (0–100) thành 0–255 rồi ghi cho Uno. Uno kiểm tra checksum rồi mới chạy bơm.' },
      { f: 'uno', t: 'esp', text: 'Đọc lại PWM thực của Uno', time: 'sau 250 ms', detail: 'ESP32 không tin mù quáng: nó đọc lại khung của Uno xem công suất bơm thật sự đã đúng chưa.' },
      { f: 'esp', t: 'mqtt', text: 'PUBLISH xác nhận', topic: 'btl/tuoicay03/pump/state', payload: '{"cmdId":"c1a2","pwm":80,"ok":true}', detail: 'Nếu Uno không làm theo, ok là false kèm lý do (cảm biến lỗi, Uno giới hạn bơm, Uno không phản hồi).' },
      { f: 'mqtt', t: 'srv', text: 'Chuyển xác nhận cho server', detail: 'Server khớp theo cmdId.' },
      { f: 'srv', t: 'db', text: 'Cập nhật lệnh thành confirmed', detail: 'UPDATE pump_commands: status = confirmed, kèm thời điểm hoàn tất.' },
      { f: 'srv', t: 'web', text: 'Hiện "Thiết bị đã xác nhận"', topic: 'SSE: status', detail: 'Trang web đổi dòng lệnh gần nhất sang đã xác nhận.' },
      { f: 'srv', t: 'srv', alt: true, text: 'Quá 5 giây: đánh dấu timeout', time: '5 s', detail: 'Hàm tick của server mỗi giây kiểm tra. Lệnh pending quá 5 giây chuyển thành timeout, web báo lỗi "Quá 5 giây không có phản hồi từ thiết bị" (R4).' },
    ] },
  { id: 'auto', title: 'Chế độ tự động', req: 'R4',
    summary: 'Server so độ ẩm với hai ngưỡng rồi tự ra lệnh bơm, ESP32 chỉ làm theo.',
    steps: [
      { f: 'srv', t: 'srv', text: 'So độ ẩm với ngưỡng thấp, ngưỡng cao', detail: 'Thấp hơn ngưỡng thấp: đèn đỏ và bật bơm theo công suất tự động. Giữa hai ngưỡng: đèn xanh, tắt bơm. Cao hơn ngưỡng cao: đèn vàng, tắt bơm.' },
      { f: 'srv', t: 'srv', text: 'Giới hạn an toàn', detail: 'Bơm chạy tối đa 45 giây rồi nghỉ 60 giây cho nước ngấm. Cũng dừng nếu số đo không hợp lệ.' },
      { f: 'srv', t: 'mqtt', text: 'PUBLISH lệnh khi đổi hoặc mỗi 3 giây', topic: 'btl/tuoicay03/pump/set', detail: 'Chỉ tạo cmdId mới khi công suất hoặc đèn thay đổi. Còn lại gửi lại cmdId cũ để làm nhịp tim.' },
      { f: 'mqtt', t: 'esp', text: 'Chuyển lệnh cho ESP32', detail: 'Giống bơm thủ công: ESP32 chỉ làm theo.' },
      { f: 'esp', t: 'uno', text: 'Ghi lệnh cho Uno qua I²C', detail: 'Frame 0xC1, công suất 0–255, đèn, checksum.' },
      { f: 'uno', t: 'uno', text: 'Uno tự bảo vệ', time: '8 s / 60 s', detail: 'Nếu 8 giây không có lệnh mới (server hoặc mạng chết), Uno tự tắt bơm. Bơm chạy liên tục quá 60 giây cũng bị Uno cắt.' },
      { f: 'esp', t: 'srv', text: 'Xác nhận pump/state (qua EMQX)', topic: 'btl/tuoicay03/pump/state', detail: 'Server đối chiếu cmdId và ghi kết quả vào pump_commands.' },
    ] },
  { id: 'wifi', title: 'Đổi Wi-Fi từ web', req: 'R7',
    summary: 'Admin đổi mạng cho thiết bị. Mạng mới lỗi thì thiết bị tự quay về mạng cũ.',
    steps: [
      { f: 'web', t: 'srv', text: 'POST /api/devices/tuoicay03/wifi', payload: '{"ssid":"WifiMoi","pass":"********"}', detail: 'Chỉ admin. Tên mạng 1–32 ký tự, mật khẩu 8–63 ký tự.' },
      { f: 'srv', t: 'srv', text: 'Kiểm tra: thiết bị phải đang online', detail: 'Mỗi lần chỉ một yêu cầu. Mật khẩu Wi-Fi không được ghi vào database và không in ra log.' },
      { f: 'srv', t: 'db', text: 'Ghi yêu cầu pending (chỉ tên mạng)', detail: 'INSERT vào wifi_requests (cmd_id, ssid, user_id, status). Bảng này không có cột mật khẩu.' },
      { f: 'srv', t: 'mqtt', text: 'PUBLISH wifi/set', topic: 'btl/tuoicay03/wifi/set', payload: '{"cmdId":"w1","ssid":"...","pass":"..."}', time: 'QoS 1' },
      { f: 'mqtt', t: 'esp', text: 'Chuyển cho ESP32', detail: 'ESP32 chỉ ghi nhận yêu cầu trong hàm nhận tin, việc đổi mạng làm ở vòng lặp chính để không bị treo.' },
      { f: 'esp', t: 'esp', text: 'Tắt bơm, nhớ mạng cũ, thử mạng mới', time: '≤ 20 s', detail: 'Bơm tắt cho an toàn. ESP32 nhớ mạng cũ rồi WiFi.begin vào mạng mới trong tối đa 20 giây.' },
      { f: 'esp', t: 'esp', alt: true, text: 'Lỗi: nối lại mạng cũ', time: '≤ 20 s', detail: 'Không vào được mạng mới thì nối lại mạng cũ, nên thiết bị không bao giờ bị "mất tích" vì gõ sai mật khẩu.' },
      { f: 'esp', t: 'srv', text: 'Gửi wifi/result (qua EMQX)', topic: 'btl/tuoicay03/wifi/result', payload: '{"cmdId":"w1","ok":true}', detail: 'Gửi hai lần cho chắc, server bỏ qua bản trùng. Xoá mật khẩu khỏi bộ nhớ ESP32 sau khi dùng.' },
      { f: 'srv', t: 'db', text: 'Cập nhật ok hoặc failed', detail: 'Khi thành công, tên mạng hiện tại của thiết bị được cập nhật trong bảng devices.' },
      { f: 'srv', t: 'web', text: 'Hiện kết quả trên trang', detail: '"Đổi thành công" hoặc "Thất bại, đã quay về mạng cũ".' },
      { f: 'srv', t: 'srv', alt: true, text: 'Quá 90 giây không có kết quả: timeout', time: '90 s', detail: 'Hàm tick đánh dấu yêu cầu là timeout để trang không chờ mãi.' },
    ] },
  { id: 'mat', title: 'Mất mạng và tự khôi phục', req: 'R3 R8 R9',
    summary: 'Mất Wi-Fi thì tắt bơm, tự nối lại, và mở Wi-Fi cấu hình tại chỗ nếu mất quá lâu.',
    steps: [
      { f: 'esp', t: 'esp', text: 'Mất Wi-Fi: tắt bơm, tự nối lại', detail: 'ESP32 gửi lệnh tắt cho Uno, và WiFi.setAutoReconnect(true) giúp tự nối lại khi mạng trở lại.' },
      { f: 'esp', t: 'esp', text: 'Quá 60 giây: mở Wi-Fi TuoiCay-ESP32', time: '60 s → 5 phút', detail: 'ESP32 phát một mạng Wi-Fi riêng có mật khẩu. Dùng điện thoại nối vào, mở trang cấu hình để chọn Wi-Fi mới (R8).' },
      { f: 'esp', t: 'esp', text: 'Hết 5 phút: thử lại mạng cũ', time: '5 phút', detail: 'Không có ai cấu hình thì ESP32 đóng Wi-Fi tự phát và thử lại mạng đã lưu.' },
      { f: 'esp', t: 'mqtt', text: 'Mất broker: thử nối lại mỗi 5 giây', time: '5 s', detail: 'Có Wi-Fi nhưng mất MQTT thì cũng tự thử lại. Vì dùng TLS nên ESP32 cần đồng hồ đúng (NTP) trước khi nối.' },
      { f: 'mqtt', t: 'srv', text: 'Last Will: báo offline', topic: 'btl/tuoicay03/status', payload: 'offline (retained)', time: '≈ 22 s', detail: 'Khi ESP32 chết đột ngột, broker tự gửi tin "offline" đã dặn trước sau khoảng 22 giây (keepalive 15 s × 1,5).' },
      { f: 'srv', t: 'web', text: 'Trang hiện ESP32 offline', detail: 'Giá trị đo cuối cùng vẫn được giữ lại, ghi rõ "thấy lần cuối".' },
      { f: 'esp', t: 'mqtt', text: 'Nối lại: PUBLISH online', topic: 'btl/tuoicay03/status', payload: 'online (retained)', detail: 'Server và trang web tự trở lại bình thường, không cần ai can thiệp (R9).' },
    ] },
  { id: 'dangnhap', title: 'Đăng nhập và phân quyền', req: 'R10',
    summary: 'Mật khẩu được băm, phiên đăng nhập bằng cookie, user chỉ được xem.',
    steps: [
      { f: 'web', t: 'srv', text: 'POST /api/login', payload: '{"username":"admin","password":"..."}', detail: 'Mật khẩu đi trong thân yêu cầu, không nằm trên địa chỉ.' },
      { f: 'srv', t: 'db', text: 'Tìm tài khoản theo tên', detail: 'SELECT trong bảng users. Chỉ lấy bản băm mật khẩu (scrypt).' },
      { f: 'db', t: 'srv', text: 'Trả bản băm và vai trò', detail: 'Không bao giờ lưu mật khẩu gốc.' },
      { f: 'srv', t: 'srv', text: 'So khớp scrypt, chặn dò mật khẩu', time: '5 lần / 5 phút', detail: 'Sai 5 lần liên tiếp thì bị khoá 5 phút. Sai tên hay sai mật khẩu đều báo giống nhau.' },
      { f: 'srv', t: 'db', text: 'Tạo phiên (lưu bản băm của mã phiên)', detail: 'INSERT vào sessions, hết hạn sau 12 giờ.' },
      { f: 'srv', t: 'web', text: 'Set-Cookie HttpOnly rồi vào Dashboard', detail: 'Cookie HttpOnly nên mã JavaScript trong trang không đọc được.' },
      { f: 'web', t: 'srv', text: 'Mọi yêu cầu sau kèm cookie', detail: 'GET (xem) thì admin và user đều được. PUT, POST, PATCH thay đổi chỉ admin, user nhận lỗi 403.' },
    ] },
  { id: 'thongke', title: 'Thống kê theo thời gian', req: 'R6',
    summary: 'Tính thấp nhất, cao nhất, trung bình theo giờ hoặc ngày rồi vẽ biểu đồ.',
    steps: [
      { f: 'web', t: 'srv', text: 'GET /api/stats?range=24h hoặc 7d', detail: 'Chọn 24 giờ qua (gom theo giờ) hoặc 7 ngày qua (gom theo ngày).' },
      { f: 'srv', t: 'db', text: 'Gom nhóm theo giờ hoặc ngày', detail: 'date_trunc theo múi giờ Việt Nam, rồi min, max, avg độ ẩm và nhiệt độ cho từng nhóm.' },
      { f: 'srv', t: 'db', text: 'Đếm số lần và thời gian bơm', detail: 'Dùng hàm cửa sổ lag/lead trên bảng pump_commands để biết mỗi lần bơm bắt đầu và kết thúc lúc nào.' },
      { f: 'db', t: 'srv', text: 'Trả các dòng kết quả', detail: 'Chỉ vài chục dòng, không phải toàn bộ số đo.' },
      { f: 'srv', t: 'web', text: 'Trả JSON, trang vẽ biểu đồ', detail: 'Trang dùng canvas vẽ vùng thấp–cao và đường trung bình, kèm bảng số liệu.' },
    ] },
];

/* Đoạn code thật (rút gọn). tips: giải nghĩa từ khoá khi rê chuột. notes: giải nghĩa theo dòng và liên kết tới bước của luồng. */
const SNIPPETS = [
  { id: 'uno-nhan', title: 'Uno nhận lệnh bơm', lang: 'Arduino C++', file: 'MQTT_ArduinoUno.ino',
    intro: 'ESP32 ghi 4 byte cho Uno. Uno phải chắc chắn lệnh nguyên vẹn rồi mới điều khiển bơm.',
    code: String.raw`uint8_t checksum(const uint8_t* data, size_t size) {
  uint8_t result = 0;
  for (size_t index = 0; index < size; ++index) result ^= data[index];
  return result;
}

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
}`,
    tips: {
      checksum: 'Hàm tính "mã kiểm tra": XOR tất cả byte lại với nhau. Bên gửi và bên nhận tính giống nhau, nếu khác thì dữ liệu bị nhiễu.',
      'uint8_t': 'Số nguyên không dấu 8 bit, giá trị 0 đến 255. Đúng bằng một byte.',
      'result': 'Biến chứa kết quả XOR, bắt đầu từ 0.',
      '^=': 'XOR rồi gán. Hai bit giống nhau cho 0, khác nhau cho 1. Đổi một bit bất kỳ là kết quả đổi.',
      receiveCommand: 'Hàm do thư viện Wire tự gọi mỗi khi ESP32 ghi dữ liệu vào Uno qua I²C.',
      frame: 'Mảng 4 byte của một lệnh: [0] đầu khung 0xC1, [1] công suất, [2] đèn, [3] checksum.',
      'Wire': 'Thư viện I²C của Arduino. Wire.read() đọc từng byte đã nhận.',
      '0xC1': 'Số hiệu đầu khung của lệnh (viết hệ 16). Dùng để nhận ra đây là lệnh bơm chứ không phải rác.',
      sizeof: 'Cho biết kích thước (số byte) của một biến hoặc mảng.',
      requestedPwm: 'Công suất bơm mà ESP32 yêu cầu (0 đến 255). Chưa chạy ngay, vòng lặp chính sẽ áp dụng.',
      commandReady: 'Cờ báo "có lệnh mới". Hàm này chạy trong ngắt nên chỉ ghi nhanh rồi để loop() xử lý.',
      return: 'Thoát khỏi hàm ngay, bỏ qua lệnh sai.',
    },
    notes: {
      1: { text: 'Mỗi byte đi qua dây đều có thể bị nhiễu. Checksum là cách rẻ nhất để biết dữ liệu còn nguyên.', step: 'bom:5' },
      7: { text: 'Chưa có chữ "JSON" nào ở đây: giữa ESP32 và Uno là dãy byte cố định 4 byte.', step: 'bom:5' },
      9: { text: 'Độ dài khác 4 byte nghĩa là lệnh hỏng, đọc bỏ hết cho sạch.', step: 'bom:5' },
      14: { text: 'Kiểm tra ba điều: đúng đầu khung, đèn hợp lệ (0–3), checksum khớp. Sai một điều là bỏ lệnh, bơm không chạy.', step: 'bom:5' },
      17: { text: 'Lệnh hợp lệ. Bơm sẽ đổi trạng thái ở vòng loop kế tiếp, rồi ESP32 đọc lại để xác nhận.', step: 'bom:6' },
    } },
  { id: 'esp-gui', title: 'ESP32 gửi số đo', lang: 'Arduino C++ (rút gọn)', file: 'TuoiCay_ESP32.ino',
    intro: 'ESP32 xin khung của Uno, kiểm tra rồi ghép thành JSON gửi lên server. Lỗi luôn được gửi là null.',
    code: String.raw`void publishTelemetry(uint32_t now) {
  uint8_t frame[11];
  const bool linkOk = readUno(frame, now);
  unoReady = linkOk && frame[1] <= 100;
  if (!unoReady) writeUno(0, 0);

  char soil[5] = "null";
  if (linkOk) {
    if (unoReady) snprintf(soil, sizeof(soil), "%u", frame[1]);
  }
  char payload[160];
  snprintf(payload, sizeof(payload),
           "{\"soil\":%s,\"uno\":%s}", soil, linkOk ? "true" : "false");
  mqtt.publish(TOPIC_SENSOR, payload);
}`,
    tips: {
      publishTelemetry: 'Hàm gửi một số đo. Được gọi mỗi 2 giây ở vòng loop().',
      frame: 'Mảng 11 byte nhận từ Uno: [0] 0xA1, [1] độ ẩm %, [2..3] ADC, [4..5] nhiệt độ, [6] PWM, [7] đèn, [8] giới hạn, [9] số thứ tự, [10] checksum.',
      readUno: 'Xin khung 11 byte từ Uno qua I²C rồi kiểm tra đầu khung, checksum và Uno còn đang lấy mẫu mới. Đúng thì trả true.',
      linkOk: 'true nghĩa là nói chuyện với Uno bình thường. false nghĩa là mất liên lạc.',
      unoReady: 'Uno sẵn sàng: nối được VÀ độ ẩm hợp lệ (≤ 100). Độ ẩm 255 là mã "cảm biến lỗi".',
      writeUno: 'Ghi lệnh cho Uno. writeUno(0, 0) nghĩa là tắt bơm, tắt đèn, dùng để an toàn khi có sự cố.',
      '"null"': 'Chuỗi chữ "null". JSON hiểu null là "không có giá trị", khác với số 0.',
      snprintf: 'Ghép các giá trị thành một chuỗi chữ, có giới hạn độ dài nên không tràn bộ nhớ.',
      payload: 'Nội dung bản tin sẽ gửi đi, ở dạng JSON.',
      '"%u"': 'Mẫu định dạng: in một số nguyên không dấu.',
      'mqtt.publish': 'Gửi bản tin lên broker EMQX theo một topic.',
      TOPIC_SENSOR: 'Tên topic: btl/tuoicay03/sensor. Server đã đăng ký nhận topic này.',
    },
    notes: {
      3: { text: 'Bước hỏi Uno. Nếu khung sai hoặc Uno đứng im quá 6 giây thì linkOk = false.', step: 'do:1' },
      4: { text: 'Chỉ khi độ ẩm hợp lệ mới coi là sẵn sàng. Nhờ vậy cảm biến rút dây không gây ra số "0%" giả.', step: 'do:0' },
      5: { text: 'Không sẵn sàng thì tắt bơm ngay, ưu tiên an toàn.', step: 'do:2' },
      7: { text: 'Mặc định độ ẩm là null. Chỉ đổi thành số thật khi đọc đúng.', step: 'do:3' },
      13: { text: 'Đây là bản tin JSON gửi đi, ví dụ {"soil":42,"uno":true}.', step: 'do:3' },
      14: { text: 'Gửi lên EMQX, qua TLS, bằng tài khoản esp32_tuoicay03.', step: 'do:4' },
    } },
  { id: 'esp-bom', title: 'ESP32 nhận lệnh bơm và xác nhận', lang: 'Arduino C++ (rút gọn)', file: 'TuoiCay_ESP32.ino',
    intro: 'ESP32 làm theo lệnh của server, rồi đọc lại Uno để chắc chắn bơm đã chạy đúng và báo kết quả.',
    code: String.raw`void handlePumpSet(JsonDocument& doc) {
  const char* id = doc["cmdId"] | "";
  const int pwm = doc["pwm"] | -1;
  const int led = doc["led"] | -1;
  if (!id[0] || pwm < 0 || pwm > 100 || led < 0 || led > 3) return;
  const bool isNew = strcmp(id, cmdId) != 0;
  writeUno(unoReady ? pctToRaw(pwm) : 0, unoReady ? led : 0);
  if (isNew) {
    strlcpy(cmdId, id, sizeof(cmdId));
    cmdPwm = pwm;
    ackPending = true;
    ackAt = millis() + 250;
  }
}

void processAck(uint32_t now) {
  if (!ackPending || (int32_t)(now - ackAt) < 0) return;
  uint8_t frame[11];
  if (readUnoFrame(frame) && abs(rawToPct(frame[6]) - (int)cmdPwm) <= 1) {
    publishPumpState(true, nullptr, cmdPwm);
    ackPending = false;
  }
}`,
    tips: {
      JsonDocument: 'Vùng nhớ chứa nội dung JSON đã được thư viện ArduinoJson đọc ra.',
      'doc': 'Bản tin JSON server gửi: {"cmdId":"..","pwm":80,"led":1}.',
      cmdId: 'Mã định danh của lệnh. Nhờ nó, server biết bản xác nhận này ứng với lệnh nào.',
      '|': 'Trong ArduinoJson, "a | b" nghĩa là lấy a, nếu thiếu thì dùng b. Ví dụ không có pwm thì dùng -1 (không hợp lệ).',
      strcmp: 'So sánh hai chuỗi chữ. Trả 0 nếu giống hệt nhau.',
      isNew: 'true nếu đây là lệnh mới. Lệnh cũ gửi lại chỉ để Uno biết server còn sống, không cần báo kết quả nữa.',
      writeUno: 'Ghi lệnh cho Uno qua I²C: công suất (0–255), đèn.',
      pctToRaw: 'Đổi phần trăm 0 đến 100 thành số 0 đến 255 mà Uno hiểu. 80% thành khoảng 204.',
      unoReady: 'Nếu Uno không sẵn sàng thì không bao giờ bật bơm: gửi 0.',
      strlcpy: 'Sao chép chuỗi, có giới hạn độ dài.',
      ackPending: 'Cờ "còn chờ báo kết quả cho server".',
      ackAt: 'Thời điểm sẽ đọc lại Uno: 250 ms sau, để Uno có thời gian bật bơm.',
      millis: 'Số mili giây kể từ lúc khởi động ESP32.',
      readUnoFrame: 'Xin khung 11 byte từ Uno và kiểm tra đầu khung, checksum.',
      rawToPct: 'Đổi ngược 0–255 của Uno thành phần trăm 0–100.',
      publishPumpState: 'Gửi bản tin pump/state lên EMQX: {"cmdId":..,"pwm":..,"ok":true}.',
      abs: 'Giá trị tuyệt đối: chênh lệch dù lớn hay nhỏ hơn đều tính là dương.',
    },
    notes: {
      5: { text: 'Lệnh nằm ngoài phạm vi (ví dụ pwm = 300) bị bỏ ngay. Không tin tuyệt đối vào dữ liệu từ mạng.', step: 'bom:4' },
      7: { text: 'Ra lệnh cho Uno ngay lập tức. Công suất đã đổi sang thang 0–255.', step: 'bom:5' },
      8: { text: 'Chỉ lệnh MỚI mới cần xác nhận. Server gửi lại cùng lệnh mỗi 3 giây làm nhịp tim.', step: 'bom:3' },
      12: { text: 'Hẹn 250 ms sau mới kiểm tra, vì Uno cần một chút thời gian áp dụng lệnh.', step: 'bom:6' },
      16: { text: 'Hàm này chạy liên tục trong loop(); chưa đến giờ hẹn thì thoát sớm.', step: 'bom:6' },
      19: { text: 'Đọc lại công suất thật của Uno. Khớp với lệnh (lệch tối đa 1%) mới coi là thành công.', step: 'bom:6' },
      20: { text: 'Báo ok = true cho server. Server sẽ đánh dấu lệnh confirmed và web hiện "đã xác nhận".', step: 'bom:7' },
    } },
  { id: 'esp-wifi', title: 'ESP32 đổi Wi-Fi và quay về mạng cũ', lang: 'Arduino C++ (rút gọn)', file: 'TuoiCay_ESP32.ino',
    intro: 'Đổi sang mạng mới. Không vào được thì nối lại mạng cũ, rồi báo kết quả cho server.',
    code: String.raw`void processWifiRequest() {
  if (!wifiReq.requested) return;
  wifiReq.requested = false;
  writeUno(0, 0);
  const String oldSsid = WiFi.SSID();
  const String oldPass = WiFi.psk();
  const bool ok = joinWifi(wifiReq.ssid, wifiReq.pass, WIFI_TRY_MS);
  if (!ok && oldSsid.length() > 0) {
    joinWifi(oldSsid.c_str(), oldPass.c_str(), WIFI_TRY_MS);
  }
  wifiResult.ok = ok;
  wifiResult.pending = true;
  memset(wifiReq.pass, 0, sizeof(wifiReq.pass));
}`,
    tips: {
      wifiReq: 'Yêu cầu đổi Wi-Fi đã nhận từ server (tên mạng, mật khẩu, mã lệnh).',
      requested: 'Cờ "có yêu cầu đổi Wi-Fi đang chờ xử lý".',
      writeUno: 'Tắt bơm trước khi đổi mạng cho an toàn.',
      'WiFi.SSID': 'Tên mạng Wi-Fi hiện đang kết nối. Lấy trước khi đổi để còn đường quay về.',
      'WiFi.psk': 'Mật khẩu của mạng hiện tại, lưu tạm trong bộ nhớ.',
      joinWifi: 'Thử nối vào một mạng Wi-Fi trong tối đa WIFI_TRY_MS. Trả true nếu nối được.',
      WIFI_TRY_MS: 'Thời gian chờ mỗi lần thử: 20 giây.',
      ok: 'true nếu vào được mạng mới.',
      oldSsid: 'Tên mạng cũ.',
      wifiResult: 'Kết quả sẽ gửi lên topic wifi/result khi MQTT nối lại.',
      pending: 'Cờ "còn kết quả chưa gửi đi".',
      memset: 'Ghi đè vùng nhớ bằng số 0. Ở đây là xoá mật khẩu Wi-Fi mới khỏi RAM sau khi dùng xong.',
    },
    notes: {
      2: { text: 'Đặt lại cờ ngay để không xử lý một yêu cầu hai lần.', step: 'wifi:5' },
      5: { text: 'Điểm mấu chốt của R7: luôn nhớ mạng cũ TRƯỚC khi thử mạng mới.', step: 'wifi:5' },
      7: { text: 'Thử mạng mới tối đa 20 giây. Có thể sai mật khẩu hoặc mạng không có Internet.', step: 'wifi:5' },
      8: { text: 'Mạng mới lỗi: quay về mạng cũ, thiết bị không bị mất kết nối vĩnh viễn.', step: 'wifi:6' },
      12: { text: 'Giữ kết quả, đợi MQTT nối lại rồi mới gửi wifi/result cho server.', step: 'wifi:7' },
      13: { text: 'Không giữ mật khẩu Wi-Fi trong bộ nhớ lâu hơn cần thiết.', step: 'wifi:7' },
    } },
  { id: 'srv-decide', title: 'Server quyết định tưới tự động', lang: 'JavaScript (Node.js)', file: 'server/irrigation.js',
    intro: 'Đây là bộ não: từ số đo và thiết lập, server tính ra công suất bơm và màu đèn.',
    code: String.raw`decide() {
  const now = this.now()
  const reading = this.lastReading
  if (!reading) return { pwm: 0, led: 0 }
  const { soilLow, soilHigh, mode, autoPower } = this.settings
  const led = !this.ready ? 0 : reading.soil < soilLow ? 1 : reading.soil > soilHigh ? 3 : 2

  if (!this.ready || reading.limited ||
      (this.runStartedAt !== null && now - this.runStartedAt >= MAX_RUN_MS)) this.stop(true)

  const power = mode === 'AUTO' ? (led === 1 ? autoPower : 0) : this.manualPower
  if (power === 0 && this.runStartedAt !== null) this.stop(mode === 'AUTO')
  if (this.ready && !reading.limited && now >= this.soakUntil && power > 0) {
    this.runStartedAt ??= now
    this.targetPwm = power
  }
  return { pwm: this.targetPwm, led }
}`,
    tips: {
      decide: 'Hàm quyết định: nhìn số đo và thiết lập, trả về công suất bơm và màu đèn mong muốn.',
      lastReading: 'Số đo gần nhất ESP32 gửi lên.',
      soilLow: 'Ngưỡng thấp. Độ ẩm dưới mức này là đất khô.',
      soilHigh: 'Ngưỡng cao. Độ ẩm trên mức này là quá ẩm.',
      mode: 'Chế độ: AUTO (server tự bơm) hoặc MANUAL (admin bấm tay).',
      autoPower: 'Công suất bơm (1–100%) dùng ở chế độ Tự động.',
      ready: 'Có số đo hợp lệ: thiết bị online, Uno nối được, độ ẩm đọc được.',
      led: 'Đèn cần sáng: 1 đỏ (khô), 2 xanh (đủ), 3 vàng (quá ẩm), 0 tắt.',
      limited: 'Uno báo đã giới hạn thời gian chạy bơm, nên không bật thêm.',
      runStartedAt: 'Thời điểm bơm bắt đầu chạy, dùng để tính đã chạy bao lâu.',
      MAX_RUN_MS: 'Thời gian chạy tối đa liên tục: 45 giây.',
      stop: 'Tắt bơm. stop(true) còn bắt đầu thời gian nghỉ 60 giây (SOAK) cho nước ngấm.',
      manualPower: 'Công suất admin chọn ở chế độ Thủ công.',
      soakUntil: 'Trước thời điểm này bơm phải nghỉ, không được chạy lại.',
      targetPwm: 'Công suất bơm mục tiêu mà server sẽ gửi xuống.',
      '??=': 'Chỉ gán nếu biến còn rỗng. Vậy runStartedAt giữ nguyên giờ bắt đầu ban đầu, không bị đặt lại.',
      '===': 'So sánh bằng, kiểm tra cả kiểu dữ liệu.',
    },
    notes: {
      6: { text: 'Một dòng chọn màu đèn: dưới ngưỡng thấp là đỏ, trên ngưỡng cao là vàng, còn lại xanh. Đây chính là đèn ngoài vườn.', step: 'auto:0' },
      8: { text: 'Bảo vệ: dừng bơm nếu mất số đo hợp lệ hoặc bơm chạy đã 45 giây. Dừng kèm nghỉ 60 giây.', step: 'auto:1' },
      11: { text: 'Chế độ Auto: chỉ bơm khi đèn đỏ. Chế độ Manual: dùng công suất admin đã chọn.', step: 'auto:0' },
      12: { text: 'Công suất về 0 thì tắt bơm. Ở Auto, tắt như vậy cũng kích hoạt thời gian nghỉ.', step: 'auto:1' },
      13: { text: 'Chỉ bật bơm khi đủ điều kiện an toàn: có số đo, Uno không giới hạn, và đã hết thời gian nghỉ.', step: 'auto:1' },
      15: { text: 'Kết quả được gửi xuống ESP32 bằng topic pump/set.', step: 'auto:2' },
    } },
  { id: 'srv-tick', title: 'Server báo lỗi sau 5 giây', lang: 'JavaScript (Node.js, rút gọn)', file: 'server/device.js',
    intro: 'Mỗi giây server kiểm tra xem còn việc nào chờ quá lâu mà thiết bị chưa trả lời.',
    code: String.raw`tick() {
  const now = this.now()
  if (this.cmd?.status === 'pending' && now - this.cmd.createdAt >= COMMAND_TIMEOUT_MS) {
    this.resolve(this.cmd, 'timeout', 'Quá 5 giây không có phản hồi từ thiết bị')
  }
  if (this.wifi?.status === 'pending' && now - this.wifi.createdAt >= WIFI_TIMEOUT_MS) {
    this.wifi.status = 'timeout'
    this.wifi.detail = 'Quá 90 giây không có kết quả từ thiết bị'
  }
}`,
    tips: {
      tick: 'Hàm được gọi mỗi 1 giây bằng setInterval trong app.js.',
      cmd: 'Lệnh bơm gần nhất đang theo dõi.',
      'status': 'Trạng thái của lệnh: pending (đang chờ), confirmed, failed, timeout.',
      'pending': 'Đã gửi đi nhưng chưa nhận được trả lời.',
      createdAt: 'Thời điểm lệnh được tạo.',
      COMMAND_TIMEOUT_MS: 'Hạn chờ lệnh bơm: 5000 ms = 5 giây (yêu cầu R4).',
      resolve: 'Kết thúc lệnh với một trạng thái và lý do, đồng thời ghi vào database và báo lên web.',
      WIFI_TIMEOUT_MS: 'Hạn chờ đổi Wi-Fi: 90 giây, vì thiết bị có thể phải thử hai mạng.',
      '?.': 'Truy cập an toàn: nếu cmd chưa có thì cả biểu thức là undefined, không bị lỗi.',
      wifi: 'Yêu cầu đổi Wi-Fi gần nhất đang theo dõi.',
    },
    notes: {
      3: { text: 'Hiệu thời gian hiện tại với lúc tạo lệnh. Từ 5000 ms trở lên là quá hạn. Đây là cách kiểm tra R4.', step: 'bom:11' },
      4: { text: 'Chuyển lệnh sang timeout. Web lập tức hiện lỗi màu đỏ cho admin.', step: 'bom:11' },
      6: { text: 'Cùng cách làm cho đổi Wi-Fi, nhưng chờ lâu hơn (90 giây).', step: 'wifi:10' },
    } },
  { id: 'esp-mat', title: 'ESP32 mất Wi-Fi quá 60 giây', lang: 'Arduino C++ (rút gọn)', file: 'TuoiCay_ESP32.ino',
    intro: 'Mất mạng thì tắt bơm, rồi sau 60 giây tự phát Wi-Fi để cấu hình tại chỗ.',
    code: String.raw`if (WiFi.status() != WL_CONNECTED) {
  writeUno(0, 0);
  if (!wifiWasLost) {
    wifiWasLost = true;
    wifiLostAt = now;
    network.stop();
  }
  if (now - wifiLostAt >= WIFI_LOST_AP_MS) {
    openSetupPortal();
    wifiLostAt = millis();
  }
  delay(100);
  return;
}`,
    tips: {
      'WiFi.status': 'Hỏi trạng thái Wi-Fi hiện tại.',
      WL_CONNECTED: 'Giá trị nghĩa là đang nối Wi-Fi bình thường.',
      writeUno: 'Tắt bơm ngay khi mất mạng: không có server thì không được tự chạy.',
      wifiWasLost: 'Cờ "đã ghi nhận mất mạng", để chỉ ghi giờ mất một lần.',
      wifiLostAt: 'Thời điểm bắt đầu mất mạng.',
      'network.stop': 'Đóng kết nối TLS cũ, để lần sau nối lại sạch sẽ.',
      WIFI_LOST_AP_MS: 'Ngưỡng 60 giây (60000 ms).',
      openSetupPortal: 'Phát Wi-Fi TuoiCay-ESP32 và mở trang cấu hình (WiFiManager) trong tối đa 5 phút.',
      delay: 'Tạm nghỉ 100 ms.',
      return: 'Thoát loop() sớm: khi chưa có Wi-Fi thì không làm các việc MQTT phía dưới.',
    },
    notes: {
      2: { text: 'An toàn trước hết: không có kết nối thì bơm phải tắt.', step: 'mat:0' },
      3: { text: 'Chỉ ghi lại giờ mất mạng đúng một lần, không ghi đè mỗi vòng lặp.', step: 'mat:0' },
      8: { text: 'Đủ 60 giây mà vẫn chưa có mạng: mở Wi-Fi riêng. Đây là yêu cầu R8.', step: 'mat:1' },
      10: { text: 'Hết thời gian cấu hình (5 phút) thì hàm trả về, đặt lại bộ đếm để thử mạng cũ rồi lặp lại.', step: 'mat:2' },
    } },
];
