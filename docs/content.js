/* Nội dung dạy học: khái niệm, thành phần, luồng, câu hỏi, nhiệm vụ, dịch code từng dòng.
   Quy ước diễn đạt: dùng tên kỹ thuật, không dùng dấu nháy kép để nhấn mạnh, không dùng khẩu ngữ.
   Đoạn nằm trong cặp dấu huyền (`...`) được hiển thị như mã (giữ nguyên dấu nháy bên trong). */

const GLOSSARY = [
  { id: 'mqtt', names: ['MQTT'], title: 'MQTT', what: 'MQTT là giao thức truyền tin nhẹ theo mô hình gửi và nhận thông qua một máy trung gian gọi là broker. Gói tin nhỏ nên phù hợp với vi điều khiển có tài nguyên hạn chế.', here: 'ESP32 gửi số đo lên và nhận lệnh bơm xuống đều bằng MQTT.' },
  { id: 'broker', names: ['broker'], title: 'Broker', what: 'Broker là chương trình trung gian của MQTT. Nó nhận bản tin từ bên gửi và chuyển cho các bên đã đăng ký nhận cùng chủ đề. Bên gửi và bên nhận không cần kết nối trực tiếp với nhau.', here: 'Dự án dùng dịch vụ EMQX làm broker.' },
  { id: 'emqx', names: ['EMQX'], title: 'EMQX', what: 'EMQX là phần mềm broker MQTT, có thể sử dụng dưới dạng dịch vụ đám mây.', here: 'Nhóm dùng gói EMQX Cloud Serverless miễn phí, kết nối qua TLS ở cổng 8883.' },
  { id: 'topic', names: ['topic'], title: 'Topic', what: 'Topic là tên chủ đề của một bản tin MQTT, viết theo dạng đường dẫn, ví dụ `btl/tuoicay03/sensor`. Bên nhận chỉ nhận bản tin thuộc topic mà nó đã đăng ký.', here: 'Hệ thống có 6 topic: sensor, pump/set, pump/state, wifi/set, wifi/result và status, cùng tiền tố `btl/tuoicay03/`.' },
  { id: 'publish', names: ['publish', 'PUBLISH'], title: 'Publish', what: 'Publish là thao tác gửi một bản tin vào một topic trên broker.', here: 'ESP32 publish số đo vào topic sensor mỗi 2 giây.' },
  { id: 'subscribe', names: ['subscribe'], title: 'Subscribe', what: 'Subscribe là thao tác đăng ký với broker để nhận mọi bản tin của một topic.', here: 'Server subscribe topic sensor nên nhận được số đo ngay khi ESP32 gửi.' },
  { id: 'json', names: ['JSON'], title: 'JSON', what: 'JSON là định dạng văn bản biểu diễn dữ liệu theo cặp tên và giá trị. Con người đọc được và máy xử lý được. Ví dụ `{"soil":42}` có nghĩa là độ ẩm đất bằng 42.', here: 'Mọi bản tin MQTT trong dự án đều ở dạng JSON.' },
  { id: 'tls', names: ['TLS'], title: 'TLS', what: 'TLS là giao thức mã hóa đường truyền. Nó ngăn việc đọc hoặc sửa dữ liệu trên đường đi và cho phép xác thực máy chủ ở đầu bên kia bằng chứng chỉ. HTTPS là HTTP chạy trên TLS.', here: 'ESP32 và server nối tới EMQX qua cổng 8883, cổng tiêu chuẩn của MQTT có TLS.' },
  { id: 'i2c', names: ['I²C', 'I2C'], title: 'I²C', what: 'I²C là chuẩn truyền dữ liệu nối tiếp dùng hai dây: SDA cho dữ liệu và SCL cho xung nhịp. Một thiết bị chủ điều khiển đường truyền, các thiết bị phụ có địa chỉ riêng.', here: 'ESP32 là thiết bị chủ (chân 21 và 22, tốc độ 100 kHz). Arduino Uno là thiết bị phụ có địa chỉ 7. Dữ liệu là các byte nhị phân, không phải văn bản JSON.' },
  { id: 'byte', names: ['byte'], title: 'Byte', what: 'Một byte gồm 8 bit và biểu diễn một số nguyên từ 0 đến 255. Số lớn hơn phải dùng nhiều byte.', here: 'Gói số đo từ Uno dài đúng 11 byte. Gói lệnh từ ESP32 dài 4 byte.' },
  { id: 'checksum', names: ['checksum'], title: 'Checksum', what: 'Checksum là một giá trị được tính từ các byte của gói dữ liệu và gửi kèm theo. Bên nhận tính lại, nếu kết quả khác thì gói đã bị sai lệch trên đường truyền.', here: 'Byte cuối của mỗi gói I²C là checksum tính bằng phép XOR. Gói sai bị bỏ.' },
  { id: 'pwm', names: ['PWM'], title: 'PWM', what: 'PWM (điều chế độ rộng xung) điều chỉnh công suất trung bình bằng cách bật tắt rất nhanh theo một tỉ lệ thời gian bật. Tỉ lệ này gọi là chu kỳ làm việc.', here: 'Uno xuất PWM ở chân D5 tới mạch MOSFET để điều khiển công suất bơm.' },
  { id: 'adc', names: ['ADC'], title: 'ADC', what: 'ADC (bộ chuyển đổi tương tự sang số) đổi một điện áp liên tục thành một số nguyên tỉ lệ với điện áp đó.', here: 'ADC 10 bit của Uno đọc điện áp ở chân A0 thành số từ 0 đến 1023. Theo hiệu chuẩn trong firmware, đất khô cho số khoảng 950 và đất ướt khoảng 300.' },
  { id: 'esp32', names: ['ESP32'], title: 'ESP32', what: 'ESP32 là vi điều khiển có sẵn Wi-Fi và Bluetooth, thường dùng để đưa thiết bị lên Internet.', here: 'ESP32 là cổng kết nối giữa Uno và Internet. Nó không tự quyết định tưới.' },
  { id: 'uno', names: ['Arduino Uno', 'Uno'], title: 'Arduino Uno', what: 'Arduino Uno là bo mạch dùng vi điều khiển ATmega328P, có các chân vào ra số và tương tự để nối cảm biến và thiết bị chấp hành.', here: 'Uno đọc cảm biến, điều khiển bơm và đèn, và tự bảo vệ khi mất lệnh.' },
  { id: 'server', names: ['server'], title: 'Server', what: 'Server là chương trình chạy liên tục để nhận yêu cầu và xử lý cho các chương trình hoặc thiết bị khác.', here: 'Server của nhóm viết bằng Node.js. Mọi quyết định tưới nằm ở đây.' },
  { id: 'nodejs', names: ['Node.js'], title: 'Node.js', what: 'Node.js là môi trường chạy mã JavaScript bên ngoài trình duyệt.', here: 'Server của nhóm chạy bằng Node.js.' },
  { id: 'database', names: ['database', 'cơ sở dữ liệu'], title: 'Cơ sở dữ liệu', what: 'Cơ sở dữ liệu là nơi lưu dữ liệu có cấu trúc một cách lâu dài, tổ chức thành các bảng. Dữ liệu vẫn còn sau khi chương trình dừng.', here: 'Số đo, lệnh bơm, yêu cầu đổi Wi-Fi, tài khoản và phiên đăng nhập đều lưu trong Supabase.' },
  { id: 'supabase', names: ['Supabase'], title: 'Supabase', what: 'Supabase là dịch vụ cung cấp cơ sở dữ liệu PostgreSQL trên đám mây.', here: 'Nhóm dùng gói miễn phí. Server kết nối qua Session pooler.' },
  { id: 'sql', names: ['SQL'], title: 'SQL', what: 'SQL là ngôn ngữ truy vấn dùng để thêm, tìm, sửa, xóa và tổng hợp dữ liệu trong cơ sở dữ liệu quan hệ.', here: 'Server dùng SQL để lưu số đo và tính giá trị thấp nhất, cao nhất, trung bình.' },
  { id: 'api', names: ['API'], title: 'API', what: 'API là tập hợp các địa chỉ và quy tắc mà một chương trình mở ra để chương trình khác gửi yêu cầu tới.', here: 'Trang web gọi `PUT /api/pump` để điều khiển bơm.' },
  { id: 'sse', names: ['SSE'], title: 'SSE', what: 'SSE (Server-Sent Events) là cách để server giữ một kết nối HTTP mở và chủ động gửi dữ liệu mới xuống trình duyệt.', here: 'Nhờ SSE, số đo mới hiện lên giao diện web mà không cần tải lại trang.' },
  { id: 'cookie', names: ['cookie'], title: 'Cookie', what: 'Cookie là một đoạn dữ liệu nhỏ do server gửi cho trình duyệt. Trình duyệt tự gửi lại nó trong các yêu cầu sau, thường để nhận biết phiên đăng nhập.', here: 'Cookie phiên của dự án có thuộc tính HttpOnly nên mã JavaScript trong trang không đọc được.' },
  { id: 'hash', names: ['băm', 'scrypt'], title: 'Băm mật khẩu', what: 'Băm là phép biến dữ liệu thành một chuỗi có độ dài cố định mà không thể suy ngược ra dữ liệu gốc. Mật khẩu chỉ nên lưu ở dạng băm có thêm giá trị ngẫu nhiên (muối).', here: 'Dự án băm mật khẩu bằng thuật toán scrypt có muối. Cơ sở dữ liệu không chứa mật khẩu gốc.' },
  { id: 'cmdid', names: ['cmdId'], title: 'cmdId', what: 'cmdId là mã định danh của từng lệnh. Báo cáo trả về mang cùng mã nên bên gửi biết báo cáo đó thuộc lệnh nào.', here: 'Server tạo cmdId khi gửi lệnh bơm. ESP32 báo lại đúng cmdId đó.' },
  { id: 'timeout', names: ['timeout'], title: 'Timeout', what: 'Timeout là thời hạn chờ tối đa. Hết thời hạn mà chưa có phản hồi thì thao tác được xem là thất bại.', here: 'Lệnh bơm chờ tối đa 5 giây. Yêu cầu đổi Wi-Fi chờ tối đa 90 giây.' },
  { id: 'qos', names: ['QoS'], title: 'QoS', what: 'QoS là mức bảo đảm giao bản tin của MQTT. QoS 0: gửi tối đa một lần, có thể mất. QoS 1: gửi lại cho tới khi nhận được xác nhận, bên nhận có thể nhận trùng.', here: 'Số đo dùng QoS 0 vì 2 giây sau đã có số mới. Yêu cầu đổi Wi-Fi dùng QoS 1.' },
  { id: 'retained', names: ['retained'], title: 'Bản tin retained', what: 'Bản tin retained là bản tin mà broker lưu lại làm giá trị gần nhất của topic và gửi ngay cho bên vừa đăng ký.', here: 'Trạng thái online hoặc offline được giữ lại, nên server vừa khởi động đã biết trạng thái thiết bị.' },
  { id: 'lastwill', names: ['Last Will'], title: 'Last Will', what: 'Last Will là bản tin mà client đăng ký sẵn với broker khi kết nối. Nếu client mất kết nối đột ngột, broker gửi bản tin này thay cho client.', here: 'Khi ESP32 mất điện đột ngột, web biết nó offline sau khoảng 22 giây nhờ Last Will.' },
  { id: 'firmware', names: ['firmware'], title: 'Firmware', what: 'Firmware là chương trình nạp vào bộ nhớ của vi điều khiển và chạy ngay khi cấp điện.', here: 'Các file `.ino` nạp bằng Arduino IDE là firmware của Uno và ESP32.' },
  { id: 'ssid', names: ['SSID'], title: 'SSID', what: 'SSID là tên của một mạng Wi-Fi.', here: 'Khi đổi Wi-Fi, server gửi SSID và mật khẩu của mạng mới cho ESP32.' },
  { id: 'ntp', names: ['NTP'], title: 'NTP', what: 'NTP là giao thức đồng bộ thời gian qua Internet.', here: 'TLS cần giờ đúng để kiểm tra thời hạn chứng chỉ, nên ESP32 đồng bộ giờ trước khi nối EMQX.' },
  { id: 'null', names: ['null'], title: 'null', what: 'null là giá trị biểu thị không có dữ liệu. Nó khác số 0: độ ẩm 0% là một số đo hợp lệ, còn null nghĩa là không đo được.', here: 'Khi cảm biến mất tín hiệu, độ ẩm được gửi là null để server không xử lý như một số đo thật.' },
  { id: 'pending', names: ['pending'], title: 'pending', what: 'pending là trạng thái của lệnh đã gửi đi nhưng chưa có phản hồi.', here: 'Lệnh bơm chuyển từ pending sang confirmed (đã xác nhận), failed (thiết bị báo lỗi) hoặc timeout (quá hạn).' },
  { id: 'dien-ap', names: ['điện áp'], title: 'Điện áp', what: 'Điện áp (đơn vị vôn, ký hiệu V) là hiệu điện thế giữa hai điểm của mạch. Vi điều khiển đo điện áp so với điểm nối đất GND.', here: 'Chân A0 của Uno đo điện áp trong khoảng từ 0 đến 5 V.' },
  { id: 'dien-tro', names: ['điện trở'], title: 'Điện trở', what: 'Điện trở (đơn vị ôm, ký hiệu Ω) cho biết mức cản trở dòng điện. Định luật Ôm: điện áp U bằng dòng điện I nhân điện trở R.', here: 'Giữa hai thanh kim loại của cảm biến đất có một điện trở. Giá trị của nó thay đổi theo độ ẩm của đất.' },
  { id: 'chia-ap', names: ['mạch chia áp', 'chia áp'], title: 'Mạch chia áp', what: 'Mạch chia áp gồm hai điện trở nối tiếp giữa nguồn và GND. Điện áp ở điểm giữa phụ thuộc tỉ lệ giữa hai điện trở.', here: 'Trên module cảm biến, một điện trở cố định và điện trở của đầu dò tạo thành mạch chia áp. Điểm giữa được nối ra chân AO.' },
  { id: 'cb-dat', names: ['cảm biến điện trở'], title: 'Cảm biến độ ẩm đất loại điện trở', what: 'Cảm biến loại này có hai thanh kim loại cắm vào đất. Nước trong đất có chứa ion nên dẫn điện: đất càng ẩm thì điện trở giữa hai thanh càng nhỏ.', here: 'Cảm biến của nhóm là loại hai thanh kim loại, kèm bo mạch dùng chip so sánh LM393, có đầu ra tương tự AO nối vào chân A0 của Uno.' },
  { id: 'dht11', names: ['DHT11'], title: 'DHT11', what: 'DHT11 là cảm biến nhiệt độ và độ ẩm không khí, truyền dữ liệu số qua một dây.', here: 'DHT11 nối vào chân D12 của Uno. Nó lấy mẫu tối đa khoảng 1 lần mỗi giây, nên dự án đọc mỗi 2 giây.' },
  { id: 'mosfet', names: ['MOSFET'], title: 'MOSFET', what: 'MOSFET là linh kiện bán dẫn hoạt động như công tắc điện tử: dùng tín hiệu điện áp nhỏ để đóng mở dòng điện lớn.', here: 'Chân D5 của Uno chỉ cấp được dòng nhỏ, nên bơm 12 V được điều khiển thông qua MOSFET.' },
  { id: 'xor', names: ['XOR'], title: 'Phép XOR', what: 'XOR (loại trừ) là phép toán trên bit. Kết quả bằng 1 khi hai bit khác nhau và bằng 0 khi hai bit giống nhau.', here: 'Checksum của hệ thống là kết quả XOR của tất cả các byte trong gói.' },
  { id: 'nguong', names: ['ngưỡng'], title: 'Điều khiển theo ngưỡng', what: 'Điều khiển theo ngưỡng là so sánh số đo với giá trị đặt trước để chọn hành động.', here: 'Mặc định ngưỡng thấp là 30% và ngưỡng cao là 60%. Dưới ngưỡng thấp: đèn đỏ và bơm chạy (chế độ Tự động). Giữa hai ngưỡng: đèn xanh. Trên ngưỡng cao: đèn vàng.' },
  { id: 'soak', names: ['thời gian nghỉ'], title: 'Thời gian nghỉ giữa các đợt bơm', what: 'Thời gian nghỉ là khoảng dừng bơm sau mỗi đợt tưới để nước kịp thấm tới vị trí của đầu dò trước khi hệ thống đo lại.', here: 'Mỗi đợt bơm tối đa 45 giây, sau đó nghỉ 60 giây.' },
  { id: 'http', names: ['HTTP'], title: 'HTTP', what: 'HTTP là giao thức yêu cầu và phản hồi giữa trình duyệt và server. Mã trạng thái cho biết kết quả: 200 thành công, 401 chưa đăng nhập, 403 không đủ quyền, 409 xung đột trạng thái.', here: 'Trang web gọi API của server bằng HTTP.' },
  { id: 'session', names: ['phiên đăng nhập'], title: 'Phiên đăng nhập', what: 'Phiên đăng nhập là bản ghi phía server cho biết một trình duyệt đã đăng nhập. Nó được nhận biết qua một mã nằm trong cookie.', here: 'Phiên hết hạn sau 12 giờ. Server lưu bản băm của mã phiên trong bảng sessions.' },
];

