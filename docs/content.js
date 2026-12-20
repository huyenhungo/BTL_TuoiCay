/* Nội dung dạy học: từ điển, câu chuyện, đố vui, nhiệm vụ, dịch code từng dòng. */

const GLOSSARY = [
  { id: 'mqtt', names: ['MQTT'], title: 'MQTT', what: 'Cách để các thiết bị gửi tin nhắn ngắn cho nhau qua Internet. Nó rất nhẹ nên chạy được cả trên chip nhỏ như ESP32.', here: 'ESP32 gửi số đo lên và nhận lệnh bơm về đều bằng MQTT.' },
  { id: 'broker', names: ['broker', 'trạm chuyển tin'], title: 'Broker (trạm chuyển tin)', what: 'Chương trình đứng giữa: nhận tin từ người gửi rồi chuyển cho những ai đã đăng ký nhận. Người gửi và người nhận không cần biết nhau.', here: 'Dự án dùng dịch vụ EMQX làm broker.' },
  { id: 'emqx', names: ['EMQX'], title: 'EMQX', what: 'Tên một dịch vụ broker MQTT chạy sẵn trên mạng, mình chỉ việc thuê.', here: 'Nhóm dùng gói miễn phí EMQX Cloud Serverless.' },
  { id: 'topic', names: ['topic'], title: 'Topic (hộp thư)', what: 'Tên của một "hộp thư" trên broker. Tin gửi vào hộp nào thì chỉ những ai đăng ký hộp đó mới nhận.', here: 'btl/tuoicay03/sensor là hộp thư chứa số đo. btl/tuoicay03/pump/set là hộp thư chứa lệnh bơm.' },
  { id: 'publish', names: ['publish', 'PUBLISH'], title: 'Publish (gửi tin)', what: 'Bỏ một tin vào một topic.', here: 'ESP32 publish số đo vào topic sensor mỗi 2 giây.' },
  { id: 'subscribe', names: ['subscribe', 'đăng ký nhận'], title: 'Subscribe (đăng ký nhận)', what: 'Nói với broker: "có tin ở topic này thì chuyển cho tôi".', here: 'Server subscribe topic sensor nên số đo tới là có ngay.' },
  { id: 'json', names: ['JSON'], title: 'JSON', what: 'Cách viết dữ liệu thành chữ có tên rõ ràng. {"soil":42} nghĩa là "độ ẩm đất: 42". Người và máy đều đọc được.', here: 'Mọi tin MQTT trong dự án đều viết dạng JSON.' },
  { id: 'tls', names: ['TLS'], title: 'TLS (mã hoá đường truyền)', what: 'Khoá mã hoá cho đường truyền: có ai nghe lén trên mạng cũng chỉ thấy chuỗi ký tự lộn xộn. Địa chỉ web bắt đầu bằng https cũng dùng TLS.', here: 'ESP32 và server nối EMQX qua cổng 8883, cổng dành riêng cho MQTT có TLS.' },
  { id: 'i2c', names: ['I²C', 'I2C'], title: 'I²C', what: 'Cách hai chip nói chuyện với nhau qua 2 sợi dây. Một chip làm chủ (hỏi), chip kia làm phụ (trả lời).', here: 'ESP32 là chủ, Arduino Uno là phụ có địa chỉ số 7. Dữ liệu đi qua I²C là các byte, không phải chữ JSON.' },
  { id: 'byte', names: ['byte'], title: 'Byte', what: 'Đơn vị nhỏ của dữ liệu máy tính. Một byte chứa một số từ 0 đến 255.', here: 'Gói số đo Uno gửi cho ESP32 dài đúng 11 byte.' },
  { id: 'checksum', names: ['checksum'], title: 'Checksum (mã kiểm tra)', what: 'Một con số tạo ra từ các byte còn lại. Bên nhận tự tính lại, nếu khác nghĩa là dữ liệu bị nhiễu giữa đường.', here: 'Byte cuối của mỗi gói I²C là checksum. Sai thì gói bị bỏ.' },
  { id: 'pwm', names: ['PWM'], title: 'PWM (điều chỉnh công suất)', what: 'Cách chỉnh công suất bằng cách bật tắt thật nhanh. Bật 80% thời gian thì bơm chạy mạnh 80%.', here: 'Uno điều khiển bơm bằng PWM qua chân D5.' },
  { id: 'adc', names: ['ADC'], title: 'ADC (đổi tín hiệu thành số)', what: 'Bộ đổi tín hiệu điện thành một con số từ 0 đến 1023.', here: 'Cảm biến đất trả số ADC: đất khô số lớn (khoảng 950), đất ướt số nhỏ (khoảng 300).' },
  { id: 'esp32', names: ['ESP32'], title: 'ESP32', what: 'Một chip nhỏ có sẵn Wi-Fi, dùng để đưa thiết bị lên mạng.', here: 'Trong dự án nó là người đưa thư. Nó không tự quyết định tưới.' },
  { id: 'uno', names: ['Arduino Uno', 'Uno'], title: 'Arduino Uno', what: 'Một bo mạch nhỏ có nhiều chân để nối cảm biến, bơm, đèn.', here: 'Uno đọc cảm biến và điều khiển bơm trực tiếp.' },
  { id: 'server', names: ['server', 'máy chủ'], title: 'Server (máy chủ)', what: 'Một máy tính hoặc chương trình chạy liên tục để phục vụ các máy khác.', here: 'Server của nhóm viết bằng Node.js, chạy trên laptop. Mọi quyết định tưới nằm ở đây.' },
  { id: 'nodejs', names: ['Node.js'], title: 'Node.js', what: 'Công cụ để chạy chương trình viết bằng JavaScript bên ngoài trình duyệt.', here: 'Server của nhóm chạy bằng Node.js.' },
  { id: 'database', names: ['database', 'cơ sở dữ liệu'], title: 'Database (cơ sở dữ liệu)', what: 'Nơi lưu dữ liệu lâu dài, giống cuốn sổ có nhiều bảng. Tắt máy đi bật lại, dữ liệu vẫn còn.', here: 'Số đo, lệnh bơm, tài khoản đều lưu trong Supabase.' },
  { id: 'supabase', names: ['Supabase'], title: 'Supabase', what: 'Dịch vụ cho thuê database PostgreSQL trên mạng.', here: 'Nhóm dùng gói miễn phí.' },
  { id: 'sql', names: ['SQL'], title: 'SQL', what: 'Ngôn ngữ để ra lệnh cho database: thêm dòng, tìm dòng, tính toán trên dữ liệu.', here: 'Server dùng SQL để lưu số đo và tính thấp nhất, cao nhất, trung bình.' },
  { id: 'api', names: ['API'], title: 'API', what: 'Danh sách các "cửa sổ giao dịch" mà server mở ra để trang web hỏi hoặc ra lệnh.', here: 'Ví dụ trang web gọi PUT /api/pump để bật bơm.' },
  { id: 'sse', names: ['SSE'], title: 'SSE (server đẩy tin xuống)', what: 'Cách để server chủ động đẩy tin mới xuống trình duyệt, nên trang không cần tải lại.', here: 'Nhờ SSE, số đo mới hiện lên web trong chưa đầy 2 giây.' },
  { id: 'cookie', names: ['cookie'], title: 'Cookie', what: 'Mẩu thông tin nhỏ trình duyệt giữ lại sau khi bạn đăng nhập, giống tấm vé để server nhận ra bạn ở những lần sau.', here: 'Cookie của dự án có thuộc tính HttpOnly: mã JavaScript trong trang không đọc trộm được.' },
  { id: 'hash', names: ['băm', 'scrypt'], title: 'Băm mật khẩu', what: 'Biến mật khẩu thành một chuỗi lộn xộn và không thể đổi ngược lại. Database chỉ giữ chuỗi này, nên lộ database cũng không lộ mật khẩu.', here: 'Dự án băm bằng thuật toán scrypt.' },
  { id: 'cmdid', names: ['cmdId'], title: 'cmdId (số phiếu của lệnh)', what: 'Mã số riêng của mỗi lệnh, như số phiếu gửi hàng. Nhờ nó biết tin trả lời này ứng với lệnh nào.', here: 'Server gửi lệnh kèm cmdId. ESP32 báo lại đúng cmdId đó.' },
  { id: 'timeout', names: ['timeout'], title: 'Timeout (quá hạn)', what: 'Chờ hết thời gian cho phép mà vẫn chưa có trả lời thì coi như thất bại.', here: 'Lệnh bơm chờ tối đa 5 giây, đổi Wi-Fi chờ tối đa 90 giây.' },
  { id: 'qos', names: ['QoS'], title: 'QoS (mức đảm bảo giao tin)', what: 'QoS 0: gửi một lần, mất thì thôi. QoS 1: gửi lại cho tới khi bên nhận xác nhận.', here: 'Số đo dùng QoS 0 vì 2 giây sau đã có số mới. Yêu cầu đổi Wi-Fi dùng QoS 1.' },
  { id: 'retained', names: ['retained'], title: 'Retained (giữ lại)', what: 'Broker giữ lại tin cuối cùng của topic đó, ai vào sau cũng nhận được ngay.', here: 'Trạng thái online hoặc offline được giữ lại, nên server vừa bật lên đã biết ngay thiết bị đang sao.' },
  { id: 'lastwill', names: ['Last Will'], title: 'Last Will (lời dặn trước)', what: 'Lời nhắn ESP32 dặn broker từ lúc mới nối: "nếu tôi mất liên lạc đột ngột thì báo giùm là tôi offline".', here: 'Nhờ vậy dù ESP32 bị rút điện, web vẫn biết nó offline sau khoảng 22 giây.' },
  { id: 'firmware', names: ['firmware'], title: 'Firmware', what: 'Chương trình nằm sẵn trong chip, chạy ngay khi cấp điện.', here: 'File .ino bạn nạp bằng Arduino IDE là firmware.' },
  { id: 'ssid', names: ['SSID'], title: 'SSID', what: 'Tên mạng Wi-Fi, cái tên bạn thấy trong danh sách Wi-Fi của điện thoại.', here: 'Khi đổi Wi-Fi, server gửi SSID và mật khẩu mạng mới cho ESP32.' },
  { id: 'ntp', names: ['NTP'], title: 'NTP', what: 'Cách chip hỏi giờ chính xác trên Internet.', here: 'TLS cần biết giờ đúng để kiểm tra chứng chỉ, nên ESP32 hỏi NTP trước khi nối EMQX.' },
  { id: 'null', names: ['null'], title: 'null', what: '"Không có giá trị". Khác với số 0: độ ẩm 0% là đất khô, còn null là không đo được.', here: 'Cảm biến rút dây thì độ ẩm gửi lên là null, để không ai tin nhầm một số giả.' },
  { id: 'pending', names: ['pending'], title: 'pending (đang chờ)', what: 'Trạng thái lệnh đã gửi đi nhưng chưa có trả lời.', here: 'Lệnh bơm chuyển từ pending sang confirmed (đã xác nhận), failed (thiết bị báo lỗi) hoặc timeout (quá hạn).' },
];

