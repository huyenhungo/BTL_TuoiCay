/* Xưởng lắp ráp: kéo thả module, chọn giao tiếp cho từng đường nối, vận hành mô hình và khái quát hóa sang hệ thống khác. */
const WORKSHOP_META = { total: 36 };

const WS_MODS = {
  soil: { name: 'Cảm biến độ ẩm đất 2 thanh (LM393)', icon: 'drops', does: 'cho điện áp tương tự phụ thuộc điện trở giữa hai thanh kim loại', need: 'Đo độ ẩm đất. Đầu ra là điện áp tương tự tỉ lệ với điện trở giữa hai thanh.', stage: 1 },
  dht: { name: 'DHT11', icon: 'cloud', does: 'đo nhiệt độ và độ ẩm không khí, trả dữ liệu số qua một dây', need: 'Đo nhiệt độ không khí. Giao tiếp số bằng một dây dữ liệu.', stage: 1 },
  pump: { name: 'Bơm 12 V và MOSFET', icon: 'pump', does: 'cấp nước, công suất điều chỉnh được nhờ MOSFET', need: 'Cấp nước cho cây. Cần dòng lớn nên không nối trực tiếp vào chân vi điều khiển.', stage: 1 },
  uno: { name: 'Arduino Uno', icon: 'uno', does: 'đọc ADC, xuất PWM, tự cắt bơm khi mất lệnh, không có mạng', need: 'Đọc ADC, xuất PWM, tự cắt bơm khi mất lệnh. Chạy ổn định theo thời gian, không cần mạng.', stage: 1 },
  esp: { name: 'ESP32', icon: 'chip', does: 'có Wi-Fi, chạy TLS và MQTT, đổi khung byte thành JSON', need: 'Có Wi-Fi, chạy TLS và MQTT, chuyển đổi giữa khung byte và JSON.', stage: 1 },
  wifi: { name: 'Router Wi-Fi 2,4 GHz', icon: 'flow', does: 'đưa thiết bị không dây ra Internet', need: 'Môi trường truyền không dây đưa ESP32 ra Internet.', stage: 2 },
  emqx: { name: 'EMQX Cloud (broker MQTT)', icon: 'mail', does: 'trung chuyển bản tin giữa thiết bị và server theo topic', need: 'Trung chuyển bản tin giữa thiết bị và server theo topic, có địa chỉ công khai.', stage: 2 },
  server: { name: 'Server Node.js', icon: 'server', does: 'chạy logic quyết định tưới, xác thực, thống kê', need: 'Chạy logic quyết định tưới, xác thực người dùng, thống kê.', stage: 3 },
  db: { name: 'Supabase (PostgreSQL)', icon: 'db', does: 'lưu dữ liệu lâu dài và truy vấn bằng SQL', need: 'Lưu số đo, lệnh, tài khoản và phiên đăng nhập lâu dài.', stage: 3 },
  web: { name: 'Giao diện web', icon: 'web', does: 'hiển thị số đo và nhận thao tác của người dùng', need: 'Hiển thị số đo và nhận thao tác điều khiển của người dùng.', stage: 3 },
};
const WS_DECOYS = [
  { id: 'relay', name: 'Relay 5 V', icon: 'pump', stage: 1, reject: 'Relay chỉ đóng hoặc ngắt, không điều chỉnh được công suất bằng PWM. Đóng ngắt liên tục sẽ làm mòn tiếp điểm, nên hệ thống dùng MOSFET.' },
  { id: 'lcd', name: 'Màn hình LCD tại chỗ', icon: 'web', stage: 1, reject: 'Hệ thống đã hiển thị bằng giao diện web nên không cần màn hình tại chỗ. Thêm màn hình tốn thêm chân, code và điện năng mà không đáp ứng yêu cầu nào.' },
  { id: 'ble', name: 'Module Bluetooth HC-05', icon: 'flow', stage: 2, reject: 'Bluetooth chỉ phủ vài chục mét và cần thiết bị ghép đôi ở gần. Hệ thống cần truy cập từ Internet nên không phù hợp.' },
  { id: 'mosq', name: 'Mosquitto chạy trên laptop', icon: 'mail', stage: 2, reject: 'Dùng được về kỹ thuật, nhưng laptop đổi địa chỉ khi đổi mạng và ngừng hoạt động khi tắt máy. Nhóm chọn broker đám mây có địa chỉ công khai ổn định.' },
];
// Vị trí lưới: cột, hàng
const WS_POS = { soil: [0, 0], dht: [0, 1], pump: [0, 2], uno: [1, 1], esp: [2, 1], wifi: [3, 1], emqx: [4, 1], server: [4, 2], db: [3, 2], web: [4, 3] };
const WS_PROTOS = {
  analog: { name: 'Tín hiệu tương tự, đọc bằng ADC', use: 'truyền một điện áp liên tục vào chân đo' },
  onewire: { name: 'Số, một dây dữ liệu', use: 'truyền dữ liệu dạng số chỉ bằng một dây' },
  pwm: { name: 'PWM', use: 'điều chỉnh công suất bằng tín hiệu đóng cắt nhanh' },
  i2c: { name: 'I²C (SDA, SCL)', use: 'trao đổi byte giữa các chip gần nhau bằng hai dây' },
  uart: { name: 'UART (TX, RX)', use: 'nối hai thiết bị bằng hai dây chéo' },
  spi: { name: 'SPI (4 dây)', use: 'truyền nhanh giữa chip và ngoại vi gần nhau' },
  wifi: { name: 'Wi-Fi 802.11 2,4 GHz', use: 'truy cập mạng không dây' },
  ble: { name: 'Bluetooth', use: 'ghép nối không dây ở khoảng cách ngắn' },
  mqtts: { name: 'MQTT qua TLS (cổng 8883)', use: 'truyền bản tin theo topic, có mã hóa và xác thực máy chủ' },
  mqtt: { name: 'MQTT không mã hóa (cổng 1883)', use: 'truyền bản tin theo topic nhưng ở dạng chữ rõ' },
  httpsse: { name: 'HTTP và SSE', use: 'trình duyệt gửi yêu cầu và nhận dữ liệu server đẩy xuống' },
  sql: { name: 'SQL (PostgreSQL)', use: 'ghi và truy vấn dữ liệu có cấu trúc' },
};
const WS_LINKS = {
  L1: { a: 'soil', b: 'uno', ok: 'analog', stage: 1, need: 'Truyền một điện áp liên tục từ cảm biến vào chân đo của Uno.', good: 'Cảm biến cho điện áp thay đổi liên tục theo độ ẩm. Uno đọc bằng ADC ở chân A0 và đổi thành số từ 0 đến 1023.', tag: 'Analog A0',
    special: { onewire: 'Giao tiếp một dây dành cho cảm biến có vi mạch số bên trong như DHT11. Cảm biến đất chỉ có mạch chia áp nên không gửi dữ liệu số.', i2c: 'I²C cần cảm biến có vi mạch giao tiếp và địa chỉ riêng. Module điện trở chỉ cho ra điện áp.' } },
  L2: { a: 'dht', b: 'uno', ok: 'onewire', stage: 1, need: 'Truyền nhiệt độ dạng số từ DHT11 chỉ bằng một dây dữ liệu.', good: 'DHT11 có vi mạch bên trong, trả chuỗi 40 bit trên một dây dữ liệu nối vào chân D12.', tag: '1 dây, D12',
    special: { analog: 'DHT11 đã đổi sang số bên trong cảm biến nên không có đầu ra điện áp tương tự để ADC đọc.' } },
  L3: { a: 'uno', b: 'pump', ok: 'pwm', stage: 1, need: 'Điều chỉnh công suất bơm bằng tín hiệu 0 V hoặc 5 V đóng cắt nhanh.', good: 'Chân D5 xuất PWM đi vào cực gate của MOSFET. Tỉ lệ thời gian bật quyết định công suất trung bình của bơm.', tag: 'PWM D5',
    special: { analog: 'Chân Uno không xuất được điện áp tương tự liên tục. Công suất trung bình được tạo bằng PWM.', i2c: 'Bơm không phải thiết bị I²C. Nó chỉ cần một tín hiệu đóng cắt đi vào MOSFET.' } },
  L4: { a: 'uno', b: 'esp', ok: 'i2c', stage: 1, need: 'Trao đổi khung byte cố định giữa hai chip trên cùng bo, khoảng cách ngắn.', good: 'ESP32 là thiết bị chủ, Uno là thiết bị phụ địa chỉ 7. Hai dây SDA và SCL đủ cho khung 11 byte và lệnh 4 byte.', tag: 'I²C, địa chỉ 7',
    special: { uart: 'UART cũng nối được hai chip, nhưng cổng UART của Uno dùng chung với USB để nạp code và xem Serial Monitor. Chọn I²C với Uno là thiết bị phụ tránh xung đột này.', spi: 'SPI cần 4 dây và nhanh hơn mức cần thiết cho khung 11 byte mỗi 2 giây.', wifi: 'Hai chip nằm cạnh nhau, dùng Wi-Fi thì phức tạp và tốn điện mà không có lợi ích gì.' } },
  L5: { a: 'esp', b: 'wifi', ok: 'wifi', stage: 2, need: 'Đưa ESP32 ra mạng mà không cần dây.', good: 'ESP32 có Wi-Fi 2,4 GHz tích hợp, kết nối vào router bằng SSID và mật khẩu.', tag: 'Wi-Fi 2,4 GHz',
    special: { ble: 'Bluetooth không đưa thiết bị ra Internet nếu không có điện thoại hoặc cổng chuyển tiếp ở gần.' } },
  L6: { a: 'wifi', b: 'emqx', ok: 'mqtts', stage: 2, need: 'Truyền bản tin theo topic từ router ra broker trên Internet, có mã hóa.', good: 'ESP32 giữ kết nối MQTT qua TLS ở cổng 8883 tới EMQX, đi qua router. Dữ liệu được mã hóa trên đường đi.', tag: 'MQTT, TLS 8883',
    special: { mqtt: 'MQTT cổng 1883 gửi dữ liệu và thông tin đăng nhập ở dạng chữ rõ trên Internet. Cần TLS để không bị đọc hoặc sửa trên đường đi.', httpsse: 'HTTP hỏi đáp một chiều. MQTT giữ kết nối mở nên server đẩy lệnh xuống thiết bị ngay được.' } },
  L7: { a: 'emqx', b: 'server', ok: 'mqtts', stage: 3, need: 'Server nhận số đo và gửi lệnh thông qua broker, có mã hóa.', good: 'Server là một client MQTT: subscribe topic sensor để nhận số đo và publish vào pump/set để gửi lệnh, cũng qua TLS.', tag: 'MQTT, TLS 8883',
    special: { mqtt: 'Kết nối ra Internet cần mã hóa. Dùng 1883 để lộ dữ liệu và tài khoản.', httpsse: 'Broker nói giao thức MQTT, không phải HTTP.' } },
  L8: { a: 'server', b: 'db', ok: 'sql', stage: 3, need: 'Lưu và truy vấn dữ liệu có cấu trúc.', good: 'Server kết nối PostgreSQL của Supabase (qua Session pooler) và dùng SQL có tham số để ghi số đo, tra phiên, tính thống kê.', tag: 'SQL',
    special: { mqtt: 'MQTT chuyển bản tin chứ không lưu và truy vấn theo điều kiện. Dữ liệu lịch sử cần cơ sở dữ liệu.', httpsse: 'Cơ sở dữ liệu nhận truy vấn SQL, không phải yêu cầu HTTP của trình duyệt.' } },
  L9: { a: 'server', b: 'web', ok: 'httpsse', stage: 3, need: 'Đẩy số mới xuống trình duyệt và nhận thao tác điều khiển của người dùng.', good: 'Trình duyệt gửi yêu cầu HTTP cho thao tác (đăng nhập, điều khiển bơm) và giữ một kết nối SSE để nhận số đo mới.', tag: 'HTTP và SSE',
    special: { mqtt: 'Trình duyệt phổ thông không nói MQTT thuần. Giao diện dùng HTTP và SSE do server cung cấp.', sql: 'Trình duyệt không được kết nối thẳng vào cơ sở dữ liệu, vì như vậy lộ thông tin truy cập. Mọi truy vấn đi qua server.' } },
};
const WS_STAGES = [
  { id: 1, title: 'Chặng 1: Phần cứng', goal: 'Lắp phần cứng đo và điều khiển: đưa đúng module vào từng vị trí theo chức năng cần có, sau đó chọn cách giao tiếp cho 4 đường nối.' },
  { id: 2, title: 'Chặng 2: Kết nối mạng', goal: 'Đưa thiết bị ra Internet: chọn module cho hai vị trí mới và chọn giao tiếp cho 2 đường nối còn lại ở phía mạng.' },
  { id: 3, title: 'Chặng 3: Phần mềm', goal: 'Hoàn thiện phía máy chủ: server xử lý, cơ sở dữ liệu lưu trữ và giao diện web cho người dùng.' },
  { id: 4, title: 'Chặng 4: Vận hành', goal: 'Chạy mô hình bạn vừa lắp. Thay đổi độ ẩm đất, chế độ điều khiển, và ngắt từng module để xem hệ thống còn làm được gì.' },
  { id: 5, title: 'Chặng 5: Khái quát hóa', goal: 'Dùng cùng khung 6 tầng để thiết kế một hệ thống khác. Bài này không có đáp án duy nhất, được đánh giá theo mức hợp lý của lựa chọn.' },
];
const WS_TIERS = ['Cảm biến', 'Xử lý tại thiết bị', 'Truyền', 'Điều phối', 'Lưu trữ', 'Hiển thị và điều khiển'];
// v: 2 phù hợp, 1 chấp nhận được có đánh đổi, 0 không phù hợp
const o = (t, v, why) => ({ t, v, why });
const WS_SCEN = [
  { id: 'den', title: 'Đèn hành lang tự bật', brief: 'Đèn hành lang tự bật khi trời tối và có người đi qua. Chủ nhà bật tắt hoặc đặt chế độ từ điện thoại. Mất mạng thì đèn vẫn phải hoạt động theo cảm biến.',
    tiers: [
      [o('Quang trở và cảm biến chuyển động PIR', 2, 'Đo đúng hai đại lượng cần cho quyết định: độ sáng và có người.'), o('Cảm biến nhiệt độ DHT11', 0, 'Nhiệt độ không cho biết trời tối hay có người đi qua.'), o('Camera nhận dạng người', 1, 'Làm được nhưng quá nặng, tốn điện và vi phạm riêng tư so với nhu cầu.')],
      [o('ESP32 đọc cảm biến và tự quyết định bật đèn theo ngưỡng', 2, 'Quyết định cơ bản nằm tại chỗ nên mất mạng đèn vẫn chạy. Mạng chỉ dùng để cấu hình và theo dõi.'), o('Chỉ gửi số đo lên server, server quyết định và gửi lệnh', 1, 'Dễ thay đổi logic nhưng mất mạng là đèn không hoạt động, kém phù hợp với yêu cầu.'), o('Không xử lý, đèn bật liên tục', 0, 'Không đáp ứng yêu cầu tự động.')],
      [o('Wi-Fi và MQTT qua TLS', 2, 'Thiết bị cố định trong nhà có sẵn Wi-Fi. MQTT nhẹ và đẩy lệnh xuống ngay.'), o('Zigbee qua một cổng kết nối', 1, 'Tiết kiệm điện và bền nhưng cần thêm cổng kết nối, tốn chi phí cho một đèn.'), o('I²C kéo dây tới điện thoại', 0, 'I²C chỉ dùng khoảng cách ngắn trên bo.')],
      [o('Server nhận số đo, giữ chế độ và lịch, gửi cấu hình xuống thiết bị', 2, 'Cấu hình tập trung dễ sửa, thiết bị vẫn tự chạy khi mất mạng.'), o('Không có tầng điều phối, người dùng sửa trực tiếp trong code thiết bị', 1, 'Chạy được nhưng mỗi lần đổi thông số phải nạp lại firmware.'), o('Mọi đèn phải chờ lệnh từ điện thoại', 0, 'Phụ thuộc điện thoại và mạng, không còn tự động.')],
      [o('Lưu nhật ký bật tắt vào cơ sở dữ liệu', 2, 'Có lịch sử để theo dõi và chỉnh ngưỡng. Dữ liệu ít nên một bảng là đủ.'), o('Không lưu gì', 1, 'Chấp nhận được nếu chỉ cần điều khiển, nhưng mất khả năng phân tích về sau.'), o('Lưu ảnh mọi lần phát hiện', 0, 'Tốn dung lượng và không có nhu cầu.')],
      [o('Giao diện web hoặc ứng dụng có nút bật tắt và chọn chế độ, kèm đăng nhập', 2, 'Đáp ứng yêu cầu điều khiển từ xa và có kiểm soát người dùng.'), o('Nút vật lý trên tường', 1, 'Bền và đơn giản nhưng không điều khiển từ xa được.'), o('Giao diện không cần đăng nhập, ai biết địa chỉ cũng bật tắt được', 0, 'Rủi ro bảo mật cho thiết bị trong nhà.')],
    ], safe: [o('Đèn tiếp tục chạy theo cảm biến tại chỗ', 2, 'Đúng hướng thiết kế an toàn: chức năng cốt lõi không phụ thuộc mạng.'), o('Đèn giữ nguyên trạng thái cuối cùng', 1, 'Có thể kẹt ở trạng thái bật hoặc tắt, gây bất tiện.'), o('Đèn không hoạt động cho tới khi có mạng', 0, 'Lỗi mạng làm mất chức năng cơ bản.')] },
  { id: 'kho', title: 'Theo dõi kho lạnh', brief: 'Theo dõi nhiệt độ của một kho lạnh và gửi cảnh báo cho quản lý khi nhiệt độ vượt ngưỡng quá 10 phút. Cần lưu lịch sử để chứng minh chất lượng bảo quản.',
    tiers: [
      [o('Cảm biến nhiệt độ có độ chính xác tốt, chịu được nhiệt độ thấp', 2, 'Đại lượng cần đo là nhiệt độ ở dải thấp. Độ chính xác phải đủ để làm bằng chứng.'), o('DHT11', 1, 'Sai số khoảng 2 độ C và dải đo không bao phủ nhiệt độ kho đông sâu, chỉ phù hợp kho mát.'), o('Cảm biến ánh sáng', 0, 'Không đo đại lượng cần thiết.')],
      [o('Vi điều khiển có bộ nhớ đệm, giữ số đo khi mất mạng rồi gửi bù', 2, 'Không mất dữ liệu lịch sử khi mạng gián đoạn.'), o('Vi điều khiển chỉ gửi số đo trực tiếp, mất mạng là mất dữ liệu', 1, 'Đơn giản nhưng có khoảng trống trong lịch sử.'), o('Không có vi điều khiển, cảm biến nối thẳng vào mạng', 0, 'Cảm biến thông thường không tự nói chuyện với mạng.')],
      [o('Wi-Fi và MQTT qua TLS', 2, 'Phù hợp nếu kho có Wi-Fi. Có thể giữ kết nối và có Last Will để biết thiết bị mất liên lạc.'), o('Mạng di động (4G)', 1, 'Chạy được khi kho không có Wi-Fi, nhưng tốn chi phí thuê bao và điện năng.'), o('Bluetooth tới điện thoại của quản lý', 0, 'Phạm vi ngắn, không có kết nối thường trực.')],
      [o('Server so sánh ngưỡng, đếm thời gian vượt ngưỡng 10 phút rồi gửi cảnh báo', 2, 'Tập trung logic cảnh báo và thời gian chờ, dễ sửa và có thể gửi qua nhiều kênh.'), o('Vi điều khiển tự gửi cảnh báo trực tiếp', 1, 'Giảm phụ thuộc server nhưng khó sửa ngưỡng và quản lý nhiều kho.'), o('Cảnh báo mỗi khi vượt ngưỡng dù chỉ một giây', 0, 'Gây báo động giả liên tục do nhiễu, quản lý sẽ bỏ qua cảnh báo.')],
      [o('Cơ sở dữ liệu chuỗi thời gian hoặc bảng có chỉ mục theo thời gian', 2, 'Truy vấn khoảng thời gian nhanh, giữ được lịch sử dài hạn.'), o('Ghi vào file văn bản trên server', 1, 'Chạy được với ít dữ liệu nhưng khó truy vấn và dễ mất.'), o('Chỉ giữ giá trị mới nhất', 0, 'Không có lịch sử để chứng minh chất lượng.')],
      [o('Bảng điều khiển có biểu đồ, báo cáo xuất file và đăng nhập theo vai trò', 2, 'Quản lý xem được xu hướng, kiểm toán viên được xuất báo cáo, quyền được tách bạch.'), o('Chỉ gửi tin nhắn cảnh báo', 1, 'Đủ cho cảnh báo nhưng không xem được lịch sử.'), o('Bảng điều khiển công khai không đăng nhập', 0, 'Dữ liệu vận hành bị lộ.')],
    ], safe: [o('Thiết bị giữ số đo trong bộ nhớ và gửi bù khi có mạng, đồng thời báo mất liên lạc', 2, 'Không mất dữ liệu và quản lý biết thiết bị không còn liên lạc.'), o('Thiết bị bỏ số đo khi mất mạng', 1, 'Mất khoảng dữ liệu, nhưng hệ thống vẫn chạy.'), o('Thiết bị tắt hoàn toàn', 0, 'Nguy hiểm vì không có giám sát đúng lúc cần nhất.')] },
  { id: 'cua', title: 'Cảnh báo cửa kho mở trái phép', brief: 'Cảm biến cửa chạy bằng pin, cần hoạt động ít nhất một năm. Khi cửa mở ngoài giờ làm việc phải báo cho bảo vệ trong vài giây.',
    tiers: [
      [o('Công tắc từ (reed switch) gắn khung cửa', 2, 'Gần như không tiêu thụ điện khi cửa đóng và đủ cho nhu cầu phát hiện cửa mở.'), o('Camera luôn bật', 1, 'Thêm thông tin hình ảnh nhưng tiêu thụ điện rất lớn, không chạy pin được một năm.'), o('Cảm biến khí', 0, 'Không liên quan đến việc cửa đóng hay mở.')],
      [o('Vi điều khiển ngủ sâu và chỉ thức dậy khi công tắc từ ngắt', 2, 'Ngủ sâu tiêu thụ cỡ micro ampe, là điều kiện để pin sống được lâu.'), o('Vi điều khiển chạy liên tục và hỏi công tắc mỗi 100 ms', 1, 'Chạy được nhưng hết pin trong vài ngày hoặc vài tuần.'), o('Máy tính nhúng chạy hệ điều hành đầy đủ', 0, 'Tiêu thụ điện quá lớn cho thiết bị chạy pin.')],
      [o('Mạng công suất thấp như LoRa hoặc Zigbee, hoặc Wi-Fi chỉ bật khi có sự kiện', 2, 'Chỉ truyền vài byte khi cần và tắt khối vô tuyến phần còn lại của thời gian.'), o('Wi-Fi giữ kết nối liên tục', 1, 'Độ trễ thấp nhưng tiêu thụ điện cao, khó đạt một năm bằng pin.'), o('Truyền video liên tục', 0, 'Tốn băng thông và điện năng không cần thiết.')],
      [o('Server nhận sự kiện, so sánh với giờ làm việc rồi gửi thông báo tới bảo vệ', 2, 'Quy tắc giờ làm việc đổi được mà không đụng tới thiết bị.'), o('Thiết bị tự kêu còi mà không thông báo ai', 1, 'Đơn giản và nhanh, nhưng không báo được cho người ở xa.'), o('Báo cả khi cửa mở trong giờ làm việc', 0, 'Báo động giả gây mất tin cậy.')],
      [o('Ghi sự kiện mở đóng cửa kèm thời gian vào cơ sở dữ liệu', 2, 'Có bằng chứng để điều tra khi có sự cố.'), o('Chỉ lưu lần mở cuối cùng', 1, 'Mất khả năng xem lại các lần trước.'), o('Không lưu', 0, 'Không có truy vết.')],
      [o('Thông báo đẩy tới điện thoại bảo vệ và trang web xem lịch sử', 2, 'Cảnh báo đến đúng người trong vài giây, lịch sử xem ở nơi khác.'), o('Chỉ gửi email', 1, 'Có thể chậm và dễ bị bỏ qua khi cần phản ứng trong vài giây.'), o('Chỉ ghi vào nhật ký, không thông báo', 0, 'Không đáp ứng yêu cầu báo trong vài giây.')],
    ], safe: [o('Thiết bị gửi tín hiệu định kỳ để biết còn sống và báo nếu mất tín hiệu', 2, 'Phân biệt được cửa đóng yên lặng với thiết bị đã hết pin hoặc mất liên lạc.'), o('Không gửi gì khi cửa đóng', 1, 'Tiết kiệm pin nhưng không biết thiết bị còn hoạt động hay không.'), o('Gửi mỗi giây để chắc chắn', 0, 'Tốn pin và không cần thiết.')] },
];
const WS_OPEN_REF = [
  'Topic và định danh: mỗi vườn cần mã thiết bị riêng trong topic hoặc trong nội dung bản tin, server đăng ký bằng ký tự đại diện.',
  'Quyền truy cập: mỗi thiết bị chỉ được publish vào topic của mình (danh sách quyền ở broker), và mỗi người dùng chỉ xem vườn của mình.',
  'Cấu hình theo vườn: ngưỡng, chế độ và công suất tự động cần lưu theo từng vườn thay vì dùng một bộ chung.',
  'Cơ sở dữ liệu: mọi bảng cần cột mã thiết bị, có chỉ mục theo thiết bị và thời gian, và cần chính sách giữ dữ liệu vì khối lượng tăng 20 lần.',
  'Trạng thái trong bộ nhớ server: mỗi vườn có đối tượng điều khiển riêng (lệnh đang chờ, thời gian nghỉ), cần quản lý vòng đời khi có thiết bị mới hoặc bị gỡ.',
  'Giới hạn dịch vụ miễn phí: số kết nối broker, số kết nối cơ sở dữ liệu và lưu lượng đều tăng, cần kiểm tra hạn mức hoặc nâng gói.',
  'Giao diện: cần danh sách vườn, chọn vườn, và SSE chỉ đẩy dữ liệu của vườn mà người dùng được xem.',
  'Vận hành: cách đưa thiết bị mới vào hệ thống (cấp tài khoản MQTT, mã thiết bị) và cách cập nhật firmware cho 20 thiết bị.',
];