/* Thông tin từng thành phần của hệ thống */
const COMP = {
  sensors: { short: 'Cảm biến, bơm', role: 'Phần cứng ngoài vườn', job: 'Gồm cảm biến độ ẩm đất, cảm biến nhiệt độ DHT11, bơm nước 12 V và ba đèn báo (đỏ, xanh, vàng).', extra: 'Các thiết bị này chỉ đo và chấp hành theo tín hiệu do Uno cấp.', dont: 'Không tự đưa ra quyết định.' },
  uno: { short: 'Arduino Uno', role: 'Đo và điều khiển', job: 'Đọc cảm biến mỗi 2 giây, loại bỏ số đo không hợp lệ, điều khiển bơm và đèn theo lệnh nhận từ ESP32.', extra: 'Có cơ chế tự bảo vệ không cần mạng: 8 giây không nhận lệnh thì tắt bơm, bơm chạy quá 60 giây cũng bị cắt.', dont: 'Không kết nối mạng và không quyết định khi nào tưới.' },
  esp: { short: 'ESP32', role: 'Cổng kết nối', job: 'Nối Uno với Internet: lấy số đo từ Uno gửi lên server và chuyển lệnh của server xuống Uno.', extra: 'Mất Wi-Fi thì tắt bơm và tự nối lại. Mất quá 60 giây thì phát Wi-Fi riêng để cấu hình tại chỗ.', dont: 'Không chứa logic tưới. Chỉ thực hiện theo lệnh.' },
  mqtt: { short: 'EMQX', role: 'Trung chuyển bản tin', job: 'Nhận bản tin từ bên gửi và chuyển cho bên đã đăng ký nhận. ESP32 và server không cần kết nối trực tiếp.', extra: 'Giữ trạng thái online hoặc offline của thiết bị nhờ bản tin retained và Last Will.', dont: 'Không lưu dữ liệu lâu dài và không xử lý nội dung bản tin.' },
  srv: { short: 'Server', role: 'Xử lý trung tâm', job: 'Quyết định chế độ Thủ công hoặc Tự động, ngưỡng, thời điểm bơm. Kiểm tra đăng nhập và phân quyền.', extra: 'Gửi lệnh kèm cmdId rồi chờ báo cáo. Sau 5 giây không có báo cáo thì ghi nhận lỗi.', dont: 'Không đọc cảm biến trực tiếp. Mọi thông tin đều nhận qua bản tin MQTT.' },
  db: { short: 'Supabase', role: 'Lưu trữ dữ liệu', job: 'Lưu lâu dài số đo, lệnh bơm, yêu cầu đổi Wi-Fi, tài khoản (mật khẩu đã băm) và phiên đăng nhập.', extra: 'Nhờ có dữ liệu lưu trữ mà xem được thống kê theo 24 giờ hoặc 7 ngày.', dont: 'Không tự thực hiện thao tác nào. Chỉ ghi và trả dữ liệu khi server yêu cầu.' },
  web: { short: 'Giao diện web', role: 'Hiển thị và điều khiển', job: 'Hiển thị số đo, nút điều khiển và biểu đồ thống kê. Tài khoản admin được điều khiển, tài khoản user chỉ được xem.', extra: 'Số đo mới tự cập nhật nhờ SSE, không cần tải lại trang.', dont: 'Không giao tiếp trực tiếp với ESP32. Mọi thao tác đều đi qua server.' },
};