const NICK = {
  sensors: { nick: 'Đất, cây và bơm', job: 'Phần cứng thật ngoài vườn: cảm biến đo độ ẩm đất, cảm biến nhiệt độ, chiếc bơm nước và 3 bóng đèn (đỏ, xanh, vàng).', extra: 'Chúng không thông minh: chỉ đo và chạy theo lệnh.', dont: 'Không tự quyết định gì.' },
  uno: { nick: 'Người đo đạc và giữ bơm', job: 'Đọc cảm biến mỗi 2 giây, bỏ những số đo hỏng, và điều khiển bơm cùng đèn.', extra: 'Tự bảo vệ: 8 giây không nghe lệnh là tắt bơm, bơm chạy quá 60 giây cũng tự cắt. Cả hai việc này không cần mạng.', dont: 'Không nối mạng và không quyết định khi nào tưới.' },
  esp: { nick: 'Người đưa thư', job: 'Nối Uno với Internet: lấy số đo từ Uno gửi lên, nhận lệnh từ server chuyển xuống cho Uno.', extra: 'Mất Wi-Fi thì tắt bơm và tự thử nối lại. Mất lâu thì tự phát Wi-Fi riêng để cấu hình tại chỗ.', dont: 'Không tự quyết định tưới. Chỉ làm theo lệnh.' },
  mqtt: { nick: 'Bưu điện', job: 'Nhận thư từ người gửi, chuyển cho ai đã đăng ký nhận. ESP32 và server không cần biết nhau.', extra: 'Giữ cả trạng thái online hoặc offline của thiết bị.', dont: 'Không lưu thư lâu dài và không tính toán gì.' },
  srv: { nick: 'Bộ não', job: 'Quyết định mọi thứ: chế độ Thủ công hay Tự động, ngưỡng, khi nào bơm. Kiểm tra đăng nhập và quyền.', extra: 'Gửi lệnh kèm số phiếu rồi chờ báo cáo, quá 5 giây im lặng thì báo lỗi.', dont: 'Không đọc cảm biến trực tiếp. Mọi thứ nó biết đều do thư gửi tới.' },
  db: { nick: 'Cuốn sổ', job: 'Lưu lâu dài: số đo, lệnh bơm, yêu cầu đổi Wi-Fi, tài khoản (mật khẩu đã được băm).', extra: 'Nhờ có sổ mà xem được thống kê 24 giờ hay 7 ngày.', dont: 'Không tự làm gì. Chỉ ghi và trả lời khi server hỏi.' },
  web: { nick: 'Màn hình', job: 'Hiện số đo, nút điều khiển, biểu đồ thống kê. Admin được điều khiển, user chỉ được xem.', extra: 'Số mới tự hiện lên, không cần tải lại trang.', dont: 'Không nói chuyện trực tiếp với ESP32. Mọi thứ đều đi qua server.' },
};