function initWorkshop(root, core) {
  const { $, $$, esc, rich, award, mcq, isDone, shuffle } = core;
  const BKEY = 'btl-tuoicay-nhom3-board';
  let B = { placed: [], links: [], stage: 1 };
  try { const s = JSON.parse(localStorage.getItem(BKEY) || '{}'); if (Array.isArray(s.placed) && Array.isArray(s.links)) B = { placed: s.placed.filter((m) => WS_MODS[m]), links: s.links.filter((l) => WS_LINKS[l]), stage: +s.stage >= 1 && +s.stage <= 5 ? +s.stage : 1 }; } catch (e) { /* bỏ qua */ }
  const saveB = () => { try { localStorage.setItem(BKEY, JSON.stringify(B)); } catch (e) { /* bỏ qua */ } };
  const failed = new Set();
  let selected = null, linkSel = null, tries = {}, moist = 40, mode = 'MANUAL', power = 80;
  const W = 1100, H = 540, SW = 150, SH = 100, GX = 10, GAP = 230, GY = 20, RGAP = 130;
  const slotXY = (id) => ({ x: GX + WS_POS[id][0] * GAP, y: GY + WS_POS[id][1] * RGAP });
  const ctrOf = (id) => { const p = slotXY(id); return { x: p.x + SW / 2, y: p.y + SH / 2 }; };
  const pctX = (x) => (x / W * 100).toFixed(3) + '%', pctY = (y) => (y / H * 100).toFixed(3) + '%';
  const stageDone = (n) => Object.keys(WS_MODS).filter((m) => WS_MODS[m].stage === n).every((m) => B.placed.includes(m)) && Object.keys(WS_LINKS).filter((l) => WS_LINKS[l].stage === n).every((l) => B.links.includes(l));

  root.innerHTML = `<div class="card"><h2>Xưởng lắp ráp</h2><p class="lead">Đây là bài tổng hợp. Bạn tự lắp lại hệ thống từ các module: kéo module từ khay vào đúng vị trí theo chức năng cần có (hoặc bấm chọn module rồi bấm vào vị trí), sau đó chọn giao tiếp cho từng đường nối. Mỗi lựa chọn sai đều có giải thích kỹ thuật để bạn hiểu vì sao. Cuối cùng bạn vận hành mô hình và áp dụng cùng cách tư duy cho một hệ thống khác.</p>
    <div class="chips" id="wsTabs" role="tablist"></div></div><div id="wsBoard"></div><div id="wsStage"></div>`;
  const tabs = () => { $('#wsTabs', root).innerHTML = WS_STAGES.map((s) => `<button type="button" class="chip${B.stage === s.id ? ' on' : ''}" data-s="${s.id}">${esc(s.title)}<small>${s.id <= 3 ? (isDone('build:s' + s.id) ? '✓' : '') : s.id === 4 ? (core.count('build:cap:') + '/6') : (core.count('gen:') + '/4')}</small></button>`).join(''); $$('#wsTabs .chip', root).forEach((b) => b.addEventListener('click', () => { B.stage = +b.dataset.s; saveB(); linkSel = null; selected = null; renderAll(); })); };

  /* ---------- bảng lắp ---------- */
  function drawBoard() {
    const host = $('#wsBoard', root);
    if (B.stage === 5) { host.innerHTML = ''; return; }
    const cur = B.stage; let svg = '', slots = '', links = '';
    Object.entries(WS_LINKS).forEach(([id, l]) => {
      const a = ctrOf(l.a), b = ctrOf(l.b), vis = B.placed.includes(l.a) && B.placed.includes(l.b) && l.stage <= cur; if (!vis) return;
      const done = B.links.includes(id); svg += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${done ? 'wire done' : 'wire todo'}"/>`;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const live = cur === 4 ? (failed.has(l.a) || failed.has(l.b) ? ' off' : '') : '';
      links += `<button type="button" class="lnk${done ? ' done' : ' ready'}${linkSel === id ? ' sel' : ''}${live}" data-l="${id}" style="left:${pctX(mx)};top:${pctY(my)}" ${cur === 4 ? 'disabled' : ''} aria-label="Đường nối giữa ${esc(WS_MODS[l.a].name)} và ${esc(WS_MODS[l.b].name)}">${done ? esc(l.tag) : 'Chọn giao tiếp'}</button>`;
    });
    Object.keys(WS_MODS).forEach((id) => {
      const m = WS_MODS[id], p = slotXY(id), filled = B.placed.includes(id), locked = m.stage > cur, off = failed.has(id);
      slots += `<div class="slot${filled ? ' filled' : ''}${locked ? ' locked' : ''}${off ? ' failed' : ''}" data-slot="${id}" style="left:${pctX(p.x)};top:${pctY(p.y)};width:${pctX(SW)};height:${pctY(SH)}" ${filled || locked ? '' : 'role="button" tabindex="0"'} aria-label="${filled ? esc(m.name) : locked ? 'Vị trí của chặng sau' : 'Vị trí trống: ' + esc(m.need)}">
        ${filled ? `<svg class="ico" aria-hidden="true"><use href="#i-${m.icon}"/></svg><b>${esc(m.name)}</b><small>${esc(m.does)}</small>${off ? `<em>${id === 'soil' ? 'Đã rút đầu dò' : 'Đã ngắt'}</em>` : ''}` : locked ? `<small class="lk">Mở ở chặng ${m.stage}</small>` : `<small class="req"><b>Chức năng cần có</b>${esc(m.need)}</small>`}</div>`;
    });
    const cap = (x, w, t) => `<text x="${x + w / 2}" y="${GY - 6}" text-anchor="middle" class="zt">${t}</text>`;
    svg = cap(GX, SW, 'Ngoài vườn') + cap(GX + GAP, SW * 2 + 30, 'Thiết bị điều khiển') + cap(GX + 3 * GAP, SW * 2 + 30, 'Mạng và máy chủ') + svg;
    const mods = Object.keys(WS_MODS).filter((m) => WS_MODS[m].stage === cur && !B.placed.includes(m)).map((id) => ({ id, name: WS_MODS[id].name, icon: WS_MODS[id].icon }));
    const decoys = WS_DECOYS.filter((d) => d.stage === cur && cur < 4);
    const tray = [...mods, ...decoys].map((x, i) => ({ ...x, k: (x.id.length * 7 + i * 13) % 11 })).sort((a, b) => a.k - b.k || a.id.localeCompare(b.id));
    const lnk = linkSel && WS_LINKS[linkSel] && WS_LINKS[linkSel].stage <= cur ? WS_LINKS[linkSel] : null;
    const trayHtml = cur === 4 ? '' : `<h4 class="wsh">Khay module</h4>${tray.length ? `<div class="tray" id="tray">${tray.map((t) => `<button type="button" class="mchip${selected === t.id ? ' sel' : ''}" data-m="${t.id}"><svg class="ico" aria-hidden="true"><use href="#i-${t.icon}"/></svg>${esc(t.name)}</button>`).join('')}</div><p class="hint">Kéo module vào vị trí trống, hoặc bấm chọn module rồi bấm vị trí. Có module không thuộc hệ thống này, hãy dựa vào chức năng cần có ở từng vị trí để quyết định.</p>` : '<p class="hint">Đã đặt hết module của chặng này.</p>'}`;
    host.innerHTML = `<div class="card wsboard">${trayHtml}<div class="boardwrap"><div class="board" id="board"><svg class="bsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${slots}${links}</div></div>
      <div id="wsFb" class="wsfb" aria-live="polite"></div>${cur === 4 ? '' : lnk ? linkPanel(linkSel, lnk) : '<p class="hint">Khi hai module ở hai đầu của một đường nối đã được đặt, nút Chọn giao tiếp xuất hiện trên đường nối. Bấm vào nút đó để chọn cách chúng liên lạc.</p>'}</div>`;
    $$('.mchip', host).forEach(attachDrag);
    $$('.popt', host).forEach((b) => b.addEventListener('click', () => pickProto(b.dataset.p)));
    $$('.slot[role=button]', host).forEach((s) => { s.addEventListener('click', () => { if (selected) tryPlace(selected, s.dataset.slot); else fb('Chọn một module ở khay trước, rồi bấm vào vị trí, hoặc kéo module thả vào vị trí.', ''); }); s.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && selected) { e.preventDefault(); tryPlace(selected, s.dataset.slot); } }); });
    $$('.lnk.ready, .lnk.done', host).forEach((b) => { if (cur !== 4) b.addEventListener('click', () => { linkSel = b.dataset.l; drawBoard(); drawStagePanel(); }); });
  }
  const fb = (msg, cls) => { const e = $('#wsFb', root); if (e) { e.className = 'wsfb ' + (cls || ''); e.innerHTML = msg; } };

  function tryPlace(modId, slotId) {
    const isReal = WS_MODS[modId];
    if (isReal && modId === slotId) {
      if (B.placed.includes(modId)) return;
      B.placed.push(modId); saveB(); selected = null; const t = tries['m:' + modId] || 0;
      award('build:m:' + modId, t === 0 ? 3 : 1, 'Lắp đúng: ' + WS_MODS[modId].name);
      redraw(); fb(`<b>Đúng.</b> ${esc(WS_MODS[modId].name)} ${esc(WS_MODS[modId].does)}.`, 'good'); checkStage(); return;
    }
    tries['m:' + modId] = (tries['m:' + modId] || 0) + 1;
    const slot = WS_MODS[slotId];
    if (isReal) fb(`<b>Chưa đúng.</b> ${esc(WS_MODS[modId].name)} ${esc(WS_MODS[modId].does)}. Vị trí này cần: ${esc(slot.need)}`, 'bad');
    else { const d = WS_DECOYS.find((x) => x.id === modId); fb(`<b>Module này không dùng trong hệ thống.</b> ${esc(d.reject)}`, 'bad'); }
    const el = $(`.slot[data-slot="${slotId}"]`, root); if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 500); }
  }
  function checkStage() {
    const n = B.stage; if (n > 3) return;
    if (stageDone(n) && award('build:s' + n, 20, WS_STAGES[n - 1].title)) fb(`<b>Hoàn thành ${esc(WS_STAGES[n - 1].title.toLowerCase())}.</b> Chuyển sang chặng tiếp theo để lắp tiếp.`, 'good');
    drawStagePanel(); tabs();
  }
  function redraw() { drawBoard(); drawStagePanel(); tabs(); }

  /* ---------- kéo thả bằng pointer ---------- */
  function attachDrag(chip) {
    chip.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const id = chip.dataset.m; const sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
      chip.setPointerCapture && chip.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) { moved = true; ghost = chip.cloneNode(true); ghost.classList.add('ghost-drag'); document.body.appendChild(ghost); chip.classList.add('dragging'); }
        if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; const t = document.elementFromPoint(ev.clientX, ev.clientY); $$('.slot.hot', root).forEach((s) => s.classList.remove('hot')); const s = t && t.closest && t.closest('.slot[role=button]'); if (s) s.classList.add('hot'); }
      };
      const up = (ev) => {
        chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.removeEventListener('pointercancel', up);
        $$('.slot.hot', root).forEach((s) => s.classList.remove('hot'));
        if (ghost) { ghost.remove(); chip.classList.remove('dragging'); const t = document.elementFromPoint(ev.clientX, ev.clientY); const s = t && t.closest && t.closest('.slot'); if (s && !s.classList.contains('locked') && !s.classList.contains('filled')) tryPlace(id, s.dataset.slot); else fb('Thả module vào một vị trí trống trên bảng.', ''); }
        else { selected = selected === id ? null : id; drawBoard(); if (selected) fb('Đã chọn ' + esc(nameOf(id)) + '. Bấm vào vị trí trống phù hợp để đặt.', ''); }
      };
      chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
    });
    chip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selected = selected === chip.dataset.m ? null : chip.dataset.m; drawBoard(); if (selected) fb('Đã chọn ' + esc(nameOf(selected)) + '. Bấm vào vị trí trống phù hợp.', ''); } });
  }
  const nameOf = (id) => (WS_MODS[id] ? WS_MODS[id].name : (WS_DECOYS.find((d) => d.id === id) || {}).name);

  /* ---------- panel theo chặng ---------- */
  function drawStagePanel() {
    const host = $('#wsStage', root), n = B.stage, st = WS_STAGES[n - 1];
    if (n === 5) { host.dataset.mode = ''; return drawGen(host); }
    if (n === 4) return drawRun(host);
    host.dataset.mode = '';
    host.innerHTML = `<div class="card"><h3>${esc(st.title)}</h3><p class="lead">${esc(st.goal)}</p>
      <div class="progline">Module đã lắp: <b>${Object.keys(WS_MODS).filter((m) => WS_MODS[m].stage === n && B.placed.includes(m)).length}/${Object.keys(WS_MODS).filter((m) => WS_MODS[m].stage === n).length}</b> · Đường nối đã chọn: <b>${Object.keys(WS_LINKS).filter((l) => WS_LINKS[l].stage === n && B.links.includes(l)).length}/${Object.keys(WS_LINKS).filter((l) => WS_LINKS[l].stage === n).length}</b></div>
      ${stageDone(n) && n < 4 ? `<div class="row" style="margin-top:10px"><button type="button" id="wsNext">Sang ${esc(WS_STAGES[n].title)}</button></div>` : ''}</div>`;
    const nx = $('#wsNext', host); if (nx) nx.addEventListener('click', () => { B.stage = n + 1; saveB(); selected = null; linkSel = null; renderAll(); window.scrollTo({ top: 0 }); });
  }
  function linkPanel(id, l) {
    const done = B.links.includes(id);
    return `<div class="lpanel"><h4 class="wsh">Đường nối: ${esc(WS_MODS[l.a].name)} và ${esc(WS_MODS[l.b].name)}</h4><p><b>Yêu cầu:</b> ${esc(l.need)}</p>${done ? `<p class="good2"><b>Đã chọn đúng: ${esc(WS_PROTOS[l.ok].name)}.</b> ${esc(l.good)}</p>` : `<div class="popts">${Object.keys(WS_PROTOS).map((p) => `<button type="button" class="alt popt" data-p="${p}">${esc(WS_PROTOS[p].name)}</button>`).join('')}</div><div id="lfb" class="wsfb" aria-live="polite"></div>`}</div>`;
  }
  function pickProto(p) {
    const l = WS_LINKS[linkSel], el = $('#lfb', root); if (!l || B.links.includes(linkSel)) return;
    if (p === l.ok) { const t = tries['l:' + linkSel] || 0; B.links.push(linkSel); saveB(); award('build:l:' + linkSel, t === 0 ? 4 : 2, 'Chọn đúng giao tiếp: ' + l.tag); redraw(); fb(`<b>Đúng.</b> ${esc(l.good)}`, 'good'); checkStage(); }
    else { tries['l:' + linkSel] = (tries['l:' + linkSel] || 0) + 1; const pr = WS_PROTOS[p]; el.className = 'wsfb bad'; el.innerHTML = `<b>Chưa phù hợp.</b> ${esc(l.special[p] || `${pr.name} dùng để ${pr.use}. Đường nối này cần: ${l.need.charAt(0).toLowerCase() + l.need.slice(1)}`)}`; }
  }

  /* ---------- chặng 4: vận hành ---------- */
  // Với cảm biến đất, sự cố là rút đầu dò: module vẫn nối nhưng số đo ngoài khoảng hợp lệ.
  const alive = (m) => B.placed.includes(m) && (m === 'soil' || !failed.has(m));
  const linkOk = (l) => B.links.includes(l) && alive(WS_LINKS[l].a) && alive(WS_LINKS[l].b);
  const need = (mods, links) => { for (const m of mods) if (!alive(m)) return `${WS_MODS[m].name} ${failed.has(m) ? 'đã bị ngắt' : 'chưa được lắp'}`; for (const l of links) if (!linkOk(l)) return `đường nối ${WS_MODS[WS_LINKS[l].a].name} và ${WS_MODS[WS_LINKS[l].b].name} ${B.links.includes(l) ? 'bị ngắt' : 'chưa được chọn giao tiếp'}`; return ''; };
  const CAPS = [
    { id: 'measure', t: 'Đo độ ẩm tại thiết bị', mods: ['soil', 'uno'], links: ['L1'] },
    { id: 'show', t: 'Hiển thị số đo trên giao diện web', mods: ['soil', 'uno', 'esp', 'wifi', 'emqx', 'server', 'db', 'web'], links: ['L1', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'], note: 'Cần Supabase vì phiên đăng nhập lưu ở cơ sở dữ liệu.' },
    { id: 'control', t: 'Điều khiển bơm từ giao diện web', mods: ['web', 'db', 'server', 'emqx', 'wifi', 'esp', 'uno', 'pump'], links: ['L9', 'L8', 'L7', 'L6', 'L5', 'L4', 'L3'] },
    { id: 'auto', t: 'Tự động tưới theo ngưỡng', mods: ['soil', 'uno', 'esp', 'wifi', 'emqx', 'server', 'pump'], links: ['L1', 'L4', 'L5', 'L6', 'L7', 'L3'], note: 'Logic tự động chạy trong bộ nhớ server nên không cần cơ sở dữ liệu.' },
    { id: 'history', t: 'Lưu lịch sử và thống kê', mods: ['soil', 'uno', 'esp', 'wifi', 'emqx', 'server', 'db'], links: ['L1', 'L4', 'L5', 'L6', 'L7', 'L8'] },
    { id: 'safe', t: 'Tự tắt bơm khi mất lệnh', mods: ['uno', 'pump'], links: ['L3'], note: 'Cơ chế nằm ở Uno nên hoạt động độc lập với mạng.' },
  ];
  function runModel() {
    const caps = CAPS.map((c) => ({ ...c, why: need(c.mods, c.links) })); const ok = (id) => !caps.find((c) => c.id === id).why;
    const soilBad = failed.has('soil'); const R1 = 10, rp = Math.exp(Math.log(130) + (Math.log(4.15) - Math.log(130)) * moist / 100);
    const vout = soilBad ? 5 : 5 * rp / (rp + R1), raw = soilBad ? 1023 : Math.min(1023, Math.round(vout / 5 * 1023)); const valid = raw > 3 && raw < 1020;
    const soilPct = valid ? Math.max(0, Math.min(100, Math.round((raw - 950) * 100 / (300 - 950)))) : null; const led = !valid ? 0 : soilPct < 30 ? 1 : soilPct > 60 ? 3 : 2;
    let pump = 0, why = 'Bơm tắt.';
    if (mode === 'AUTO') { if (!ok('auto')) why = 'Không tự động được: ' + caps.find((c) => c.id === 'auto').why + '.'; else if (!valid) why = 'Số đo không hợp lệ nên server không tưới.'; else if (soilPct < 30) { pump = 80; why = 'Độ ẩm dưới ngưỡng thấp 30% nên server ra lệnh bơm 80%.'; } else why = 'Độ ẩm không dưới ngưỡng thấp nên không bơm.'; }
    else if (power > 0) { if (ok('control')) { pump = power; why = 'Lệnh từ giao diện web đã tới bơm.'; } else why = 'Lệnh không tới được bơm: ' + caps.find((c) => c.id === 'control').why + '.'; }
    return { caps, ok, raw, vout, rp, valid, soilPct, led, pump, why };
  }
  const hex2 = (v) => v.toString(16).toUpperCase().padStart(2, '0');
  function drawRun(host) {
    if (host.dataset.mode !== 'run') {
      host.dataset.mode = 'run';
      host.innerHTML = `<div class="card"><h3>${esc(WS_STAGES[3].title)}</h3><p class="lead">${esc(WS_STAGES[3].goal)}</p><div id="runDyn"></div></div><div class="card"><h3>Dự đoán rồi kiểm chứng</h3><p class="hint">Chọn đáp án trước, sau đó bấm nút để áp dụng tình huống vào mô hình ở trên và đối chiếu kết quả.</p><div id="preds"></div></div>`;
      drawPreds($('#preds', host), host);
    }
    updateRun($('#runDyn', host), host);
  }
  function updateRun(box, host) {
    const r = runModel(); const all = Object.keys(WS_MODS).every((m) => B.placed.includes(m)) && Object.keys(WS_LINKS).every((l) => B.links.includes(l));
    const frame = [0xA1, r.valid ? r.soilPct : 255, r.raw & 255, r.raw >> 8, 285 & 255, 285 >> 8, Math.round(r.pump * 255 / 100), r.led, 0, 17]; let x = 0; frame.forEach((v) => { x ^= v; }); frame.push(x);
    const c1m = ['soil', 'uno'], c1l = ['L1'], c3m = [...c1m, 'esp'], c3l = [...c1l, 'L4'], c4m = [...c3m, 'wifi', 'emqx'], c4l = [...c3l, 'L5', 'L6'], c5m = [...c4m, 'server'], c5l = [...c4l, 'L7'];
    const ledName = ['tắt', 'đỏ', 'xanh', 'vàng'][r.led];
    const hops = [
      { t: 'Cảm biến và ADC', m: c1m, l: c1l, v: `Rp ≈ ${r.rp.toFixed(1).replace('.', ',')} kΩ · Vout ≈ ${r.vout.toFixed(2).replace('.', ',')} V · ADC = ${r.raw}` },
      { t: 'Uno xử lý', m: c1m, l: c1l, v: r.valid ? `Độ ẩm ${r.soilPct}%, đèn ${ledName}` : 'ADC ngoài khoảng hợp lệ: độ ẩm là null, đèn tắt' },
      { t: 'I²C sang ESP32', m: c3m, l: c3l, v: frame.map(hex2).join(' ') },
      { t: 'Wi-Fi và MQTT tới EMQX', m: c4m, l: c4l, v: `{"soil":${r.valid ? r.soilPct : 'null'},"raw":${r.raw},"temp":28.5,"pwm":${r.pump},"led":${r.led},"uno":true}` },
      { t: 'Server xử lý', m: c5m, l: c5l, v: r.valid ? `Server nhận số đo, tính đèn ${ledName}` : 'Server nhận độ ẩm null nên không quyết định tưới' },
      { t: 'Ghi vào cơ sở dữ liệu', m: [...c5m, 'db'], l: [...c5l, 'L8'], v: `INSERT INTO readings (device_id, soil, raw, pwm, led) VALUES ('tuoicay03', ${r.valid ? r.soilPct : 'NULL'}, ${r.raw}, ${r.pump}, ${r.led})` },
      { t: 'Giao diện web', m: [...c5m, 'db', 'web'], l: [...c5l, 'L8', 'L9'], v: `Độ ẩm ${r.valid ? r.soilPct + '%' : 'không có'} · Bơm ${r.pump ? r.pump + '%' : 'tắt'}` },
    ].map((h) => ({ ...h, bad: need(h.m, h.l) }));
    box.innerHTML = `${all ? '' : '<p class="warn">Mô hình chưa lắp đủ. Khả năng nào phụ thuộc module chưa lắp sẽ ghi rõ lý do thiếu. Hãy quay lại các chặng trước để hoàn thiện.</p>'}
      <div class="grid2"><div><div class="ctl"><label for="rM">Độ ẩm thật của đất</label><input id="rM" type="range" min="0" max="100" value="${moist}"><output>${moist}%</output></div>
        <div class="row"><label for="rMode"><b>Chế độ:</b></label><select id="rMode"><option value="MANUAL"${mode === 'MANUAL' ? ' selected' : ''}>Thủ công</option><option value="AUTO"${mode === 'AUTO' ? ' selected' : ''}>Tự động</option></select><label for="rP"><b>Công suất thủ công:</b></label><input id="rP" type="range" min="0" max="100" value="${power}" ${mode === 'AUTO' ? 'disabled' : ''}><output>${power}%</output></div>
        <h4 class="wsh">Mô phỏng sự cố</h4><div class="fails">${Object.keys(WS_MODS).filter((m) => B.placed.includes(m)).map((m) => `<label class="switch"><input type="checkbox" data-f="${m}" ${failed.has(m) ? 'checked' : ''}> ${m === 'soil' ? 'Rút đầu dò khỏi cảm biến đất' : 'Ngắt ' + esc(WS_MODS[m].name)}</label>`).join('')}</div></div>
        <div><div class="pumpbox ${r.pump ? 'on' : ''}"><svg class="ico big" aria-hidden="true"><use href="#i-pump"/></svg><div><b>${r.pump ? 'Bơm đang chạy ' + r.pump + '%' : 'Bơm tắt'}</b><small>${esc(r.why)}</small></div></div>
        <h4 class="wsh">Hệ thống làm được gì</h4><ul class="caps">${r.caps.map((c) => `<li class="${c.why ? 'no' : 'yes'}"><b>${c.why ? '✗' : '✓'}</b><span>${esc(c.t)}${c.why ? `<small>Không hoạt động: ${esc(c.why)}.</small>` : c.note ? `<small>${esc(c.note)}</small>` : ''}</span></li>`).join('')}</ul></div></div>
      <h4 class="wsh">Dữ liệu đi qua từng chặng</h4><ol class="hops">${hops.map((h) => `<li class="${h.bad ? 'off' : 'on'}"><b>${esc(h.t)}</b><code>${h.bad ? 'Không có dữ liệu: ' + esc(h.bad) : esc(h.v)}</code></li>`).join('')}</ol>`;
    const set = (id, fn) => { const e = $('#' + id, box); if (e) e.addEventListener('input', fn); };
    set('rM', (e) => { moist = +e.target.value; updateRun(box, host); }); set('rP', (e) => { power = +e.target.value; updateRun(box, host); });
    $('#rMode', box).addEventListener('change', (e) => { mode = e.target.value; updateRun(box, host); });
    $$('[data-f]', box).forEach((c) => c.addEventListener('change', () => { if (c.checked) failed.add(c.dataset.f); else failed.delete(c.dataset.f); drawBoard(); updateRun(box, host); }));
    CAPS.forEach((c) => { if (all && !r.caps.find((k) => k.id === c.id).why) award('build:cap:' + c.id, 5, 'Khả năng hoạt động: ' + c.t); });
    tabs();
  }
  const PREDS = [
    { id: 'db', q: 'Supabase ngừng hoạt động hoàn toàn. Dự đoán nào đúng nhất với thiết kế của nhóm?', opts: ['Tự động tưới vẫn chạy, nhưng giao diện web không dùng được vì không tra được phiên đăng nhập', 'Mọi thứ ngừng, kể cả bơm đang chạy', 'Giao diện web vẫn dùng bình thường, chỉ mất lịch sử'], a: 0, why: 'Quyết định tưới nằm trong bộ nhớ server nên vẫn chạy. Nhưng mỗi yêu cầu của giao diện web cần tra phiên đăng nhập trong cơ sở dữ liệu nên đăng nhập và điều khiển đều thất bại. Đây là phụ thuộc cần cân nhắc khi cải tiến, chẳng hạn lưu tạm phiên trong bộ nhớ.', apply: () => { failed.clear(); failed.add('db'); mode = 'AUTO'; moist = 15; } },
    { id: 'server', q: 'Server ngừng hoạt động đúng lúc bơm đang chạy ở chế độ Tự động. Điều gì xảy ra với bơm?', opts: ['Bơm tự dừng sau khoảng 8 giây vì Uno không nhận được lệnh mới', 'Bơm chạy tiếp cho tới khi server hoạt động lại', 'Bơm dừng ngay lập tức vì ESP32 phát hiện server mất'], a: 0, why: 'Server gửi lại lệnh mỗi 3 giây để báo còn hoạt động. Khi lệnh ngừng đến, Uno tự cắt bơm sau 8 giây. Đây là thiết kế hướng tới trạng thái an toàn khi mất liên lạc.', apply: () => { failed.clear(); failed.add('server'); mode = 'AUTO'; moist = 15; } },
    { id: 'esp', q: 'ESP32 bị mất điện. Dự đoán nào đúng?', opts: ['Bơm dừng nhờ Uno, và khoảng 22 giây sau web báo thiết bị offline nhờ Last Will', 'Bơm chạy tiếp vì Uno vẫn còn điện', 'Web báo offline ngay lập tức'], a: 0, why: 'Uno không nhận lệnh nên cắt bơm sau 8 giây. Broker phát hiện ESP32 mất kết nối sau khoảng 1,5 lần keepalive 15 giây rồi đăng bản tin Last Will, nên không phải tức thì.', apply: () => { failed.clear(); failed.add('esp'); mode = 'AUTO'; moist = 15; } },
    { id: 'sensor', q: 'Đầu dò độ ẩm bị rút khỏi module. Chế độ Tự động xử lý thế nào?', opts: ['ADC đọc gần 1023, nằm ngoài khoảng hợp lệ nên độ ẩm là null và server không tưới', 'ADC đọc 1023 nghĩa là đất rất khô nên server bơm liên tục', 'ADC đọc 0 nên đất rất ướt và bơm tắt'], a: 0, why: 'Khi hở mạch, điểm giữa mạch chia áp bị kéo lên gần điện áp cấp nên ADC đọc gần 1023. Firmware coi 1020 trở lên là lỗi và gửi null, nên lỗi phần cứng không bị hiểu nhầm là đất khô.', apply: () => { failed.clear(); failed.add('soil'); mode = 'AUTO'; moist = 15; } },
  ];
  function drawPreds(box, host) {
    box.innerHTML = PREDS.map((p) => `<div class="pred" id="pr-${p.id}"><div class="pq"></div><div class="row"><button type="button" class="alt" data-ap="${p.id}">Áp dụng tình huống vào mô hình</button></div></div>`).join('') + '<div class="row"><button type="button" class="ghost" id="clrF">Bỏ mọi sự cố</button></div>';
    PREDS.forEach((p) => mcq($('#pr-' + p.id + ' .pq', box), p, 'predict:' + p.id, 10, 'Dự đoán đúng: ' + p.id));
    const refresh = () => { drawBoard(); updateRun($('#runDyn', host), host); };
    $$('[data-ap]', box).forEach((b) => b.addEventListener('click', () => { PREDS.find((x) => x.id === b.dataset.ap).apply(); refresh(); }));
    $('#clrF', box).addEventListener('click', () => { failed.clear(); refresh(); });
  }

  /* ---------- chặng 5: khái quát hóa ---------- */
  let gs = { scen: 0, pick: {}, open: {}, ticked: {}, shown: false, order: {} };
  function drawGen(host) {
    const sc = WS_SCEN[gs.scen];
    const pickedAll = sc.tiers.every((_, i) => gs.pick[sc.id + i] !== undefined) && gs.pick[sc.id + 'safe'] !== undefined;
    host.innerHTML = `<div class="card"><h3>${esc(WS_STAGES[4].title)}</h3><p class="lead">${esc(WS_STAGES[4].goal)}</p>
      <div class="card gen-frame"><h4 class="wsh">Khung 6 tầng của hệ thống tưới cây</h4><ol class="tiers">${WS_TIERS.map((t, i) => `<li><b>${esc(t)}</b><small>${['Cảm biến độ ẩm và DHT11', 'Arduino Uno: đọc, điều khiển, tự bảo vệ', 'ESP32, Wi-Fi, MQTT qua TLS', 'Server Node.js: quyết định, xác thực', 'Supabase PostgreSQL', 'Giao diện web, đăng nhập theo vai trò'][i]}</small></li>`).join('')}</ol></div>
      <h4 class="wsh">Bài 1: Thiết kế một hệ thống khác theo khung đó</h4><div class="chips" id="gsc">${WS_SCEN.map((s, i) => `<button type="button" class="chip${i === gs.scen ? ' on' : ''}" data-i="${i}">${esc(s.title)}<small>${isDone('gen:' + s.id) ? '✓' : ''}</small></button>`).join('')}</div>
      <p class="lead"><b>Yêu cầu:</b> ${esc(sc.brief)}</p>
      <div class="gtiers">${sc.tiers.map((opts, i) => tierBlock(sc, WS_TIERS[i], opts, sc.id + i)).join('')}${tierBlock(sc, 'Khi mất mạng', sc.safe, sc.id + 'safe')}</div>
      ${pickedAll ? `<p class="${score(sc) >= 0 ? 'good2' : ''}">${scoreMsg(sc)}</p>` : '<p class="hint">Hãy chọn một phương án cho cả 6 tầng và cho tình huống mất mạng.</p>'}</div>
      <div class="card"><h4 class="wsh">Bài 2: Câu hỏi mở. Nếu hệ thống tưới cây có 20 vườn thì cần thay đổi những gì?</h4><p class="hint">Trả lời theo từng tầng (mỗi tầng ít nhất 15 ký tự). Sau khi gửi, bạn đối chiếu với các điểm cần cân nhắc và tự đánh dấu những điểm bạn đã đề cập. Câu hỏi này không có đáp án duy nhất.</p>
      ${WS_TIERS.map((t, i) => `<div class="ctl2"><label for="op${i}"><b>${esc(t)}</b></label><textarea id="op${i}" rows="2" maxlength="400" ${gs.shown ? 'disabled' : ''}>${esc(gs.open[i] || '')}</textarea></div>`).join('')}
      ${gs.shown ? `<div class="refbox"><h4 class="wsh">Đối chiếu: các điểm cần cân nhắc</h4><p class="hint">Đánh dấu những điểm mà câu trả lời của bạn đã đề cập. Đánh dấu ít nhất 3 điểm để hoàn thành.</p><ul class="reflist">${WS_OPEN_REF.map((r, i) => `<li><label class="switch"><input type="checkbox" data-t="${i}" ${gs.ticked[i] ? 'checked' : ''}> ${esc(r)}</label></li>`).join('')}</ul><p id="opMsg" class="hint">${isDone('gen:open') ? 'Đã hoàn thành câu hỏi mở.' : ''}</p></div>` : `<div class="row"><button type="button" id="opGo">Gửi câu trả lời và xem đối chiếu</button><span id="opErr" class="hint"></span></div>`}</div>`;
    $$('#gsc .chip', host).forEach((b) => b.addEventListener('click', () => { gs.scen = +b.dataset.i; drawGen(host); }));
    $$('.gopt', host).forEach((b) => b.addEventListener('click', () => { gs.pick[b.dataset.k] = +b.dataset.v; const sc2 = WS_SCEN[gs.scen]; if (sc2.tiers.every((_, i) => gs.pick[sc2.id + i] !== undefined) && gs.pick[sc2.id + 'safe'] !== undefined && score(sc2) >= 0) award('gen:' + sc2.id, 25, 'Hoàn thành thiết kế: ' + sc2.title); drawGen(host); tabs(); }));
    WS_TIERS.forEach((t, i) => { const e = $('#op' + i, host); if (e) e.addEventListener('input', () => { gs.open[i] = e.value; }); });
    const go2 = $('#opGo', host); if (go2) go2.addEventListener('click', () => { const bad = WS_TIERS.findIndex((_, i) => (gs.open[i] || '').trim().length < 15); if (bad >= 0) { $('#opErr', host).textContent = `Tầng ${WS_TIERS[bad]} cần ít nhất 15 ký tự.`; return; } gs.shown = true; drawGen(host); });
    $$('[data-t]', host).forEach((c) => c.addEventListener('change', () => { gs.ticked[c.dataset.t] = c.checked; if (Object.values(gs.ticked).filter(Boolean).length >= 3) award('gen:open', 20, 'Hoàn thành câu hỏi mở'); drawGen(host); tabs(); }));
  }
  function tierBlock(sc, label, opts, key) {
    const sel = gs.pick[key];
    return `<div class="gtier"><b>${esc(label)}</b><div class="gopts">${(gs.order[key] || (gs.order[key] = shuffle(opts.map((_, i) => i)))).map((v) => `<button type="button" class="alt gopt${sel === v ? ' sel' : ''}" data-k="${key}" data-v="${v}">${esc(opts[v].t)}</button>`).join('')}</div>${sel !== undefined ? `<p class="gv v${opts[sel].v}"><b>${['Chưa phù hợp', 'Chấp nhận được, có đánh đổi', 'Phù hợp'][opts[sel].v]}.</b> ${esc(opts[sel].why)}</p>` : ''}</div>`;
  }
  function score(sc) {
    let s = 0, bad = 0; const all = [...sc.tiers.map((o2, i) => o2[gs.pick[sc.id + i]]), sc.safe[gs.pick[sc.id + 'safe']]];
    all.forEach((x) => { if (!x) return; s += x.v; if (x.v === 0) bad++; }); return bad === 0 ? s : -1;
  }
  function scoreMsg(sc) {
    const s = score(sc);
    if (s < 0) return 'Còn ít nhất một tầng chưa phù hợp. Đọc lý do ở từng tầng, đổi lựa chọn rồi thử lại.';
    return s >= 12 ? `Thiết kế hợp lý ở mọi tầng (${s}/14 điểm chất lượng). Hãy thử các phương án khác để so sánh đánh đổi.` : `Thiết kế dùng được (${s}/14 điểm chất lượng), có một số lựa chọn chấp nhận được nhưng còn đánh đổi. Thử đổi sang phương án phù hợp hơn để so sánh.`;
  }

  function renderAll() { tabs(); drawBoard(); drawStagePanel(); }
  renderAll();
  return { refresh: () => { renderAll(); } };
}