const FLOW_META = {
  do: { title: 'Số đo đi lên web', summary: 'Cứ 2 giây Arduino Uno đo một lần. Luồng này cho thấy số đo đi qua những thành phần nào trước khi hiển thị trên giao diện web.' },
  bom: { title: 'Điều khiển bơm từ web', summary: 'Admin bấm chạy bơm trên web. Lệnh đi xuống tận bơm, và xác nhận phải quay ngược về trong 5 giây.' },
  auto: { title: 'Chế độ tự động', summary: 'Không ai bấm nút: server so độ ẩm với hai ngưỡng rồi tự ra lệnh. Hãy chú ý các chốt an toàn ở từng bước.' },
  wifi: { title: 'Đổi Wi-Fi từ xa', summary: 'Đổi Wi-Fi cho thiết bị đang ở ngoài vườn. Nếu mạng mới lỗi, thiết bị tự quay về mạng cũ.' },
  mat: { title: 'Mất kết nối và khôi phục', summary: 'Mất Wi-Fi, mất broker hoặc mất điện thiết bị: hệ thống phát hiện và xử lý từng trường hợp như thế nào.' },
  dangnhap: { title: 'Đăng nhập và phân quyền', summary: 'Vì sao cơ sở dữ liệu không chứa mật khẩu gốc, và vì sao tài khoản user bị từ chối khi điều khiển bơm.' },
  thongke: { title: 'Thống kê theo thời gian', summary: 'Từ hàng nghìn số đo tổng hợp thành giá trị thấp nhất, cao nhất, trung bình và biểu đồ.' },
};