const FLOW_META = {
  do: { title: 'Một số đo đi lên web', summary: 'Cứ 2 giây, cậu đo đạc đo một lần. Hãy xem số đo ấy đi qua những ai để hiện lên màn hình của bạn.' },
  bom: { title: 'Bấm nút, bơm chạy', summary: 'Bạn bấm chạy bơm trên web. Lệnh đi xuống tận chiếc bơm, và tin "đã chạy rồi" phải quay ngược về trong 5 giây.' },
  auto: { title: 'Hệ thống tự tưới', summary: 'Không ai bấm gì: server tự so độ ẩm với hai ngưỡng rồi ra lệnh. Xem các chốt an toàn ở từng bước.' },
  wifi: { title: 'Đổi Wi-Fi từ xa', summary: 'Đổi Wi-Fi cho thiết bị đang ở ngoài vườn. Nếu đổi sai thì thiết bị tự quay về mạng cũ, không bị mất.' },
  mat: { title: 'Khi mạng hỏng', summary: 'Wi-Fi mất, bưu điện mất, thiết bị bị rút điện. Hệ thống xoay xở thế nào?' },
  dangnhap: { title: 'Đăng nhập: ai được làm gì', summary: 'Vì sao mật khẩu không bao giờ nằm trong sổ, và vì sao user bấm bơm sẽ bị từ chối.' },
  thongke: { title: 'Xem thống kê', summary: 'Từ hàng nghìn số đo thành vài dòng thấp nhất, cao nhất, trung bình và một biểu đồ.' },
};

/* Mỗi bước: [tên ngắn dễ hiểu, câu giải thích] theo đúng thứ tự trong FLOWS */
const SIMPLE = {
  do: [
    ['Cậu đo đạc đọc cảm biến', 'Uno đo độ ẩm đất và nhiệt độ mỗi 2 giây. Nếu số đo vô lý (ví dụ dây bị rút), Uno đánh dấu "đo hỏng" chứ không đưa một số bậy đi tiếp.'],
    ['ESP32 hỏi Uno: có số mới chưa?', 'ESP32 hỏi Uno qua 2 sợi dây I²C: "Cho tôi 11 byte dữ liệu mới nhất."'],
    ['Uno trả lời bằng 11 byte', 'Uno đưa lại một gói đúng 11 byte, byte cuối là mã kiểm tra checksum. ESP32 tự tính lại, nếu không khớp thì vứt cả gói.'],
    ['ESP32 viết thành thư JSON', 'ESP32 đổi các byte khó đọc thành một dòng chữ có tên rõ ràng như {"soil":42}. Giá trị hỏng được ghi là null (không có) thay vì một số giả.'],
    ['ESP32 bỏ thư vào hộp thư sensor', 'ESP32 publish lá thư vào topic btl/tuoicay03/sensor trên EMQX, qua đường truyền mã hoá TLS.'],
    ['EMQX chuyển thư cho server', 'Server đã subscribe topic sensor từ trước, nên EMQX chuyển thư tới ngay.'],
    ['Server kiểm tra thư', 'Server kiểm tra từng ô: độ ẩm có nằm trong 0 đến 100 không? Thư sai thì bỏ. Quá 7 giây không có thư mới thì server coi thiết bị là offline.'],
    ['Server ghi vào sổ (database)', 'Server ghi số đo kèm tên thiết bị và giờ vào Supabase. Chỉ ghi mỗi 30 giây, hoặc ngay khi công suất bơm đổi, để sổ không phình to.'],
    ['Số mới hiện lên web', 'Server đẩy số mới xuống trình duyệt bằng SSE. Trang tự đổi số trong chưa đầy 2 giây, bạn không phải bấm tải lại.'],
  ],
  bom: [
    ['Admin bấm "Chạy bơm"', 'Trình duyệt gửi yêu cầu PUT /api/pump cho server, kèm cookie để server biết ai đang bấm.'],
    ['Server kiểm tra có được phép không', 'Chưa đăng nhập: bị từ chối (lỗi 401). Không phải admin: bị cấm (lỗi 403). Đang ở chế độ Tự động hoặc bơm đang nghỉ: bị từ chối (lỗi 409).'],
    ['Server ghi lệnh vào sổ', 'Lệnh được ghi với trạng thái pending (đang chờ), kèm ai bấm và bấm lúc nào.'],
    ['Server gửi lệnh kèm số phiếu cmdId', 'Server publish lệnh vào topic pump/set. Từ giây này nó bắt đầu đếm 5 giây chờ trả lời.'],
    ['EMQX chuyển lệnh cho ESP32', 'ESP32 đã subscribe topic pump/set nên nhận được ngay.'],
    ['ESP32 ra lệnh cho Uno', 'ESP32 đổi 80% thành số 204 (thang 0 đến 255) rồi ghi 4 byte cho Uno. Uno kiểm tra checksum rồi mới chạy bơm.'],
    ['ESP32 kiểm chứng lại', 'Sau 0,25 giây ESP32 hỏi lại Uno: "bơm đang chạy bao nhiêu thật?". Nó không tin mù quáng vào lệnh của chính mình.'],
    ['ESP32 báo cáo cho server', 'ESP32 publish vào topic pump/state: đúng cmdId đó, công suất, và ok là true. Nếu Uno không làm theo thì ok là false kèm lý do.'],
    ['EMQX chuyển báo cáo về server', 'Server khớp báo cáo với lệnh nhờ cmdId.'],
    ['Server cập nhật sổ: confirmed', 'Trạng thái lệnh đổi từ pending thành confirmed (đã xác nhận).'],
    ['Web hiện "Thiết bị đã xác nhận"', 'Admin thấy dòng xanh xác nhận. Đây là lý do hệ thống cần phản hồi: bấm xong là biết bơm có chạy thật hay không.'],
    ['Nhánh lỗi: quá 5 giây im lặng', 'Nếu 5 giây trôi qua mà không có báo cáo, server đổi trạng thái thành timeout và web báo lỗi đỏ. Admin biết ngay có vấn đề, khỏi phải đoán.'],
  ],
  auto: [
    ['Server so độ ẩm với 2 ngưỡng', 'Thấp hơn ngưỡng thấp: đất khô, đèn đỏ, bật bơm. Giữa hai ngưỡng: đủ nước, đèn xanh. Cao hơn ngưỡng cao: quá ẩm, đèn vàng.'],
    ['Server tự đặt giới hạn an toàn', 'Bơm chạy tối đa 45 giây rồi nghỉ 60 giây cho nước ngấm xuống đất. Số đo hỏng thì dừng bơm.'],
    ['Server gửi lệnh', 'Gửi khi có thay đổi. Nếu không đổi, cứ 3 giây gửi lại cùng cmdId như tín hiệu "tôi vẫn còn đây".'],
    ['EMQX chuyển cho ESP32', 'Giống bơm thủ công: ESP32 chỉ làm theo.'],
    ['ESP32 ghi lệnh cho Uno', 'Ghi gói 4 byte qua I²C.'],
    ['Uno tự bảo vệ', 'Nếu 8 giây không nhận lệnh mới (mạng hoặc server hỏng), Uno tự tắt bơm. Bơm chạy quá 60 giây Uno cũng tự cắt. Đây là chốt an toàn cuối cùng, không cần mạng.'],
    ['ESP32 báo kết quả', 'Báo qua EMQX về server, server ghi vào sổ.'],
  ],
  wifi: [
    ['Admin nhập Wi-Fi mới', 'Trang web gửi tên mạng và mật khẩu cho server. Chỉ admin được làm việc này.'],
    ['Server kiểm tra', 'Thiết bị phải đang online, và mỗi lần chỉ được một yêu cầu. Mật khẩu Wi-Fi không bao giờ được ghi vào sổ.'],
    ['Server ghi yêu cầu vào sổ', 'Chỉ ghi tên mạng và trạng thái pending.'],
    ['Server gửi yêu cầu cho ESP32', 'Qua topic wifi/set, dùng QoS 1 để chắc chắn tới nơi.'],
    ['EMQX chuyển cho ESP32', 'ESP32 chỉ ghi nhớ yêu cầu. Việc đổi mạng để vòng lặp chính làm, tránh bị treo.'],
    ['ESP32 tắt bơm rồi thử mạng mới', 'Tắt bơm cho an toàn. Ghi nhớ mạng cũ. Thử vào mạng mới tối đa 20 giây.'],
    ['Nhánh lỗi: quay về mạng cũ', 'Nếu vào mạng mới thất bại (sai mật khẩu chẳng hạn), ESP32 nối lại mạng cũ. Nhờ vậy gõ sai mật khẩu không làm thiết bị "mất tích".'],
    ['ESP32 báo kết quả', 'Gửi hai lần cho chắc, rồi xoá mật khẩu Wi-Fi khỏi bộ nhớ.'],
    ['Server cập nhật sổ', 'Ghi ok hoặc failed.'],
    ['Web hiện kết quả', 'Đổi thành công, hoặc thất bại và thiết bị đã quay về mạng cũ.'],
    ['Nhánh lỗi: quá 90 giây', 'Nếu không có kết quả, server đánh dấu timeout để trang web không phải chờ mãi.'],
  ],
  mat: [
    ['Mất Wi-Fi: tắt bơm', 'Không có mạng nghĩa là không ai giám sát, nên ESP32 tắt bơm ngay rồi tự thử nối lại.'],
    ['Quá 60 giây: ESP32 phát Wi-Fi riêng', 'ESP32 tự phát một mạng tên TuoiCay-ESP32. Bạn nối điện thoại vào đó và chọn Wi-Fi mới ngay tại chỗ, không cần Internet.'],
    ['Hết 5 phút: thử lại mạng cũ', 'Không ai cấu hình thì ESP32 tắt Wi-Fi riêng và thử lại mạng đã lưu.'],
    ['Mất EMQX: thử nối lại mỗi 5 giây', 'Có Wi-Fi mà không nối được broker thì ESP32 vẫn kiên nhẫn thử lại.'],
    ['EMQX báo offline thay ESP32', 'ESP32 chết đột ngột nên không kịp nói gì. Broker thấy im lặng khoảng 22 giây thì gửi lời nhắn Last Will đã dặn trước: offline.'],
    ['Web hiện offline', 'Trang web đổi huy hiệu sang offline, vẫn giữ số đo cuối cùng và ghi rõ đó là số cũ.'],
    ['ESP32 nối lại và báo online', 'Mạng trở lại thì mọi thứ tự bình thường, không cần ai can thiệp.'],
  ],
  dangnhap: [
    ['Bạn gõ tên và mật khẩu', 'Gửi cho server qua yêu cầu POST /api/login.'],
    ['Server tìm tài khoản trong sổ', 'Lấy ra bản băm của mật khẩu, không phải mật khẩu thật.'],
    ['Sổ trả bản băm và vai trò', 'Vai trò là admin hoặc user.'],
    ['Server so khớp', 'Băm mật khẩu bạn vừa gõ rồi so với bản băm trong sổ. Sai 5 lần liên tiếp thì bị khoá 5 phút, để kẻ xấu không thể đoán mật khẩu liên tục.'],
    ['Server cấp "phiên"', 'Ghi một phiên đăng nhập (hết hạn sau 12 giờ) vào sổ.'],
    ['Trình duyệt nhận cookie', 'Cookie giống tấm vé. Bạn được đưa vào trang chính.'],
    ['Mọi yêu cầu sau đều kèm cookie', 'Server nhìn vé để biết bạn là ai. Xem thì admin và user đều được. Bấm bơm hay đổi thiết lập thì chỉ admin được, user nhận lỗi 403.'],
  ],
  thongke: [
    ['Bạn chọn xem 24 giờ hoặc 7 ngày', 'Trang web hỏi server: cho tôi thống kê khoảng này.'],
    ['Server nhờ database tính', 'Database gom số đo theo từng giờ (hoặc ngày), rồi tính thấp nhất, cao nhất, trung bình.'],
    ['Server đếm số lần bơm', 'Từ bảng lệnh bơm, tính mỗi lần bơm bắt đầu và kết thúc lúc nào.'],
    ['Database trả kết quả', 'Chỉ vài chục dòng đã tính sẵn, không phải toàn bộ số đo.'],
    ['Web vẽ biểu đồ', 'Trang vẽ vùng thấp nhất đến cao nhất và đường trung bình, kèm bảng số.'],
  ],
};