/* Mỗi bước: [tên ngắn, câu giải thích] theo đúng thứ tự trong FLOWS */
const SIMPLE = {
  do: [
    ['Uno đọc cảm biến', 'Uno đo độ ẩm đất và nhiệt độ mỗi 2 giây. Nếu số đo không hợp lệ (ví dụ dây cảm biến bị rút), Uno đánh dấu là không đo được thay vì chuyển một số sai đi tiếp.'],
    ['ESP32 yêu cầu dữ liệu từ Uno', 'ESP32 gửi yêu cầu qua hai dây I²C: cần 11 byte dữ liệu mới nhất.'],
    ['Uno trả về gói 11 byte', 'Byte cuối của gói là checksum. ESP32 tính lại checksum, nếu không khớp thì bỏ cả gói.'],
    ['ESP32 đóng gói thành JSON', 'ESP32 đổi các byte thành văn bản JSON có tên trường rõ ràng, ví dụ `{"soil":42}`. Giá trị không hợp lệ được ghi là null thay vì một số giả.'],
    ['ESP32 publish lên topic sensor', 'ESP32 gửi bản tin vào topic `btl/tuoicay03/sensor` trên EMQX qua đường truyền mã hóa TLS.'],
    ['EMQX chuyển bản tin cho server', 'Server đã subscribe topic sensor từ trước, nên EMQX chuyển bản tin tới ngay.'],
    ['Server kiểm tra bản tin', 'Server kiểm tra từng trường, ví dụ độ ẩm phải nằm trong khoảng 0 đến 100. Bản tin sai bị bỏ. Quá 7 giây không có bản tin mới thì server coi thiết bị là offline.'],
    ['Server ghi vào cơ sở dữ liệu', 'Server lưu số đo kèm mã thiết bị và thời điểm vào Supabase. Chỉ ghi mỗi 30 giây, hoặc ngay khi công suất bơm thay đổi, để dữ liệu không phình to.'],
    ['Số đo hiện lên giao diện web', 'Server đẩy số đo mới xuống trình duyệt bằng SSE. Trang tự cập nhật trong chưa đầy 2 giây.'],
  ],
  bom: [
    ['Admin bấm Chạy bơm', 'Trình duyệt gửi yêu cầu `PUT /api/pump` tới server, kèm cookie để server biết ai đang thao tác.'],
    ['Server kiểm tra quyền và điều kiện', 'Chưa đăng nhập: từ chối với mã 401. Không phải admin: mã 403. Đang ở chế độ Tự động hoặc bơm đang trong thời gian nghỉ: mã 409.'],
    ['Server ghi lệnh vào cơ sở dữ liệu', 'Lệnh được ghi với trạng thái pending, kèm người thao tác và thời điểm.'],
    ['Server gửi lệnh kèm cmdId', 'Server publish lệnh vào topic pump/set. Từ lúc này server bắt đầu đếm 5 giây chờ phản hồi.'],
    ['EMQX chuyển lệnh cho ESP32', 'ESP32 đã subscribe topic pump/set nên nhận được lệnh ngay.'],
    ['ESP32 ra lệnh cho Uno', 'ESP32 đổi 80% thành số 204 (thang 0 đến 255) rồi ghi gói 4 byte cho Uno. Uno kiểm tra checksum rồi mới chạy bơm.'],
    ['ESP32 kiểm tra lại kết quả', 'Sau 0,25 giây ESP32 đọc lại Uno để biết công suất bơm thực tế. Báo cáo dựa trên trạng thái thật, không dựa trên lệnh đã gửi.'],
    ['ESP32 báo cáo cho server', 'ESP32 publish vào topic pump/state với đúng cmdId, công suất và ok bằng true. Nếu Uno không làm theo thì ok bằng false kèm lý do.'],
    ['EMQX chuyển báo cáo về server', 'Server đối chiếu báo cáo với lệnh nhờ cmdId.'],
    ['Server cập nhật trạng thái confirmed', 'Trạng thái lệnh trong cơ sở dữ liệu đổi từ pending thành confirmed.'],
    ['Giao diện hiển thị Thiết bị đã xác nhận', 'Admin thấy thông báo xác nhận. Phản hồi này cho biết bơm có thực sự chạy hay không.'],
    ['Nhánh lỗi: quá 5 giây không phản hồi', 'Nếu sau 5 giây chưa có báo cáo, server đổi trạng thái thành timeout và giao diện hiển thị lỗi để admin biết ngay.'],
  ],
  auto: [
    ['Server so độ ẩm với hai ngưỡng', 'Thấp hơn ngưỡng thấp: đất khô, đèn đỏ, bật bơm. Giữa hai ngưỡng: đủ nước, đèn xanh. Cao hơn ngưỡng cao: quá ẩm, đèn vàng.'],
    ['Server áp dụng giới hạn an toàn', 'Bơm chạy tối đa 45 giây rồi nghỉ 60 giây để nước thấm xuống đất. Nếu số đo không hợp lệ thì dừng bơm.'],
    ['Server gửi lệnh', 'Server gửi khi có thay đổi. Nếu không đổi, cứ 3 giây gửi lại cùng cmdId để Uno biết server vẫn hoạt động.'],
    ['EMQX chuyển lệnh cho ESP32', 'Giống điều khiển thủ công: ESP32 chỉ thực hiện theo lệnh.'],
    ['ESP32 ghi lệnh cho Uno', 'ESP32 ghi gói 4 byte qua I²C.'],
    ['Uno tự bảo vệ', 'Nếu 8 giây không nhận lệnh mới (do mạng hoặc server ngừng hoạt động), Uno tự tắt bơm. Bơm chạy quá 60 giây cũng bị Uno cắt. Đây là chốt an toàn cuối cùng và không cần mạng.'],
    ['ESP32 báo kết quả', 'ESP32 báo qua EMQX về server, server ghi kết quả vào cơ sở dữ liệu.'],
  ],
  wifi: [
    ['Admin nhập Wi-Fi mới', 'Trang web gửi tên mạng và mật khẩu cho server. Chỉ admin được thực hiện thao tác này.'],
    ['Server kiểm tra điều kiện', 'Thiết bị phải đang online và mỗi lần chỉ được một yêu cầu. Mật khẩu Wi-Fi không được ghi vào cơ sở dữ liệu.'],
    ['Server ghi yêu cầu vào cơ sở dữ liệu', 'Chỉ ghi tên mạng và trạng thái pending.'],
    ['Server gửi yêu cầu cho ESP32', 'Gửi qua topic wifi/set với QoS 1 để bảo đảm tới nơi.'],
    ['EMQX chuyển yêu cầu cho ESP32', 'ESP32 chỉ ghi nhận yêu cầu. Việc đổi mạng được thực hiện ở vòng lặp chính để chương trình không bị treo.'],
    ['ESP32 tắt bơm rồi thử mạng mới', 'Tắt bơm để an toàn, ghi nhớ mạng cũ, rồi thử vào mạng mới tối đa 20 giây.'],
    ['Nhánh lỗi: quay về mạng cũ', 'Nếu không vào được mạng mới (ví dụ sai mật khẩu), ESP32 nối lại mạng cũ. Nhờ vậy nhập sai mật khẩu không làm thiết bị mất kết nối vĩnh viễn.'],
    ['ESP32 báo kết quả', 'ESP32 gửi kết quả hai lần để chắc chắn tới nơi, rồi xóa mật khẩu Wi-Fi khỏi bộ nhớ.'],
    ['Server cập nhật cơ sở dữ liệu', 'Ghi trạng thái ok hoặc failed.'],
    ['Giao diện hiển thị kết quả', 'Đổi thành công, hoặc thất bại và thiết bị đã quay về mạng cũ.'],
    ['Nhánh lỗi: quá 90 giây không có kết quả', 'Server đánh dấu timeout để trang web không phải chờ vô thời hạn.'],
  ],
  mat: [
    ['Mất Wi-Fi: tắt bơm', 'Không có mạng nghĩa là không có giám sát, nên ESP32 tắt bơm ngay rồi tự thử nối lại.'],
    ['Quá 60 giây: ESP32 phát Wi-Fi riêng', 'ESP32 phát mạng có tên TuoiCay-ESP32. Có thể dùng điện thoại nối vào đó và chọn Wi-Fi mới tại chỗ, không cần Internet.'],
    ['Hết 5 phút: thử lại mạng cũ', 'Nếu không ai cấu hình, ESP32 tắt Wi-Fi riêng và thử lại mạng đã lưu.'],
    ['Mất EMQX: thử nối lại mỗi 5 giây', 'Có Wi-Fi nhưng chưa nối được broker thì ESP32 tiếp tục thử lại.'],
    ['EMQX báo offline thay cho ESP32', 'ESP32 mất điện đột ngột nên không kịp báo. Khi broker không nhận được tín hiệu giữ kết nối trong khoảng 22 giây, nó gửi bản tin Last Will đã đăng ký trước: offline.'],
    ['Giao diện hiển thị offline', 'Trang web chuyển trạng thái sang offline, vẫn giữ số đo cuối cùng và ghi rõ đó là số đo cũ.'],
    ['ESP32 nối lại và báo online', 'Khi mạng trở lại, hệ thống tự hoạt động bình thường, không cần can thiệp.'],
  ],
  dangnhap: [
    ['Người dùng nhập tên và mật khẩu', 'Trình duyệt gửi cho server qua yêu cầu `POST /api/login`.'],
    ['Server tìm tài khoản', 'Server truy vấn cơ sở dữ liệu để lấy bản băm của mật khẩu, không phải mật khẩu gốc.'],
    ['Cơ sở dữ liệu trả bản băm và vai trò', 'Vai trò là admin hoặc user.'],
    ['Server đối chiếu mật khẩu', 'Server băm mật khẩu vừa nhập rồi so với bản băm đã lưu. Sai 5 lần liên tiếp thì bị khóa 5 phút để chống dò mật khẩu.'],
    ['Server tạo phiên đăng nhập', 'Server ghi một phiên (hết hạn sau 12 giờ) vào cơ sở dữ liệu.'],
    ['Trình duyệt nhận cookie', 'Cookie chứa mã phiên. Người dùng được chuyển vào trang chính.'],
    ['Các yêu cầu sau đều kèm cookie', 'Server dựa vào cookie để biết người dùng là ai. Xem dữ liệu thì admin và user đều được. Điều khiển bơm hoặc đổi thiết lập chỉ admin được, user nhận mã lỗi 403.'],
  ],
  thongke: [
    ['Người dùng chọn xem 24 giờ hoặc 7 ngày', 'Trang web gửi yêu cầu thống kê cho khoảng thời gian đã chọn.'],
    ['Server nhờ cơ sở dữ liệu tổng hợp', 'Cơ sở dữ liệu gom số đo theo từng giờ (hoặc từng ngày), rồi tính giá trị thấp nhất, cao nhất và trung bình.'],
    ['Server đếm số lần bơm', 'Từ bảng lệnh bơm, server xác định mỗi đợt bơm bắt đầu và kết thúc lúc nào.'],
    ['Cơ sở dữ liệu trả kết quả', 'Chỉ vài chục dòng đã tổng hợp, không phải toàn bộ số đo.'],
    ['Giao diện vẽ biểu đồ', 'Trang vẽ vùng từ thấp nhất đến cao nhất và đường trung bình, kèm bảng số liệu.'],
  ],
};