/* Đố vui. Mỗi câu: q, opts (đáp án đúng ở vị trí a), why */
const QUIZ_CAST = [
  { q: 'Ai đọc trực tiếp cảm biến độ ẩm đất?', opts: ['Arduino Uno', 'ESP32', 'Server'], a: 0, why: 'Cảm biến cắm vào chân A0 của Uno. ESP32 chỉ hỏi lại Uno, còn server chỉ nhận thư.' },
  { q: 'ESP32 có tự quyết định bật bơm khi đất khô không?', opts: ['Không, nó chỉ làm theo lệnh của server', 'Có, khi đất khô là nó tự bật', 'Có, khi mất mạng'], a: 0, why: 'Bộ não nằm ở server. ESP32 chỉ chuyển thư, nên sửa quy tắc tưới chỉ cần sửa ở một chỗ.' },
  { q: 'Ở chế độ Tự động, ai quyết định bơm bao nhiêu phần trăm?', opts: ['Server', 'Cảm biến', 'EMQX'], a: 0, why: 'Server so độ ẩm với ngưỡng rồi tính công suất, sau đó gửi lệnh xuống.' },
  { q: 'Số đo được lưu lâu dài ở đâu?', opts: ['Supabase (database)', 'EMQX', 'ESP32'], a: 0, why: 'EMQX chỉ chuyển thư, ESP32 không có chỗ nhớ lâu. Chỉ database mới giữ được hàng nghìn số đo.' },
  { q: 'EMQX làm gì với một lá thư nhận được?', opts: ['Chuyển cho những ai đã đăng ký nhận topic đó', 'Lưu mãi mãi', 'Tính xem có cần tưới không'], a: 0, why: 'EMQX là bưu điện: chuyển thư, không đọc hiểu và không quyết định.' },
  { q: 'Nhờ gì mà số đo mới hiện lên web mà không cần bấm tải lại?', opts: ['Server đẩy tin xuống bằng SSE', 'Trình duyệt tự bấm F5 mỗi giây', 'Database tự gửi lên web'], a: 0, why: 'Server giữ sẵn một đường mở tới trình duyệt và đẩy số mới xuống ngay khi có.' },
];

const QUIZ_MAIL = [
  { q: 'Trong thư có "soil":null. Nghĩa là gì?', opts: ['Không đo được (ví dụ cảm biến bị rút dây)', 'Đất khô hoàn toàn (0%)', 'Server bị lỗi'], a: 0, why: 'null là "không có giá trị". Nó khác 0: nếu gửi số 0 thì server sẽ tin là đất khô và bật bơm.' },
  { q: '"led":1 là đèn màu gì?', opts: ['Đỏ (đất khô)', 'Xanh (đủ nước)', 'Vàng (quá ẩm)'], a: 0, why: 'Quy ước: 1 đỏ, 2 xanh, 3 vàng, 0 tắt.' },
  { q: 'Topic btl/tuoicay03/pump/set: ai gửi, ai nhận?', opts: ['Server gửi, ESP32 nhận', 'ESP32 gửi, server nhận', 'Trang web gửi, Uno nhận'], a: 0, why: '"set" là đặt lệnh: đi từ server xuống ESP32. Còn "state" là báo cáo đi ngược lên.' },
  { q: 'Vì sao mỗi lệnh bơm có một cmdId?', opts: ['Để biết báo cáo trả về là của lệnh nào', 'Để lệnh chạy nhanh hơn', 'Để mã hoá lệnh'], a: 0, why: 'Lệnh và báo cáo đi trên hai đường khác nhau. cmdId là số phiếu để ghép chúng lại.' },
  { q: 'Một byte trong gói I²C bị nhiễu đổi giá trị. Chuyện gì xảy ra?', opts: ['ESP32 tính lại checksum thấy không khớp và bỏ cả gói', 'ESP32 vẫn dùng gói đó', 'Uno tự sửa lại byte'], a: 0, why: 'Checksum sinh ra chính là để phát hiện nhiễu. Bỏ một gói cũng không sao vì 2 giây sau có gói mới.' },
];

const CODE_STORY = {
  'uno-nhan': 'Lá thư lệnh từ ESP32 đến Uno chỉ dài 4 byte. Uno không tin ngay: nó kiểm tra độ dài, kiểm tra tem 0xC1 và mã kiểm tra. Cả ba đúng thì mới nhớ lệnh để chạy bơm.',
  'esp-gui': 'Cứ 2 giây ESP32 xin Uno một gói số đo, kiểm tra, rồi viết thành lá thư JSON bỏ vào hộp thư sensor. Số hỏng được ghi là null thay vì một số giả.',
  'esp-bom': 'ESP32 nhận lệnh bơm, kiểm tra hợp lệ, ra lệnh cho Uno, rồi quay lại kiểm chứng và báo cáo cho server.',
  'esp-wifi': 'Điều quan trọng nhất của đoạn này: nhớ mạng cũ TRƯỚC khi thử mạng mới, để thất bại thì còn đường quay về.',
  'srv-decide': 'Đây là bộ não. Từ số đo và thiết lập, nó tính ra công suất bơm và màu đèn.',
  'srv-tick': 'Mỗi giây server kiểm tra xem có lệnh nào chờ quá lâu mà thiết bị vẫn im lặng không.',
  'esp-mat': 'Mất Wi-Fi thì tắt bơm cho an toàn. Sau 60 giây thì mở Wi-Fi riêng để bạn cấu hình tại chỗ.',
};

/* Dịch từng dòng code sang tiếng Việt (đúng thứ tự dòng) */
const CODE_VI = {
  'uno-nhan': ['Tạo một "máy kiểm tra": đưa vào một dãy byte, máy trả ra một con số kiểm tra.', 'Bắt đầu với số kiểm tra là 0.', 'Đi qua từng byte, trộn từng byte vào số kiểm tra bằng phép XOR.', 'Trả số kiểm tra tìm được.', 'Hết máy kiểm tra.', '', 'Hàm "nhận lệnh". Hàm này tự chạy mỗi khi ESP32 gửi dữ liệu tới Uno.', 'Chuẩn bị 4 ô nhớ (4 byte) để chứa lệnh.', 'Nếu số byte nhận được không đúng 4...', '...đọc bỏ hết số byte đó cho sạch...', '...rồi thôi, không làm gì thêm.', '(hết phần "nếu")', 'Đọc lần lượt 4 byte nhận được và xếp vào 4 ô nhớ.', 'Nếu byte đầu không phải 0xC1, hoặc đèn lớn hơn 3, hoặc mã kiểm tra sai thì bỏ lệnh này.', 'Lệnh hợp lệ: nhớ công suất bơm được yêu cầu.', 'Nhớ màu đèn được yêu cầu.', 'Bật cờ "có lệnh mới" để phần chính của chương trình xử lý.', 'Hết hàm.'],
  'esp-gui': ['Hàm "gửi một số đo". ESP32 gọi hàm này mỗi 2 giây.', 'Chuẩn bị 11 ô nhớ để chứa gói dữ liệu từ Uno.', 'Hỏi Uno xin gói dữ liệu. Ghi nhớ kết quả: nói chuyện được với Uno hay không.', 'Uno "sẵn sàng" khi nói chuyện được và độ ẩm là số hợp lệ (không quá 100).', 'Nếu Uno chưa sẵn sàng thì gửi lệnh tắt bơm, tắt đèn cho an toàn.', '', 'Mặc định độ ẩm là chữ "null" (không có giá trị).', 'Nếu nói chuyện được với Uno...', '...và số đo hợp lệ, thì thay chữ null bằng độ ẩm thật.', '(hết phần "nếu")', 'Chuẩn bị chỗ chứa lá thư (tối đa 160 ký tự).', 'Bắt đầu ghép lá thư...', '...theo mẫu JSON: điền độ ẩm và cho biết có nối được Uno hay không.', 'Bỏ lá thư vào hộp thư sensor trên EMQX.', 'Hết hàm.'],
  'esp-bom': ['Hàm xử lý khi nhận lệnh bơm từ server. "doc" là lá thư JSON đã được mở ra.', 'Lấy mã phiếu cmdId trong thư (nếu thiếu thì để trống).', 'Lấy công suất pwm (nếu thiếu thì lấy -1, tức không hợp lệ).', 'Lấy màu đèn led (thiếu thì -1).', 'Nếu thiếu mã, hoặc công suất ngoài 0 đến 100, hoặc đèn ngoài 0 đến 3 thì bỏ qua lệnh này.', 'Lệnh này có mã khác lệnh trước không? Nếu khác thì đây là lệnh MỚI.', 'Ra lệnh cho Uno ngay: nếu Uno sẵn sàng thì dùng công suất và đèn của lệnh, nếu không thì tắt hết.', 'Nếu là lệnh mới thì cần báo cáo kết quả, nên...', '...nhớ mã phiếu...', '...nhớ công suất...', '...bật cờ "còn nợ một báo cáo"...', '...và hẹn 0,25 giây nữa sẽ kiểm tra lại Uno.', '(hết phần "nếu")', 'Hết hàm.', '', 'Hàm gửi báo cáo, chạy liên tục ở vòng lặp chính.', 'Không nợ báo cáo, hoặc chưa tới giờ hẹn thì thoát luôn.', 'Chuẩn bị 11 ô nhớ.', 'Hỏi lại Uno. Nếu công suất bơm thật khớp với lệnh (lệch tối đa 1%) thì...', '...báo cho server: ok.', '...và xoá cờ "còn nợ báo cáo".', '(hết phần "nếu")', 'Hết hàm.'],
  'esp-wifi': ['Hàm xử lý yêu cầu đổi Wi-Fi.', 'Không có yêu cầu nào thì thoát.', 'Có rồi: xoá dấu "có yêu cầu" để không làm hai lần.', 'Tắt bơm cho an toàn.', 'Ghi nhớ TÊN mạng cũ.', 'Ghi nhớ MẬT KHẨU mạng cũ.', 'Thử vào mạng mới (tối đa 20 giây). Kết quả đúng hoặc sai lưu vào "ok".', 'Nếu thất bại, và có mạng cũ để quay về...', '...thì nối lại mạng cũ.', '(hết phần "nếu")', 'Ghi kết quả để báo cho server.', 'Đánh dấu "còn kết quả chưa gửi" (đợi nối MQTT xong sẽ gửi).', 'Xoá mật khẩu Wi-Fi mới khỏi bộ nhớ, không giữ lâu hơn cần thiết.', 'Hết hàm.'],
  'srv-decide': ['Hàm "quyết định": nhìn số đo và thiết lập rồi tính ra công suất bơm, màu đèn.', 'Xem bây giờ là mấy giờ.', 'Lấy số đo mới nhất.', 'Chưa có số đo nào thì bơm 0, đèn tắt.', 'Lấy các thiết lập: ngưỡng thấp, ngưỡng cao, chế độ, công suất tự động.', 'Chọn màu đèn: không có số đo tin cậy thì tắt; dưới ngưỡng thấp thì đỏ (1); trên ngưỡng cao thì vàng (3); còn lại xanh (2).', '', 'Nếu số đo không tin cậy, hoặc Uno báo bị giới hạn, hoặc bơm đã chạy...', '...từ 45 giây trở lên, thì tắt bơm và cho nghỉ 60 giây.', '', 'Tính công suất mong muốn: chế độ Tự động thì chỉ bơm khi đèn đỏ; chế độ Thủ công thì lấy công suất admin chọn.', 'Nếu công suất mong muốn là 0 mà bơm đang chạy thì tắt bơm.', 'Nếu mọi điều kiện an toàn đều ổn (có số đo, Uno không bị giới hạn, đã hết giờ nghỉ) và cần bơm thì...', '...ghi lại lúc bắt đầu chạy (chỉ ghi lần đầu)...', '...và đặt công suất bơm mục tiêu.', '(hết phần "nếu")', 'Trả kết quả: công suất và màu đèn. Server sẽ gửi chúng xuống ESP32.', 'Hết hàm.'],
  'srv-tick': ['Hàm "kiểm tra định kỳ", server gọi mỗi 1 giây.', 'Xem bây giờ là mấy giờ.', 'Nếu có lệnh bơm đang ở trạng thái chờ và đã chờ từ 5 giây trở lên...', '...thì kết thúc lệnh với trạng thái timeout và ghi lý do "Quá 5 giây không có phản hồi".', '(hết phần "nếu")', 'Tương tự cho yêu cầu đổi Wi-Fi, nhưng chờ tới 90 giây: nếu quá hạn thì...', '...đổi trạng thái thành timeout...', '...và ghi lý do.', '(hết phần "nếu")', 'Hết hàm.'],
  'esp-mat': ['Nếu Wi-Fi đang không nối được...', '...tắt bơm ngay.', 'Nếu đây là lần đầu phát hiện mất mạng...', '...đánh dấu "đã mất mạng"...', '...ghi lại giờ mất mạng...', '...đóng kết nối cũ để lần sau nối lại cho sạch.', '(hết phần "nếu")', 'Nếu mất mạng đã từ 60 giây trở lên...', '...mở Wi-Fi riêng TuoiCay-ESP32 để cấu hình tại chỗ (tối đa 5 phút)...', '...hết 5 phút thì tính lại giờ để thử mạng cũ.', '(hết phần "nếu")', 'Nghỉ 0,1 giây.', 'Thoát vòng lặp lần này, chưa làm các việc cần mạng.', '(hết phần "nếu")'],
};