/* Câu hỏi. Mỗi câu: q, opts (đáp án đúng ở vị trí a), why */
const QUIZ_CAST = [
  { q: 'Thành phần nào đọc trực tiếp cảm biến độ ẩm đất?', opts: ['Arduino Uno', 'ESP32', 'Server'], a: 0, why: 'Cảm biến nối vào chân A0 của Uno. ESP32 chỉ đọc lại dữ liệu từ Uno, còn server chỉ nhận bản tin MQTT.' },
  { q: 'ESP32 có tự quyết định bật bơm khi đất khô không?', opts: ['Không, nó chỉ thực hiện lệnh của server', 'Có, khi đất khô nó tự bật', 'Có, khi mất mạng'], a: 0, why: 'Logic tưới nằm ở server. ESP32 chỉ chuyển dữ liệu, nên muốn đổi quy tắc tưới chỉ cần sửa ở một nơi.' },
  { q: 'Ở chế độ Tự động, thành phần nào quyết định công suất bơm?', opts: ['Server', 'Cảm biến', 'EMQX'], a: 0, why: 'Server so độ ẩm với ngưỡng rồi tính công suất, sau đó gửi lệnh xuống.' },
  { q: 'Số đo được lưu lâu dài ở đâu?', opts: ['Supabase (cơ sở dữ liệu)', 'EMQX', 'ESP32'], a: 0, why: 'EMQX chỉ chuyển bản tin và ESP32 không có bộ nhớ lưu lâu dài. Chỉ cơ sở dữ liệu giữ được hàng nghìn số đo.' },
  { q: 'EMQX làm gì với một bản tin nhận được?', opts: ['Chuyển cho các bên đã đăng ký topic đó', 'Lưu vĩnh viễn', 'Tính xem có cần tưới không'], a: 0, why: 'EMQX là broker: chỉ định tuyến bản tin theo topic, không xử lý nội dung và không ra quyết định.' },
  { q: 'Nhờ cơ chế nào mà số đo mới hiện lên web mà không cần tải lại trang?', opts: ['Server đẩy dữ liệu xuống bằng SSE', 'Trình duyệt tự tải lại mỗi giây', 'Cơ sở dữ liệu tự gửi lên web'], a: 0, why: 'Server giữ sẵn một kết nối mở tới trình duyệt và gửi dữ liệu mới ngay khi có.' },
  { q: 'Vì sao quy tắc tưới đặt ở server mà không đặt ở ESP32?', opts: ['Sửa quy tắc chỉ cần cập nhật một nơi, không phải nạp lại firmware', 'Vì ESP32 không tính được phép so sánh', 'Vì server gần cảm biến hơn'], a: 0, why: 'Đặt logic ở server giúp thay đổi ngưỡng và chế độ từ web, đồng thời firmware giữ đơn giản và ít lỗi.' },
];