const QUIZ_CODE = {
  'uno-nhan': [
    { q: 'Lệnh nhận được có checksum sai. Uno làm gì?', opts: ['Bỏ lệnh đó, bơm giữ nguyên', 'Vẫn chạy bơm theo lệnh', 'Tự sửa số cho đúng'], a: 0, why: 'Dòng 14 có "!= checksum(...) return": sai thì thoát ngay, không đụng tới bơm.' },
    { q: 'Vì sao Uno đòi byte đầu phải là 0xC1?', opts: ['Để chắc đây đúng là gói lệnh bơm, không phải dữ liệu rác', 'Để lệnh chạy nhanh hơn', 'Để mã hoá lệnh'], a: 0, why: '0xC1 là "tem" của gói lệnh. Gói không có tem đúng thì bị bỏ.' },
  ],
  'esp-gui': [
    { q: 'Cảm biến bị rút dây. ESP32 sẽ gửi độ ẩm là gì?', opts: ['null', '0', '100'], a: 0, why: 'Dòng 7 đặt mặc định là null và chỉ đổi thành số thật khi đo hợp lệ.' },
    { q: 'Hàm này được gọi mỗi bao lâu?', opts: ['2 giây', '1 phút', 'Chỉ khi có người bấm'], a: 0, why: 'Server coi thiết bị offline nếu 7 giây không có số mới, nên gửi mỗi 2 giây là hợp lý.' },
  ],
  'esp-bom': [
    { q: 'Vì sao ESP32 đọc lại Uno sau 0,25 giây rồi mới báo ok?', opts: ['Để chắc bơm chạy thật, không chỉ nghe lệnh', 'Để chờ server trả lời', 'Để tiết kiệm điện'], a: 0, why: 'Báo cáo phải dựa trên sự thật: công suất thật của Uno phải khớp lệnh.' },
    { q: 'Server gửi lại cùng cmdId mỗi 3 giây. ESP32 có báo cáo lại mỗi lần không?', opts: ['Không, chỉ lệnh mới (cmdId mới) mới báo cáo', 'Có, mỗi lần nhận đều báo', 'Chỉ báo khi lỗi'], a: 0, why: 'Biến isNew (dòng 6) phân biệt lệnh mới và lệnh nhắc lại.' },
  ],
  'esp-wifi': [
    { q: 'Mạng mới sai mật khẩu. ESP32 làm gì?', opts: ['Nối lại mạng cũ rồi báo thất bại', 'Đứng im chờ', 'Tự đoán mật khẩu khác'], a: 0, why: 'Dòng 8 và 9: thất bại thì joinWifi lại mạng cũ đã lưu ở dòng 5 và 6.' },
    { q: 'Dòng memset ở cuối để làm gì?', opts: ['Xoá mật khẩu Wi-Fi mới khỏi bộ nhớ', 'Tăng tốc độ Wi-Fi', 'Lưu mật khẩu vào database'], a: 0, why: 'Mật khẩu chỉ cần trong lúc thử nối. Dùng xong thì xoá cho an toàn.' },
  ],
  'srv-decide': [
    { q: 'Chế độ Tự động, độ ẩm 25%, ngưỡng thấp 30%. Đèn nào sáng?', opts: ['Đỏ', 'Xanh', 'Vàng'], a: 0, why: '25 nhỏ hơn 30 nên led = 1 (đỏ), và vì đèn đỏ nên server bật bơm.' },
    { q: 'Bơm chạy liên tục tới 45 giây. Server làm gì?', opts: ['Tắt bơm và cho nghỉ 60 giây', 'Cho chạy tiếp', 'Tắt luôn hệ thống'], a: 0, why: 'MAX_RUN_MS là 45 giây. Sau đó nghỉ 60 giây để nước ngấm xuống đất.' },
  ],
  'srv-tick': [
    { q: 'Lệnh bơm chờ 6 giây chưa có báo cáo. Trạng thái là gì?', opts: ['timeout', 'confirmed', 'pending mãi mãi'], a: 0, why: 'Vượt 5 giây thì tick() đổi sang timeout và web báo lỗi.' },
    { q: 'Hàm tick chạy mỗi bao lâu?', opts: ['1 giây', '1 phút', 'Khi có người bấm'], a: 0, why: 'Chạy mỗi giây nên lỗi được phát hiện trễ nhất 1 giây sau khi quá hạn.' },
  ],
  'esp-mat': [
    { q: 'Mất Wi-Fi 30 giây. ESP32 làm gì?', opts: ['Tắt bơm và tiếp tục thử nối lại', 'Mở Wi-Fi riêng ngay', 'Bật bơm tối đa'], a: 0, why: 'Chưa tới 60 giây nên chưa mở Wi-Fi riêng. Nhưng bơm đã được tắt từ giây đầu.' },
    { q: 'Wi-Fi riêng TuoiCay-ESP32 mở sau bao lâu mất mạng?', opts: ['60 giây', '5 giây', '1 giờ'], a: 0, why: 'WIFI_LOST_AP_MS = 60 giây. Mất mạng ngắn thì tự nối lại, mất lâu mới cần người cấu hình.' },
  ],
};