const QUIZ_MAIL = [
  { q: 'Trong bản tin có `"soil":null`. Điều đó nghĩa là gì?', opts: ['Không đo được (ví dụ cảm biến bị rút dây)', 'Đất khô hoàn toàn (0%)', 'Server bị lỗi'], a: 0, why: 'null là không có giá trị. Nó khác 0: nếu gửi số 0 thì server sẽ coi đất khô và bật bơm.' },
  { q: '`"led":1` tương ứng với đèn màu nào?', opts: ['Đỏ (đất khô)', 'Xanh (đủ nước)', 'Vàng (quá ẩm)'], a: 0, why: 'Quy ước: 1 là đỏ, 2 là xanh, 3 là vàng, 0 là tắt.' },
  { q: 'Với topic `btl/tuoicay03/pump/set`, bên nào gửi và bên nào nhận?', opts: ['Server gửi, ESP32 nhận', 'ESP32 gửi, server nhận', 'Trang web gửi, Uno nhận'], a: 0, why: 'set là đặt lệnh, đi từ server xuống ESP32. Topic state là báo cáo đi ngược lên.' },
  { q: 'Vì sao mỗi lệnh bơm có một cmdId?', opts: ['Để biết báo cáo trả về thuộc lệnh nào', 'Để lệnh chạy nhanh hơn', 'Để mã hóa lệnh'], a: 0, why: 'Lệnh và báo cáo đi trên hai topic khác nhau. cmdId giúp ghép chúng lại.' },
  { q: 'Một byte trong gói I²C bị nhiễu và đổi giá trị. Điều gì xảy ra?', opts: ['ESP32 tính lại checksum thấy không khớp và bỏ cả gói', 'ESP32 vẫn dùng gói đó', 'Uno tự sửa byte sai'], a: 0, why: 'Checksum dùng để phát hiện sai lệch. Bỏ một gói không ảnh hưởng vì 2 giây sau có gói mới.' },
  { q: 'Checksum XOR có phát hiện được mọi lỗi không?', opts: ['Không. Hai lỗi cùng lúc có thể triệt tiêu nhau', 'Có, mọi lỗi đều bị phát hiện', 'Không, nó không phát hiện được lỗi nào'], a: 0, why: 'XOR phát hiện mọi lỗi ở một bit. Nhưng nếu hai bit cùng vị trí của hai byte khác nhau cùng đổi thì kết quả XOR không đổi. Các hệ thống cần độ tin cậy cao dùng CRC.' },
];

const CODE_STORY = {
  'uno-nhan': 'Gói lệnh từ ESP32 đến Uno chỉ dài 4 byte. Uno không tin ngay: nó kiểm tra độ dài, kiểm tra byte đầu 0xC1 và checksum. Chỉ khi cả ba đều đúng, lệnh mới được ghi nhận để điều khiển bơm.',
  'esp-gui': 'Cứ 2 giây ESP32 yêu cầu Uno một gói số đo, kiểm tra, rồi ghép thành bản tin JSON gửi vào topic sensor. Số đo không hợp lệ được ghi là null thay vì một số giả.',
  'esp-bom': 'ESP32 nhận lệnh bơm, kiểm tra tính hợp lệ, ra lệnh cho Uno, sau đó đọc lại trạng thái thật của Uno và báo cáo cho server.',
  'esp-wifi': 'Điểm quan trọng nhất của đoạn này: lưu mạng cũ trước khi thử mạng mới, để nếu thất bại vẫn còn đường quay về.',
  'srv-decide': 'Đây là phần xử lý trung tâm. Từ số đo và thiết lập, hàm tính ra công suất bơm và màu đèn.',
  'srv-tick': 'Mỗi giây server kiểm tra xem có lệnh nào chờ quá lâu mà thiết bị vẫn chưa phản hồi.',
  'esp-mat': 'Mất Wi-Fi thì tắt bơm để an toàn. Sau 60 giây thì mở Wi-Fi riêng để có thể cấu hình tại chỗ.',
};

/* Dịch từng dòng code sang tiếng Việt (đúng thứ tự dòng, đúng số dòng) */
const CODE_VI = {
  'uno-nhan': ['Định nghĩa hàm tính checksum: nhận một dãy byte và trả về một số kiểm tra.', 'Bắt đầu với kết quả bằng 0.', 'Duyệt từng byte, kết hợp từng byte vào kết quả bằng phép XOR.', 'Trả về kết quả tìm được.', 'Hết hàm.', '', 'Hàm nhận lệnh. Hàm này tự chạy mỗi khi ESP32 gửi dữ liệu tới Uno.', 'Khai báo 4 ô nhớ (4 byte) để chứa lệnh.', 'Nếu số byte nhận được khác 4...', '...đọc bỏ toàn bộ số byte đó...', '...rồi kết thúc, không xử lý thêm.', 'Hết khối điều kiện.', 'Đọc lần lượt 4 byte nhận được vào 4 ô nhớ.', 'Nếu byte đầu không phải 0xC1, hoặc đèn lớn hơn 3, hoặc checksum sai thì bỏ lệnh này.', 'Lệnh hợp lệ: ghi nhớ công suất bơm được yêu cầu.', 'Ghi nhớ màu đèn được yêu cầu.', 'Bật cờ có lệnh mới để phần chính của chương trình xử lý.', 'Hết hàm.'],
  'esp-gui': ['Hàm gửi một số đo. ESP32 gọi hàm này mỗi 2 giây.', 'Khai báo 11 ô nhớ để chứa gói dữ liệu từ Uno.', 'Yêu cầu Uno gửi gói dữ liệu và ghi nhớ kết quả: giao tiếp được với Uno hay không.', 'Uno được coi là sẵn sàng khi giao tiếp được và độ ẩm là số hợp lệ (không quá 100).', 'Nếu Uno chưa sẵn sàng thì gửi lệnh tắt bơm và tắt đèn để an toàn.', '', 'Mặc định độ ẩm là chuỗi null (không có giá trị).', 'Nếu giao tiếp được với Uno...', '...và số đo hợp lệ thì thay null bằng độ ẩm thật.', 'Hết khối điều kiện.', 'Khai báo vùng nhớ chứa bản tin (tối đa 160 ký tự).', 'Bắt đầu ghép bản tin...', '...theo mẫu JSON: điền độ ẩm và trạng thái kết nối với Uno.', 'Publish bản tin vào topic sensor trên EMQX.', 'Hết hàm.'],
  'esp-bom': ['Hàm xử lý khi nhận lệnh bơm từ server. doc là bản tin JSON đã được đọc ra.', 'Lấy cmdId trong bản tin (nếu thiếu thì để trống).', 'Lấy công suất pwm (nếu thiếu thì lấy -1, tức không hợp lệ).', 'Lấy màu đèn led (nếu thiếu thì lấy -1).', 'Nếu thiếu cmdId, hoặc công suất ngoài khoảng 0 đến 100, hoặc đèn ngoài khoảng 0 đến 3 thì bỏ qua lệnh.', 'So cmdId với lệnh trước. Nếu khác thì đây là lệnh mới.', 'Ra lệnh cho Uno ngay: nếu Uno sẵn sàng thì dùng công suất và đèn của lệnh, nếu không thì tắt hết.', 'Nếu là lệnh mới thì cần báo cáo kết quả, nên...', '...ghi nhớ cmdId...', '...ghi nhớ công suất...', '...bật cờ còn một báo cáo chưa gửi...', '...và hẹn 0,25 giây sau sẽ kiểm tra lại Uno.', 'Hết khối điều kiện.', 'Hết hàm.', '', 'Hàm gửi báo cáo, chạy liên tục ở vòng lặp chính.', 'Nếu không có báo cáo nào cần gửi, hoặc chưa tới giờ hẹn thì thoát ngay.', 'Khai báo 11 ô nhớ.', 'Đọc lại Uno. Nếu công suất bơm thực tế khớp với lệnh (lệch tối đa 1%) thì...', '...báo cho server: ok.', '...và xóa cờ còn báo cáo chưa gửi.', 'Hết khối điều kiện.', 'Hết hàm.'],
  'esp-wifi': ['Hàm xử lý yêu cầu đổi Wi-Fi.', 'Không có yêu cầu nào thì thoát.', 'Có yêu cầu: xóa cờ để không xử lý hai lần.', 'Tắt bơm để an toàn.', 'Ghi nhớ tên mạng cũ.', 'Ghi nhớ mật khẩu mạng cũ.', 'Thử vào mạng mới (tối đa 20 giây). Kết quả đúng hoặc sai lưu vào biến ok.', 'Nếu thất bại và có mạng cũ để quay về...', '...thì nối lại mạng cũ.', 'Hết khối điều kiện.', 'Ghi kết quả để báo cho server.', 'Đánh dấu còn kết quả chưa gửi (đợi nối MQTT xong sẽ gửi).', 'Xóa mật khẩu Wi-Fi mới khỏi bộ nhớ, không giữ lâu hơn cần thiết.', 'Hết hàm.'],
  'srv-decide': ['Hàm quyết định: dựa vào số đo và thiết lập để tính công suất bơm và màu đèn.', 'Lấy thời điểm hiện tại.', 'Lấy số đo mới nhất.', 'Nếu chưa có số đo nào thì công suất bằng 0 và đèn tắt.', 'Lấy các thiết lập: ngưỡng thấp, ngưỡng cao, chế độ, công suất tự động.', 'Chọn màu đèn: nếu chưa có số đo tin cậy thì tắt; dưới ngưỡng thấp thì đỏ (1); trên ngưỡng cao thì vàng (3); còn lại xanh (2).', '', 'Nếu số đo không tin cậy, hoặc Uno báo đang giới hạn, hoặc bơm đã chạy...', '...từ 45 giây trở lên thì tắt bơm và cho nghỉ 60 giây.', '', 'Tính công suất mong muốn: chế độ Tự động thì chỉ bơm khi đèn đỏ; chế độ Thủ công thì lấy công suất admin chọn.', 'Nếu công suất mong muốn bằng 0 mà bơm đang chạy thì tắt bơm.', 'Nếu mọi điều kiện an toàn đều thỏa (có số đo, Uno không giới hạn, đã hết thời gian nghỉ) và cần bơm thì...', '...ghi lại thời điểm bắt đầu chạy (chỉ ghi lần đầu)...', '...và đặt công suất bơm mục tiêu.', 'Hết khối điều kiện.', 'Trả về công suất và màu đèn. Server sẽ gửi chúng xuống ESP32.', 'Hết hàm.'],
  'srv-tick': ['Hàm kiểm tra định kỳ, server gọi mỗi 1 giây.', 'Lấy thời điểm hiện tại.', 'Nếu có lệnh bơm đang ở trạng thái chờ và đã chờ từ 5 giây trở lên...', '...thì kết thúc lệnh với trạng thái timeout và ghi lý do quá 5 giây không có phản hồi.', 'Hết khối điều kiện.', 'Tương tự với yêu cầu đổi Wi-Fi, nhưng thời hạn là 90 giây: nếu quá hạn thì...', '...đổi trạng thái thành timeout...', '...và ghi lý do.', 'Hết khối điều kiện.', 'Hết hàm.'],
  'esp-mat': ['Nếu Wi-Fi đang không kết nối được...', '...tắt bơm ngay.', 'Nếu đây là lần đầu phát hiện mất mạng...', '...đánh dấu đã mất mạng...', '...ghi lại thời điểm mất mạng...', '...đóng kết nối cũ để lần sau nối lại từ đầu.', 'Hết khối điều kiện.', 'Nếu mất mạng đã từ 60 giây trở lên...', '...mở Wi-Fi riêng TuoiCay-ESP32 để cấu hình tại chỗ (tối đa 5 phút)...', '...hết 5 phút thì tính lại thời điểm để thử lại mạng cũ.', 'Hết khối điều kiện.', 'Nghỉ 0,1 giây.', 'Kết thúc vòng lặp lần này, chưa thực hiện các việc cần mạng.', 'Hết khối điều kiện.'],
};