/* Nhiệm vụ trong phòng thử nghiệm. check(S) đọc trạng thái của mô phỏng */
const MISSIONS = [
  { id: 'm-pump', xp: 30, title: 'Chạy bơm và thấy "Thiết bị đã xác nhận"', hint: 'Ở khung "Trang web", bấm "Chạy bơm". Đợi vài giây rồi nhìn dòng thông báo xanh.', check: (S) => S.db.cmds.some((c) => c.pwm > 0 && c.status === 'confirmed') },
  { id: 'm-timeout', xp: 30, title: 'Làm lệnh bơm báo lỗi sau 5 giây', hint: 'Bấm "ESP32 không trả lời lệnh", rồi bấm "Chạy bơm". Chọn ×5 cho nhanh. Vì sao web báo lỗi? Vì server chờ báo cáo mà không ai gửi.', check: (S) => S.db.cmds.some((c) => c.status === 'timeout') },
  { id: 'm-maxrun', xp: 30, title: 'Để bơm chạy liên tục tới khi server tự cắt', hint: 'Tắt chế độ "không trả lời", bấm "Chạy bơm", chọn ×10 và đợi khoảng 45 giây đồng hồ ảo. Server tự tắt bơm để nước ngấm.', check: (S) => !!S.flags.maxRun },
  { id: 'm-auto', xp: 30, title: 'Cho hệ thống tự tưới', hint: 'Bấm "Tự động", rồi kéo "Độ ẩm đất thật" xuống dưới ngưỡng thấp (30%). Không ai bấm bơm mà bơm vẫn chạy.', check: (S) => S.db.cmds.some((c) => c.source === 'auto' && c.pwm > 0 && c.status === 'confirmed') },
  { id: 'm-null', xp: 20, title: 'Rút dây cảm biến và xem hệ thống phản ứng', hint: 'Tick ô "Rút dây cảm biến". Số đo trên web đổi thành "lỗi" và bơm bị tắt. Hệ thống không bịa ra số giả.', check: (S) => !!S.flags.nullSeen },
  { id: 'm-user', xp: 20, title: 'Thử làm user và bị từ chối', hint: 'Ở khung "Trang web", chọn "user (chỉ xem)", rồi thử bấm bất kỳ nút nào. Các nút bị khoá.', check: (S) => !!S.flags.forbidden || S.role === 'user' },
  { id: 'm-ap', xp: 30, title: 'Cắt Wi-Fi cho tới khi ESP32 tự phát Wi-Fi riêng', hint: 'Bấm "Mất Wi-Fi", chọn ×10 và đợi khoảng 1 phút đồng hồ ảo. Nhìn khối ESP32 và nhật ký.', check: (S) => !!S.flags.apSeen },
  { id: 'm-recover', xp: 20, title: 'Cho Wi-Fi quay lại và xem hệ thống tự hồi phục', hint: 'Sau khi mất Wi-Fi, bấm "Có Wi-Fi lại". Không ai làm gì thêm mà web tự về "online".', check: (S) => !!S.flags.recovered },
  { id: 'm-wbad', xp: 30, title: 'Đổi sang Wi-Fi sai và xem thiết bị quay về mạng cũ', hint: 'Bấm "Đổi sang Wi-Fi sai" (thiết bị phải đang online). Đợi khoảng 25 giây đồng hồ ảo.', check: (S) => S.db.wifi.some((w) => w.status === 'failed') },
  { id: 'm-wgood', xp: 20, title: 'Đổi sang Wi-Fi đúng', hint: 'Bấm "Đổi sang Wi-Fi đúng". Xem tên mạng trong bảng wifi_requests của database.', check: (S) => S.db.wifi.some((w) => w.status === 'ok') },
  { id: 'm-broker', xp: 20, title: 'Cho EMQX đóng cửa rồi tự nối lại', hint: 'Bấm "EMQX dừng 20 s" và theo dõi nhật ký: cả ESP32 và server tự nối lại khi bưu điện mở cửa.', check: (S) => !!S.flags.brokerBack },
];