const QUIZ_CODE = {
  'uno-nhan': [
    { q: 'Lệnh nhận được có checksum sai. Uno làm gì?', opts: ['Bỏ lệnh đó, bơm giữ nguyên trạng thái', 'Vẫn chạy bơm theo lệnh', 'Tự sửa số cho đúng'], a: 0, why: 'Dòng 14 có điều kiện checksum sai thì thoát ngay, không thay đổi bơm.' },
    { q: 'Vì sao Uno yêu cầu byte đầu phải là 0xC1?', opts: ['Để chắc đây đúng là gói lệnh bơm, không phải dữ liệu nhiễu', 'Để lệnh chạy nhanh hơn', 'Để mã hóa lệnh'], a: 0, why: '0xC1 là byte nhận dạng của gói lệnh. Gói không có byte nhận dạng đúng thì bị bỏ.' },
  ],
  'esp-gui': [
    { q: 'Cảm biến bị rút dây. ESP32 gửi độ ẩm là gì?', opts: ['null', '0', '100'], a: 0, why: 'Dòng 7 đặt mặc định là null và chỉ đổi thành số thật khi số đo hợp lệ.' },
    { q: 'Hàm này được gọi với chu kỳ bao lâu?', opts: ['2 giây', '1 phút', 'Chỉ khi có người bấm'], a: 0, why: 'Server coi thiết bị offline nếu 7 giây không có số mới, nên chu kỳ 2 giây là hợp lý.' },
  ],
  'esp-bom': [
    { q: 'Vì sao ESP32 đọc lại Uno sau 0,25 giây rồi mới báo ok?', opts: ['Để chắc bơm đã chạy thật, không chỉ dựa vào lệnh đã gửi', 'Để chờ server trả lời', 'Để tiết kiệm điện'], a: 0, why: 'Báo cáo phải dựa trên trạng thái thật: công suất thực tế của Uno phải khớp với lệnh.' },
    { q: 'Server gửi lại cùng cmdId mỗi 3 giây. ESP32 có báo cáo lại mỗi lần không?', opts: ['Không, chỉ lệnh mới (cmdId mới) mới báo cáo', 'Có, mỗi lần nhận đều báo', 'Chỉ báo khi có lỗi'], a: 0, why: 'Biến isNew ở dòng 6 phân biệt lệnh mới và lệnh nhắc lại.' },
  ],
  'esp-wifi': [
    { q: 'Mạng mới sai mật khẩu. ESP32 làm gì?', opts: ['Nối lại mạng cũ rồi báo thất bại', 'Đứng yên chờ', 'Tự thử mật khẩu khác'], a: 0, why: 'Dòng 8 và 9: khi thất bại, ESP32 nối lại mạng cũ đã lưu ở dòng 5 và 6.' },
    { q: 'Dòng memset ở cuối dùng để làm gì?', opts: ['Xóa mật khẩu Wi-Fi mới khỏi bộ nhớ', 'Tăng tốc độ Wi-Fi', 'Lưu mật khẩu vào cơ sở dữ liệu'], a: 0, why: 'Mật khẩu chỉ cần trong lúc thử nối. Dùng xong thì xóa để giảm rủi ro lộ.' },
  ],
  'srv-decide': [
    { q: 'Chế độ Tự động, độ ẩm 25%, ngưỡng thấp 30%. Đèn nào sáng?', opts: ['Đỏ', 'Xanh', 'Vàng'], a: 0, why: '25 nhỏ hơn 30 nên led bằng 1 (đỏ), và vì đèn đỏ nên server bật bơm.' },
    { q: 'Bơm chạy liên tục tới 45 giây. Server làm gì?', opts: ['Tắt bơm và cho nghỉ 60 giây', 'Cho chạy tiếp', 'Tắt toàn bộ hệ thống'], a: 0, why: 'MAX_RUN_MS là 45 giây. Sau đó nghỉ 60 giây để nước thấm xuống đất.' },
  ],
  'srv-tick': [
    { q: 'Lệnh bơm đã chờ 6 giây mà chưa có báo cáo. Trạng thái là gì?', opts: ['timeout', 'confirmed', 'pending mãi mãi'], a: 0, why: 'Vượt 5 giây thì hàm tick đổi sang timeout và web báo lỗi.' },
    { q: 'Hàm tick chạy với chu kỳ bao lâu?', opts: ['1 giây', '1 phút', 'Khi có người bấm'], a: 0, why: 'Chạy mỗi giây nên lỗi được phát hiện chậm nhất 1 giây sau khi quá hạn.' },
  ],
  'esp-mat': [
    { q: 'Mất Wi-Fi 30 giây. ESP32 làm gì?', opts: ['Tắt bơm và tiếp tục thử nối lại', 'Mở Wi-Fi riêng ngay', 'Bật bơm tối đa'], a: 0, why: 'Chưa tới 60 giây nên chưa mở Wi-Fi riêng. Bơm đã được tắt ngay từ giây đầu.' },
    { q: 'Wi-Fi riêng TuoiCay-ESP32 mở sau bao lâu kể từ lúc mất mạng?', opts: ['60 giây', '5 giây', '1 giờ'], a: 0, why: 'WIFI_LOST_AP_MS bằng 60 giây. Mất mạng ngắn thì tự nối lại, mất lâu mới cần người cấu hình.' },
  ],
};

/* Nhiệm vụ trong phòng thử nghiệm. check(S) đọc trạng thái của mô phỏng */
const MISSIONS = [
  { id: 'm-pump', xp: 30, title: 'Chạy bơm và nhận xác nhận từ thiết bị', hint: 'Ở khung Trang web, bấm Chạy bơm. Đợi vài giây rồi quan sát thông báo xác nhận màu xanh.', check: (S) => S.db.cmds.some((c) => c.pwm > 0 && c.status === 'confirmed') },
  { id: 'm-timeout', xp: 30, title: 'Tạo tình huống lệnh bơm quá hạn 5 giây', hint: 'Bấm ESP32 không trả lời lệnh, rồi bấm Chạy bơm. Chọn tốc độ ×5 cho nhanh. Web báo lỗi vì server chờ báo cáo mà không nhận được.', check: (S) => S.db.cmds.some((c) => c.status === 'timeout') },
  { id: 'm-maxrun', xp: 30, title: 'Để bơm chạy liên tục tới khi server tự cắt', hint: 'Tắt chế độ ESP32 không trả lời, bấm Chạy bơm, chọn ×10 và đợi khoảng 45 giây đồng hồ ảo. Server tự tắt bơm để nước kịp thấm.', check: (S) => !!S.flags.maxRun },
  { id: 'm-auto', xp: 30, title: 'Cho hệ thống tự tưới', hint: 'Bấm Tự động, rồi kéo thanh Độ ẩm đất thật xuống dưới ngưỡng thấp (30%). Không ai bấm bơm nhưng bơm vẫn chạy.', check: (S) => S.db.cmds.some((c) => c.source === 'auto' && c.pwm > 0 && c.status === 'confirmed') },
  { id: 'm-null', xp: 20, title: 'Rút dây cảm biến và quan sát phản ứng của hệ thống', hint: 'Chọn ô Rút dây cảm biến. Số đo trên web chuyển sang trạng thái lỗi và bơm bị tắt. Hệ thống không tạo ra số đo giả.', check: (S) => !!S.flags.nullSeen },
  { id: 'm-user', xp: 20, title: 'Đăng nhập bằng user và bị từ chối thao tác', hint: 'Ở khung Trang web, chọn vai trò user (chỉ xem), rồi thử bấm các nút điều khiển. Các nút bị khóa.', check: (S) => !!S.flags.forbidden || S.role === 'user' },
  { id: 'm-ap', xp: 30, title: 'Cắt Wi-Fi cho tới khi ESP32 phát Wi-Fi riêng', hint: 'Bấm Mất Wi-Fi, chọn ×10 và đợi khoảng 1 phút đồng hồ ảo. Quan sát khối ESP32 và nhật ký.', check: (S) => !!S.flags.apSeen },
  { id: 'm-recover', xp: 20, title: 'Khôi phục Wi-Fi và quan sát hệ thống tự hồi phục', hint: 'Sau khi mất Wi-Fi, bấm Có Wi-Fi lại. Không cần thao tác gì thêm, trang web tự chuyển về online.', check: (S) => !!S.flags.recovered },
  { id: 'm-wbad', xp: 30, title: 'Đổi sang Wi-Fi sai và quan sát thiết bị quay về mạng cũ', hint: 'Bấm Đổi sang Wi-Fi sai (thiết bị phải đang online). Đợi khoảng 25 giây đồng hồ ảo.', check: (S) => S.db.wifi.some((w) => w.status === 'failed') },
  { id: 'm-wgood', xp: 20, title: 'Đổi sang Wi-Fi đúng', hint: 'Bấm Đổi sang Wi-Fi đúng. Xem tên mạng trong bảng wifi_requests của cơ sở dữ liệu.', check: (S) => S.db.wifi.some((w) => w.status === 'ok') },
  { id: 'm-broker', xp: 20, title: 'Cho EMQX ngừng rồi tự nối lại', hint: 'Bấm EMQX dừng 20 s và theo dõi nhật ký: ESP32 và server tự nối lại khi broker hoạt động trở lại.', check: (S) => !!S.flags.brokerBack },
];
