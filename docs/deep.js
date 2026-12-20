/* Nội dung "học sâu" cho từng khái niệm trong GLOSSARY.
   Lớp 1 (định nghĩa) và lớp 2 (trong hệ thống của nhóm) lấy từ GLOSSARY.
   Ở đây là các lớp còn lại: hook (câu hỏi dẫn dắt), why (cơ chế), check (tự kiểm chứng),
   limits (giới hạn và phương án khác), next (câu hỏi tiếp theo), ask (hỏi đáp), refs (nguồn), lab (thí nghiệm liên quan).
   Quy ước: dấu huyền bao quanh mã hoặc tên kỹ thuật, không dùng dấu ngoặc kép để nhấn mạnh. */
const DEEP_GROUPS = [
  ["Điện và cảm biến", ["dien-ap", "dien-tro", "chia-ap", "cb-dat", "adc", "dht11", "pwm", "mosfet"]],
  ["Giao tiếp giữa các chip", ["i2c", "byte", "xor", "checksum", "uno", "esp32", "firmware"]],
  ["Mạng và MQTT", ["mqtt", "broker", "emqx", "topic", "publish", "subscribe", "qos", "retained", "lastwill", "tls", "ntp", "ssid", "json"]],
  ["Server, dữ liệu và web", ["server", "nodejs", "database", "supabase", "sql", "api", "http", "sse", "cookie", "hash", "session"]],
  ["Điều khiển và độ tin cậy", ["nguong", "soak", "cmdid", "pending", "timeout", "null"]],
];

const DEEP = {
  "dien-ap": {
    hook: "Điện áp luôn đo giữa hai điểm. Vậy vi điều khiển đo điện áp của chân A0 so với cái gì?",
    why: [
      "Điện áp là hiệu điện thế, tức chênh lệch năng lượng trên mỗi đơn vị điện tích giữa hai điểm. Một điểm riêng lẻ không có điện áp tuyệt đối. Vì vậy mạch luôn chọn một điểm làm mốc, gọi là GND (đất, 0 V), và mọi điện áp khác được đo so với mốc đó.",
      "ADC của Uno đo điện áp ở chân A0 so với GND của chính bo mạch. Nếu cảm biến dùng một GND khác không nối với GND của Uno, giá trị đọc được vô nghĩa. Đó là lý do mọi module trong hệ thống phải dùng chung GND."
    ],
    check: { q: "Một module cảm biến được cấp nguồn riêng nhưng chưa nối GND của nó với GND của Uno. Điều gì xảy ra với giá trị đọc ở A0?", opts: ["Giá trị đọc không ổn định hoặc sai, vì điện áp không còn cùng một mốc 0 V", "Giá trị đọc vẫn đúng vì dây tín hiệu đã mang đủ thông tin", "Giá trị đọc luôn bằng 0 vì không có dòng điện chạy"], a: 0, why: "Điện áp chỉ có nghĩa khi cùng mốc. Nếu hai GND không nối với nhau thì điện áp tại A0 so với GND của Uno bị trôi theo điện thế của mạch kia." },
    limits: ["Mốc GND chung chỉ là điều kiện cần. Nếu dây GND dài hoặc dùng chung với dòng lớn của bơm, điện áp rơi trên dây GND làm mốc 0 V của hai module lệch nhau vài chục mV, ảnh hưởng đến số đo ADC.", "Phương án khác: tách đường GND của bơm và GND của phần đo, chỉ nối chúng tại một điểm (nối đất hình sao)."],
    next: ["Dòng điện lớn của bơm có làm sai số đo ở A0 không?", "Vì sao ADC của Uno lấy 5 V làm mức tham chiếu?"],
    ask: [["Điện áp 5 V nghĩa là gì nếu không có mốc?", "Không có nghĩa. Nó luôn là 5 V cao hơn mốc GND đã chọn. Mốc có thể đổi thì con số đổi theo."]],
    refs: [["Arduino: tham chiếu analogRead", "https://www.arduino.cc/reference/en/language/functions/analog-io/analogread/"], ["Wikipedia: Voltage", "https://en.wikipedia.org/wiki/Voltage"]]
  },
  "dien-tro": {
    hook: "Hai thanh kim loại cắm trong đất không phải là điện trở được chế tạo sẵn. Vì sao đất lại có điện trở, và vì sao nó đổi theo độ ẩm?",
    lab: "soilchain",
    why: [
      "Điện trở của một vật phụ thuộc vào số hạt mang điện tự do và độ dễ di chuyển của chúng. Các hạt khoáng của đất khô gần như không dẫn điện. Dòng điện giữa hai thanh kim loại chủ yếu đi qua lớp nước mỏng bao quanh hạt đất, trong đó có các ion hòa tan (muối khoáng, phân bón). Đây là dẫn điện bằng ion, khác với dẫn điện bằng electron trong dây đồng.",
      "Đất càng ẩm thì lớp nước càng dày và nối liền thành đường dẫn liên tục, đồng thời lượng ion hòa tan trong đường đó tăng. Tiết diện dẫn điện tăng, đường đi ngắn lại, nên điện trở giảm. Đất khô thì đường dẫn bị đứt đoạn bởi các khoảng không khí, điện trở rất lớn.",
      "Định luật Ôm U = I × R cho biết cách biến điện trở thành thứ đo được: nếu cho dòng đi qua điện trở đó, điện áp trên nó tỉ lệ với R. Mạch chia áp thực hiện việc này (xem khái niệm Mạch chia áp)."
    ],
    check: { q: "Cùng một loại đất và cùng độ ẩm, nhưng tưới bằng nước có nhiều muối hơn. Điện trở giữa hai thanh sẽ thay đổi thế nào?", opts: ["Giảm, vì có thêm ion nên đường dẫn điện tốt hơn", "Tăng, vì muối làm đất đặc hơn", "Không đổi, vì điện trở chỉ phụ thuộc lượng nước"], a: 0, why: "Dẫn điện trong đất là dẫn điện bằng ion. Nhiều ion hơn thì dẫn tốt hơn. Vì vậy cùng độ ẩm nhưng độ mặn khác nhau cho số đo khác nhau, đây là một giới hạn của cảm biến điện trở." },
    limits: ["Điện trở phụ thuộc đồng thời vào độ ẩm, độ mặn, nhiệt độ, độ nén của đất và khoảng cách hai thanh. Số đo vì thế không phải là độ ẩm thuần túy mà chỉ là một chỉ số tương quan, cần hiệu chuẩn cho từng loại đất.", "Phương án khác: cảm biến điện dung đo hằng số điện môi của đất thay vì điện trở, ít bị ảnh hưởng bởi độ mặn hơn."],
    next: ["Vì sao nhiệt độ làm điện trở của dung dịch ion thay đổi?", "Có cách nào đo độ ẩm mà không cho dòng điện chạy qua đất không?"],
    ask: [["Vì sao không đo trực tiếp điện trở bằng Uno?", "Uno không có chân đo điện trở. Chân ADC chỉ đo điện áp, nên cần mạch chia áp để đổi điện trở thành điện áp."]],
    refs: [["Wikipedia: Ohm's law", "https://en.wikipedia.org/wiki/Ohm%27s_law"], ["Wikipedia: Soil moisture", "https://en.wikipedia.org/wiki/Soil_moisture"]]
  },
  "chia-ap": {
    hook: "Uno chỉ đo được điện áp, nhưng thứ ta muốn biết là điện trở của đất. Làm sao đổi một điện trở thành điện áp?",
    lab: "divider",
    why: [
      "Hai điện trở R1 và R2 nối tiếp giữa nguồn Vcc và GND có cùng một dòng điện I = Vcc / (R1 + R2). Điện áp ở điểm giữa bằng điện áp rơi trên R2: Vout = Vcc × R2 / (R1 + R2). Khi R2 thay đổi, Vout thay đổi theo tỉ lệ, nên một đại lượng điện trở được chuyển thành điện áp.",
      "Trong module cảm biến đất loại phổ biến, R1 là điện trở cố định (cỡ vài chục kilôôm trở xuống, tùy module) và R2 là điện trở giữa hai thanh kim loại. Đất khô thì R2 rất lớn nên Vout gần bằng Vcc. Đất ướt thì R2 nhỏ nên Vout gần 0. Đây chính là lý do số ADC lớn khi khô: hướng đó do cách mắc mạch quyết định, không phải do ADC."
    ],
    check: { q: "Nếu đổi chỗ hai phần tử, đặt đầu dò ở phía nối với Vcc và điện trở cố định ở phía nối GND, điện áp ngõ ra khi đất ướt sẽ thế nào so với trước?", opts: ["Lớn, vì đầu dò có điện trở nhỏ nên phần lớn điện áp rơi trên điện trở cố định", "Nhỏ, vì đầu dò có điện trở nhỏ", "Không đổi, vì tổng điện trở không đổi"], a: 0, why: "Khi đầu dò ở phía Vcc, Vout = Vcc × R1 / (Rp + R1). Rp nhỏ thì Vout lớn. Chiều của số đo đảo ngược, nên công thức quy đổi trong firmware phải đổi theo." },
    limits: ["Quan hệ giữa Vout và R2 là phi tuyến: Vout không tăng tỉ lệ thẳng với R2. Độ nhạy cao nhất khi R2 gần bằng R1, và thấp ở hai đầu dải.", "ADC của ATmega328P tối ưu cho nguồn tín hiệu có trở kháng ra khoảng 10 kΩ trở xuống. Điện trở chia áp quá lớn làm tụ lấy mẫu nạp không kịp, số đo bị lệch."],
    next: ["Chọn R1 bằng bao nhiêu để độ nhạy tốt nhất trong dải đất ẩm thường gặp?", "Vì sao trở kháng ra của mạch ảnh hưởng đến ADC?"],
    ask: [["Điểm giữa mạch chia áp có bị tải của ADC làm sai không?", "Có một chút. Đầu vào ADC mắc song song với R2 và rút một dòng rất nhỏ. Nếu R2 nhỏ hơn nhiều so với trở kháng vào ADC thì sai số không đáng kể."]],
    refs: [["Wikipedia: Voltage divider", "https://en.wikipedia.org/wiki/Voltage_divider"]]
  },
  "cb-dat": {
    hook: "Cảm biến độ ẩm đất hai thanh kim loại rất rẻ, nhưng người ta cảnh báo nó nhanh xuống cấp và kém chính xác. Cơ chế vật lý nào gây ra điều đó?",
    lab: "soilchain",
    why: [
      "Cảm biến cắm vào đất, đo điện trở giữa hai thanh (xem Điện trở). Bo mạch đi kèm có mạch chia áp tạo ra điện áp tương tự ở chân AO, và chip so sánh LM393 so điện áp đó với một mức đặt bằng biến trở để cho tín hiệu số ở chân DO (khô hoặc ướt). Dự án dùng chân AO để có giá trị liên tục.",
      "Dòng điện một chiều chạy qua hai thanh trong môi trường ẩm gây phản ứng điện hóa. Một thanh bị oxy hóa dần, lớp kim loại mỏng mất đi và lớp oxit hình thành, điện trở tiếp xúc tăng. Đây là lý do cảm biến loại này có tuổi thọ ngắn nếu được cấp điện liên tục.",
      "Cách giảm hao mòn: chỉ cấp điện cho cảm biến trong thời gian đo (nối chân VCC của module vào một chân số của Uno, bật rồi đọc, rồi tắt). Dự án hiện đọc mỗi 2 giây nên đây là hướng cải tiến phù hợp."
    ],
    check: { q: "Vì sao cấp điện cho cảm biến liên tục làm giảm tuổi thọ của hai thanh kim loại?", opts: ["Dòng điện một chiều gây ăn mòn điện hóa ở thanh dương", "Nước trong đất làm hai thanh bị nóng chảy", "Điện áp 5 V đủ lớn để làm nứt thanh kim loại"], a: 0, why: "Dòng một chiều qua dung dịch ion làm các nguyên tử kim loại bị oxy hóa và tan vào đất. Hiện tượng này gọi là ăn mòn điện hóa. Nó xảy ra ở điện áp rất thấp." },
    limits: ["Số đo bị ảnh hưởng bởi độ mặn, nhiệt độ, độ nén của đất, vị trí cắm và mức độ ăn mòn của thanh. Vì vậy chỉ nên dùng để phân biệt khô, vừa, ướt, không nên coi con số phần trăm là độ ẩm thể tích thực.", "Phương án khác: cảm biến điện dung (nước có hằng số điện môi khoảng 80, đất khô khoảng 4 đến 5) đo sự thay đổi điện dung giữa hai bản cực được phủ cách điện, không có dòng điện chạy trực tiếp trong đất nên bền hơn."],
    next: ["Cảm biến điện dung đo độ ẩm bằng nguyên lý nào?", "Cách nào kiểm chứng hiệu chuẩn 950 và 300 của nhóm cho đúng với loại đất đang dùng?"],
    ask: [["Chân DO khác chân AO ở điểm nào?", "AO là điện áp tương tự trước khi so sánh. DO là kết quả so sánh với mức đặt bởi biến trở, chỉ có hai trạng thái nên không cho biết mức ẩm chi tiết."]],
    refs: [["Wikipedia: Soil moisture", "https://en.wikipedia.org/wiki/Soil_moisture"], ["Wikipedia: Electrolysis", "https://en.wikipedia.org/wiki/Electrolysis"]]
  },
  "adc": {
    hook: "ADC chuyển điện áp thành một con số. Vậy vì sao đất ướt lại cho số nhỏ còn đất khô cho số lớn? Có phải ADC quy định như thế không?",
    lab: "soilchain",
    why: [
      "ADC không quy định chiều đó. ADC 10 bit của Uno chỉ thực hiện một phép tỉ lệ: raw = Vin / Vref × 1023, với Vref mặc định là điện áp cấp của chip (khoảng 5 V). Điện áp tăng thì số tăng, điện áp giảm thì số giảm, theo cùng chiều.",
      "Chiều đất khô cho số lớn đến từ mạch cảm biến: điện trở đầu dò lớn khi khô, và trong mạch chia áp của module điện trở đó nằm ở phía nối GND, nên điện áp ra gần Vcc (xem Mạch chia áp). Nếu mắc ngược mạch, chiều số đo cũng ngược. Firmware chỉ cần biết chiều thực tế để quy đổi: soil% = map(raw, 950, 300, 0, 100).",
      "Vì sao 10 bit nghĩa là 1024 mức? Chip so sánh Vin với các mức điện áp được chia nhỏ dần bằng phương pháp xấp xỉ liên tiếp, mỗi bit quyết định một lần, 10 lần quyết định cho 2^10 = 1024 mức. Với Vref 5 V, mỗi mức ứng với khoảng 4,9 mV. Giá trị 0 và 1023 là hai đầu dải, nên nếu đọc được gần 0 hoặc gần 1023 thì thường là mạch hở hoặc chập, không phải đất rất ướt hoặc rất khô (xem Cảm biến đất và null)."
    ],
    check: { q: "Module cảm biến được cấp 3,3 V nhưng ADC của Uno dùng tham chiếu 5 V. Khi đất rất khô (điện áp ra gần bằng điện áp cấp), giá trị raw lớn nhất đọc được khoảng bao nhiêu?", opts: ["Khoảng 675, vì 3,3 / 5 × 1023", "Khoảng 1023, vì đất rất khô cho giá trị cực đại", "Khoảng 330, vì chia cho 10"], a: 0, why: "raw = Vin / Vref × 1023 = 3,3 / 5 × 1023 ≈ 675. Dải số đo bị thu hẹp, và công thức hiệu chuẩn 950 → 0% sẽ không bao giờ đạt được. Do đó nguồn của cảm biến và tham chiếu ADC cần được xem xét cùng nhau." },
    limits: ["Độ phân giải 10 bit là giới hạn thiết kế: Vref 5 V cho mỗi mức khoảng 4,9 mV. Sai số thực còn có nhiễu, sai số offset và gain, thường vài mức.", "Phương án khác: ADC ngoài 16 bit (ví dụ ADS1115 qua I²C) cho độ phân giải cao hơn, hoặc dùng tham chiếu 1,1 V nội bộ của ATmega328P để tăng độ phân giải khi dải điện áp nhỏ."],
    next: ["Vì sao nên lấy trung bình nhiều lần đọc trước khi dùng?", "Điều gì xảy ra với số đo khi điện áp nguồn của Uno dao động lúc bơm khởi động?"],
    ask: [["Vì sao khoảng hợp lệ trong firmware là từ 4 đến 1019?", "Cảm biến hở mạch kéo điểm giữa lên gần Vcc (gần 1023), cảm biến chập hoặc mất nguồn kéo xuống gần 0. Hai đầu dải được coi là lỗi để không bị hiểu nhầm là đất rất ướt hoặc rất khô."]],
    refs: [["Arduino: analogRead", "https://www.arduino.cc/reference/en/language/functions/analog-io/analogread/"], ["Wikipedia: Analog-to-digital converter", "https://en.wikipedia.org/wiki/Analog-to-digital_converter"], ["Microchip: ATmega328P", "https://www.microchip.com/en-us/product/ATmega328P"]]
  },
  "dht11": {
    hook: "DHT11 chỉ có một dây dữ liệu nhưng truyền được cả nhiệt độ và độ ẩm. Làm sao một dây mang được nhiều thông tin như vậy?",
    why: [
      "Cảm biến bên trong có một điện trở nhiệt (nhiệt độ) và một phần tử điện dung (độ ẩm không khí), cộng một vi mạch nhỏ đo và đổi sang số. Khi vi điều khiển kéo dây xuống mức thấp một thời gian ngắn, DHT11 trả lời bằng chuỗi 40 bit: độ ẩm (phần nguyên và phần thập phân), nhiệt độ (phần nguyên và phần thập phân) và một byte checksum.",
      "Mỗi bit được mã hóa bằng độ dài của xung mức cao: xung ngắn là 0, xung dài là 1. Vi điều khiển đo thời gian từng xung để tái tạo 40 bit. Byte cuối cùng là tổng của bốn byte đầu, nhờ đó vi điều khiển kiểm tra được dữ liệu có bị nhiễu không."
    ],
    check: { q: "Vì sao dự án đọc DHT11 mỗi 2 giây chứ không đọc nhanh hơn?", opts: ["DHT11 chỉ đo xong một mẫu trong khoảng một giây, đọc nhanh hơn sẽ nhận dữ liệu cũ hoặc lỗi", "Vì Uno chỉ có thể làm một việc mỗi 2 giây", "Vì cảm biến sẽ nóng lên nếu đọc nhanh hơn"], a: 0, why: "Tài liệu của DHT11 nêu tốc độ lấy mẫu tối đa khoảng 1 lần mỗi giây. Đọc dày hơn không cho thêm thông tin mà còn dễ gây lỗi đọc." },
    limits: ["Độ chính xác thấp: nhiệt độ sai số khoảng ±2 °C, độ phân giải 1 °C. Dùng để theo dõi xu hướng và ngưỡng cảnh báo thì đủ, không dùng để đo chính xác.", "Phương án khác: DHT22 hoặc các cảm biến I²C như SHT3x có độ chính xác tốt hơn."],
    next: ["Giao thức một dây của DHT khác gì I²C?", "Nếu đọc DHT11 lỗi thì firmware nên làm gì với giá trị cũ?"],
    ask: [["Vì sao đọc DHT11 lỗi thì gửi null chứ không gửi lại số cũ?", "Số cũ trông như số thật nên server không biết dữ liệu đã sai. null cho biết rõ là không đo được."]],
    refs: [["Adafruit: DHT sensor guide", "https://learn.adafruit.com/dht"]]
  },
  "pwm": {
    hook: "Chân Uno chỉ xuất được 0 V hoặc 5 V. Vậy làm sao điều chỉnh bơm chạy 20% hoặc 80% công suất?",
    lab: "pwm",
    why: [
      "PWM không tạo ra điện áp trung gian. Nó bật và tắt rất nhanh, và tỉ lệ thời gian bật trong mỗi chu kỳ (chu kỳ làm việc, duty) quyết định công suất trung bình. Với tải 12 V, duty 80% cho điện áp trung bình khoảng 9,6 V.",
      "Cơ chế làm trung bình xảy ra ở tải: động cơ bơm có điện cảm và quán tính cơ học, nên dòng điện và tốc độ quay không theo kịp từng xung bật tắt mà thay đổi theo giá trị trung bình. Tần số PWM phải đủ cao so với thời hằng của tải. Theo tài liệu Arduino, chân 5 và 6 của Uno có tần số khoảng 980 Hz, các chân PWM khác khoảng 490 Hz.",
      "analogWrite nhận giá trị 0 đến 255, nên duty = giá trị / 255. Dự án dùng phần trăm (0 đến 100) ở server và đổi sang 0 đến 255 ở Uno, ví dụ 80% ứng với 204."
    ],
    check: { q: "Chân D5 xuất PWM với analogWrite(204). Điện áp trung bình đặt lên bơm 12 V (qua MOSFET) khoảng bao nhiêu?", opts: ["Khoảng 9,6 V", "Khoảng 12 V", "Khoảng 5 V"], a: 0, why: "Duty = 204 / 255 = 80%. Điện áp trung bình = 0,8 × 12 V = 9,6 V. Tín hiệu PWM ở chân D5 biên độ 5 V chỉ điều khiển MOSFET, còn biên độ trên bơm là 12 V." },
    limits: ["Điện áp trung bình không phải lúc nào cũng tỉ lệ với tốc độ bơm. Bơm nhỏ thường cần duty tối thiểu mới quay được vì phải thắng ma sát, nên cần đo thực tế để biết dải duty có tác dụng.", "Xung bật tắt nhanh có thể gây tiếng rít và nhiễu điện. Giảm nhiễu bằng diode bảo vệ song song tải cảm và tụ lọc nguồn."],
    next: ["Vì sao chọn tần số PWM cao hơn hoặc thấp hơn có ảnh hưởng đến MOSFET?", "Làm sao biết duty tối thiểu để bơm của nhóm bắt đầu quay?"],
    ask: [["Có thể dùng PWM để điều khiển độ sáng đèn không?", "Có. Mắt người không phân biệt được nhấp nháy ở tần số vài trăm Hz, nên thấy độ sáng trung bình."]],
    refs: [["Arduino: analogWrite", "https://www.arduino.cc/reference/en/language/functions/analog-io/analogwrite/"], ["Wikipedia: Pulse-width modulation", "https://en.wikipedia.org/wiki/Pulse-width_modulation"]]
  },
  "mosfet": {
    hook: "Chân D5 của Uno không đủ dòng cho bơm. MOSFET dùng một tín hiệu rất yếu để điều khiển dòng lớn bằng cơ chế nào?",
    why: [
      "MOSFET có ba cực: gate, drain, source. Gate được cách điện khỏi kênh dẫn bằng một lớp oxit mỏng nên gần như không có dòng chạy vào gate ở trạng thái ổn định. Điện áp đặt lên gate tạo ra điện trường, kéo các hạt mang điện tập trung ở bề mặt bán dẫn và hình thành kênh dẫn giữa drain và source.",
      "Điện áp gate so với source vượt một ngưỡng thì kênh dẫn mở, điện trở giữa drain và source (Rds(on)) rất nhỏ, dòng lớn của bơm chạy qua mà tỏa ít nhiệt. Dưới ngưỡng, kênh đóng và dòng gần bằng 0. Vì dòng điều khiển rất nhỏ nên chân của Uno đủ sức. Với tín hiệu PWM, MOSFET đóng ngắt nhanh nên phù hợp.",
      "Bơm là tải cảm, khi ngắt dòng đột ngột sinh điện áp cao. Cần diode bảo vệ mắc song song với bơm để hấp thụ xung này, thường đã có sẵn trên module."
    ],
    check: { q: "Vì sao cần chọn MOSFET loại logic level để điều khiển bằng chân 5 V của Uno?", opts: ["Loại này mở hẳn kênh dẫn khi điện áp gate chỉ khoảng 5 V", "Loại này chịu được điện áp cao hơn ở chân gate", "Loại này tiêu thụ nhiều dòng hơn ở gate"], a: 0, why: "Nhiều MOSFET công suất cần 10 V ở gate mới mở hết. Với 5 V chúng chỉ mở một phần, Rds(on) lớn, tỏa nhiệt và bơm không đủ công suất." },
    limits: ["Nếu MOSFET không mở hết, nó nóng lên do công suất tỏa ra P = I² × Rds(on). Cần kiểm tra nhiệt khi bơm chạy lâu.", "Phương án khác: dùng relay để đóng ngắt (không điều chỉnh được công suất bằng PWM, đóng ngắt chậm hơn), hoặc mạch cầu H nếu cần đảo chiều."],
    next: ["Điện trở kéo xuống ở gate dùng để làm gì?", "Điều gì xảy ra với bơm khi Uno đang khởi động và chân D5 chưa xác định mức?"],
    ask: [["Vì sao không nối bơm trực tiếp vào chân D5?", "Chân Uno chỉ cấp được dòng khoảng vài chục mA, còn bơm 12 V cần dòng lớn hơn nhiều, và tải cảm có thể làm hư hại chân vi điều khiển."]],
    refs: [["Wikipedia: MOSFET", "https://en.wikipedia.org/wiki/MOSFET"]]
  },
  "i2c": {
    hook: "Hai dây SDA và SCL nối được rất nhiều thiết bị. Làm sao chỉ hai dây mà không bị lẫn dữ liệu của các thiết bị?",
    why: [
      "I²C dùng một dây xung nhịp SCL do thiết bị chủ phát, và một dây dữ liệu SDA dùng chung. Mỗi thiết bị phụ có địa chỉ 7 bit. Thiết bị chủ bắt đầu bằng điều kiện START, gửi địa chỉ kèm một bit đọc hoặc ghi, và chỉ thiết bị có địa chỉ trùng mới trả lời bằng bit ACK. Sau đó các byte được truyền, mỗi byte kết thúc bằng một bit ACK.",
      "Hai dây ở dạng open-drain: mỗi thiết bị chỉ kéo đường xuống thấp, không ép lên cao. Điện trở kéo lên đưa đường về mức cao khi không ai kéo. Cách này cho phép nhiều thiết bị dùng chung đường mà không gây chập khi hai thiết bị nói cùng lúc.",
      "Trong dự án, ESP32 là thiết bị chủ (chân 21, 22, tốc độ 100 kHz) và Uno là thiết bị phụ địa chỉ 7. Bản tin là dãy byte cố định thay vì JSON, vì Uno chỉ có 2 KB RAM, không đủ chỗ cho bộ phân tích JSON."
    ],
    check: { q: "Trên bus I²C, điều gì xác định thiết bị nào sẽ nhận một khung dữ liệu?", opts: ["Địa chỉ 7 bit được gửi ngay sau điều kiện START", "Thứ tự cắm dây vào bo mạch", "Tên của thiết bị trong firmware"], a: 0, why: "Chỉ thiết bị có địa chỉ trùng với địa chỉ trong khung đầu mới ACK và nhận dữ liệu. Các thiết bị khác bỏ qua." },
    limits: ["Uno chạy ở 5 V còn ESP32 ở 3,3 V và chân GPIO của ESP32 không chịu được 5 V. Cần kiểm tra điện trở kéo lên của bus đang nối vào mức nào và có mạch chuyển mức hay không. Thư viện Wire của Uno bật sẵn điện trở kéo lên về 5 V nên nối trực tiếp có thể gây nguy hiểm cho ESP32.", "I²C chỉ dùng cho khoảng cách ngắn (trong cùng bo hoặc dây vài chục cm) vì điện dung của dây làm méo xung. Khoảng cách xa hơn nên dùng UART hoặc RS-485."],
    next: ["Phần cứng của nhóm đang xử lý khác biệt 5 V và 3,3 V như thế nào?", "Vì sao UART cần hai dây chéo còn I²C thì không?"],
    ask: [["Vì sao ESP32 là chủ và Uno là phụ mà không đảo lại?", "ESP32 có nhiều tài nguyên hơn và đã chủ động hỏi số đo theo chu kỳ. Uno có thể chỉ lo đo và điều khiển, không phải quản lý nhịp bus."]],
    refs: [["NXP: UM10204, đặc tả I²C", "https://www.nxp.com/docs/en/user-guide/UM10204.pdf"], ["Arduino: thư viện Wire", "https://www.arduino.cc/reference/en/language/functions/communication/wire/"]]
  },
  "byte": {
    hook: "Giá trị ADC là 610 nhưng một byte chỉ chứa tối đa 255. Vậy 610 được gửi đi như thế nào, và ghép lại ra sao?",
    lab: "binary",
    why: [
      "Một byte có 8 bit, mỗi bit là 0 hoặc 1, nên biểu diễn được 2^8 = 256 giá trị (0 đến 255). Số lớn hơn phải dùng nhiều byte. Với 2 byte (16 bit) biểu diễn được 0 đến 65535.",
      "610 trong hệ nhị phân là 0000 0010 0110 0010. Tách thành hai nửa: byte cao 0000 0010 = 0x02 và byte thấp 0110 0010 = 0x62. Ghép lại: byte cao × 256 + byte thấp = 2 × 256 + 98 = 610. Cách ghép này đòi hỏi hai bên thống nhất thứ tự byte (byte thấp trước hay byte cao trước). Trong khung của dự án, byte thấp đứng trước."
    ],
    check: { q: "Nhiệt độ 28,5 độ C được gửi dưới dạng số nguyên 285 trong hai byte. Byte cao và byte thấp lần lượt là bao nhiêu?", opts: ["Byte cao 1 và byte thấp 29", "Byte cao 28 và byte thấp 5", "Byte cao 2 và byte thấp 85"], a: 0, why: "285 = 1 × 256 + 29. Byte cao là 1, byte thấp là 29 (0x1D). Cách nhân 10 để tránh số thập phân là kỹ thuật phổ biến trong truyền dữ liệu nhỏ." },
    limits: ["Thống nhất thứ tự byte là bắt buộc. Nếu một bên hiểu byte cao trước, giá trị đọc được sai hoàn toàn mà không báo lỗi.", "Số âm dùng biểu diễn bù hai, và số thập phân dấu phẩy động chiếm 4 byte. Nhân 10 rồi dùng số nguyên là cách tiết kiệm."],
    next: ["Vì sao các lập trình viên dùng hệ 16 (hex) để viết byte?", "Giá trị 255 được dùng làm mã lỗi có an toàn không?"],
    ask: [["Giá trị lớn nhất của 2 byte là bao nhiêu?", "65535 (0xFFFF)."]],
    refs: [["Wikipedia: Endianness", "https://en.wikipedia.org/wiki/Endianness"]]
  },
  "xor": {
    hook: "XOR chỉ là một phép toán trên từng bit. Vì sao nó lại phù hợp để phát hiện dữ liệu bị sai?",
    lab: "xor",
    why: [
      "XOR cho kết quả 1 khi hai bit khác nhau. Áp dụng liên tiếp cho nhiều byte, mỗi cột bit của kết quả là tính chẵn lẻ của cột đó: bằng 1 nếu số bit 1 trong cột là lẻ. XOR của toàn bộ gói (kể cả byte checksum) luôn bằng 0 nếu dữ liệu nguyên vẹn.",
      "Nếu một bit bị đảo trên đường truyền, tính chẵn lẻ của cột đó đổi, nên checksum tính lại sẽ khác. Phép XOR có tính chất a XOR a = 0 và có tính giao hoán và kết hợp, nên thứ tự byte không ảnh hưởng đến kết quả (đây cũng là điểm yếu, xem Giới hạn)."
    ],
    check: { q: "Hai bit ở cùng một vị trí (cùng cột) của hai byte khác nhau cùng bị đảo. Checksum XOR của gói thay đổi thế nào?", opts: ["Không đổi, nên lỗi không bị phát hiện", "Thay đổi, vì có hai bit sai", "Thay đổi hai lần nên về lại giá trị cũ"], a: 0, why: "Mỗi cột bit đã bị đảo hai lần nên tính chẵn lẻ của cột không đổi. XOR không phát hiện được số chẵn lỗi trong cùng một cột." },
    limits: ["XOR không phát hiện: hai lỗi cùng một cột, hoán đổi vị trí hai byte. Chỉ phát hiện chắc chắn lỗi một bit.", "Phương án khác: CRC (kiểm tra dư vòng) phát hiện được lỗi chùm và hoán đổi byte. CRC-8 chỉ tốn thêm vài dòng code và là lựa chọn đúng nếu đường truyền nhiễu."],
    next: ["CRC tính bằng cách nào và vì sao mạnh hơn XOR?", "Trong I²C đã có bit ACK, vậy còn cần checksum để làm gì?"],
    ask: [["Vì sao dự án không dùng CRC?", "Dây I²C ngắn, nhiễu thấp, và XOR đủ để loại gói lỗi đơn giản với chi phí tính toán rất nhỏ trên Uno. Đây là lựa chọn đánh đổi, chưa phải tối ưu."]],
    refs: [["Wikipedia: Longitudinal redundancy check", "https://en.wikipedia.org/wiki/Longitudinal_redundancy_check"], ["Wikipedia: Cyclic redundancy check", "https://en.wikipedia.org/wiki/Cyclic_redundancy_check"]]
  },
  "checksum": {
    hook: "I²C đã có bit ACK cho từng byte. Vậy vì sao khung 11 byte vẫn cần thêm một byte checksum?",
    lab: "xor",
    why: [
      "Bit ACK chỉ cho biết thiết bị nhận có mặt và đã nhận byte, không cho biết giá trị byte có đúng không. Nhiễu điện từ có thể đảo bit giữa đường truyền mà ACK vẫn được trả.",
      "Checksum là một giá trị tóm tắt của cả khung. Bên gửi tính từ các byte rồi gửi kèm. Bên nhận tính lại từ các byte vừa nhận và so với checksum nhận được. Khác nhau nghĩa là có sai lệch và khung bị bỏ. Trong dự án, khung có độ dài đúng và byte mở đầu đúng cũng là các bước kiểm tra trước checksum."
    ],
    check: { q: "ESP32 nhận khung 11 byte từ Uno, có byte mở đầu 0xA1 đúng nhưng checksum tính lại khác checksum nhận được. ESP32 nên làm gì?", opts: ["Bỏ cả khung và chờ khung sau, không dùng giá trị nào trong khung", "Dùng các giá trị còn lại vì byte mở đầu đúng", "Sửa checksum cho khớp rồi dùng khung"], a: 0, why: "Không biết byte nào sai nên không giá trị nào đáng tin. Dữ liệu 2 giây sau sẽ có khung mới, nên bỏ khung lỗi gần như không tốn gì." },
    limits: ["Checksum chỉ phát hiện lỗi, không sửa được. Mã sửa lỗi (ví dụ Hamming) tốn nhiều byte hơn và không cần thiết khi có thể gửi lại.", "Mức bảo vệ phụ thuộc thuật toán: tổng đơn giản, XOR, CRC theo thứ tự tăng dần về khả năng phát hiện."],
    next: ["Có thể xảy ra trường hợp lỗi mà checksum không phát hiện ra không?", "Server có cần checksum cho bản tin MQTT không, vì TCP đã có checksum?"],
    ask: [["TCP và TLS có checksum không?", "TCP có checksum. TLS còn có mã xác thực bản tin (MAC) nên lỗi hoặc sửa đổi bị phát hiện. Đó là lý do bản tin MQTT qua TLS không cần thêm checksum riêng."]],
    refs: [["Wikipedia: Checksum", "https://en.wikipedia.org/wiki/Checksum"]]
  },
  "uno": {
    hook: "Uno chỉ có 2 KB RAM và không có mạng. Vì sao vẫn là thành phần giữ an toàn cuối cùng cho bơm?",
    why: [
      "Arduino Uno dùng vi điều khiển ATmega328P: 16 MHz, 32 KB flash, 2 KB RAM, hoạt động ở 5 V. Nó không có hệ điều hành, chương trình chạy trực tiếp và có thời gian đáp ứng dễ đoán. Việc đọc ADC, xuất PWM và đếm thời gian đều nằm trong chip, không phụ thuộc mạng.",
      "Vì Uno điều khiển bơm trực tiếp nên đặt các cơ chế tự bảo vệ ở đây: 8 giây không nhận lệnh thì tắt bơm, bơm chạy quá 60 giây thì cắt. Nếu Wi-Fi, server hoặc ESP32 gặp sự cố, nước vẫn không bị bơm mãi. Nguyên tắc: mức an toàn phải nằm gần thiết bị chấp hành nhất và không phụ thuộc vào phần có thể gặp sự cố."
    ],
    check: { q: "Server bị sập hoàn toàn khi bơm đang chạy. Cơ chế nào đảm bảo bơm sẽ dừng?", opts: ["Uno tự tắt bơm khi quá 8 giây không nhận được lệnh mới", "ESP32 gửi lệnh tắt thay cho server", "Bơm tự dừng vì hết nước"], a: 0, why: "Server gửi lại lệnh mỗi 3 giây làm tín hiệu còn sống. Khi tín hiệu này mất, Uno tự cắt bơm sau 8 giây mà không cần liên lạc với ai." },
    limits: ["Chỉ có 2 KB RAM nên không thể dùng chuỗi JSON dài hoặc thư viện nặng. Đây là lý do khung I²C dùng byte cố định.", "Phương án khác: dùng một ESP32 thay cho cả hai chip. Đơn giản hơn về phần cứng nhưng mất phần bảo vệ độc lập, vì khi chương trình mạng bị treo thì phần điều khiển bơm cũng treo."],
    next: ["Watchdog timer của ATmega328P giúp gì khi chương trình treo?", "Nếu Uno khởi động lại giữa lúc bơm chạy thì trạng thái chân D5 ra sao?"],
    ask: [["Vì sao không dùng một ESP32 duy nhất?", "Dùng được, và nhiều dự án làm vậy. Nhóm giữ hai chip vì Uno đã có sẵn và tách phần đo, bảo vệ khỏi phần mạng. Đây là một thiết kế có đánh đổi, không phải duy nhất đúng."]],
    refs: [["Arduino: Uno Rev3", "https://docs.arduino.cc/hardware/uno-rev3/"], ["Microchip: ATmega328P", "https://www.microchip.com/en-us/product/ATmega328P"]]
  },
  "esp32": {
    hook: "ESP32 mạnh hơn Uno rất nhiều nhưng dự án không để nó quyết định tưới. Điều gì quyết định việc đặt quyền ở đâu?",
    why: [
      "ESP32 có hai nhân Xtensa (đến 240 MHz), hàng trăm KB RAM, Wi-Fi 2,4 GHz và Bluetooth. Đủ sức chạy TLS, bộ phân tích JSON và ghi nhớ trạng thái. Điện áp hoạt động và mức logic là 3,3 V.",
      "Trong hệ thống, ESP32 là cổng kết nối: đổi khung byte của Uno thành JSON gửi lên MQTT, và đổi lệnh JSON thành khung byte gửi xuống Uno. Quyền quyết định tưới nằm ở server vì server có toàn bộ ngưỡng, chế độ, lịch sử và người dùng, và dễ sửa hơn nhiều so với nạp lại firmware."
    ],
    check: { q: "Vì sao chân GPIO của ESP32 không nên nối trực tiếp vào tín hiệu 5 V của Uno?", opts: ["Chân GPIO chỉ chịu được khoảng 3,3 V, điện áp cao hơn có thể làm hư hại chip", "Vì ESP32 không đọc được mức logic cao", "Vì Uno không tạo ra được 5 V ở chân số"], a: 0, why: "Chip ESP32 được chế tạo cho mức logic 3,3 V. Đưa 5 V vào chân GPIO có thể phá lớp bảo vệ và làm hư hại chân hoặc cả chip." },
    limits: ["Wi-Fi của ESP32 chỉ hỗ trợ băng tần 2,4 GHz. Nếu mạng chỉ phát 5 GHz thì thiết bị không kết nối được.", "Khi ESP32 vừa chạy Wi-Fi vừa dùng chân ADC2, kết quả ADC có thể không dùng được. Vì vậy phép đo cảm biến được đặt ở Uno."],
    next: ["Phần mềm của ESP32 xử lý đồng thời mạng và I²C như thế nào?", "Nếu ESP32 khởi động lại thì trạng thái nào được khôi phục?"],
    ask: [["ESP32 có thể tự tưới khi mất mạng không?", "Về kỹ thuật có thể, nhưng thiết kế hiện tại để Uno tắt bơm khi mất lệnh, vì quyết định tưới cần các thông số nằm ở server."]],
    refs: [["Espressif: tài liệu ESP-IDF cho ESP32", "https://docs.espressif.com/projects/esp-idf/en/latest/esp32/"]]
  },
  "firmware": {
    hook: "Firmware nạp một lần nhưng chạy mãi. Điều gì xảy ra nếu có lỗi trong firmware đang chạy ngoài vườn?",
    why: [
      "Firmware được biên dịch thành mã máy và ghi vào bộ nhớ flash của vi điều khiển. Khi cấp điện, chip bắt đầu chạy từ địa chỉ khởi động mà không cần hệ điều hành. Hàm setup() chạy một lần, rồi loop() lặp mãi.",
      "Vì firmware nằm ngoài vườn, việc sửa lỗi phải nạp lại bằng cáp hoặc cập nhật không dây (OTA). Do đó phần logic dễ thay đổi như ngưỡng và chế độ nên đặt ở server, còn firmware chỉ giữ phần ít đổi và cần an toàn."
    ],
    check: { q: "Ngưỡng độ ẩm 30% và 60% nằm ở server thay vì viết cứng trong firmware. Lợi ích chính là gì?", opts: ["Đổi ngưỡng từ giao diện web mà không phải nạp lại thiết bị", "Server tính nhanh hơn firmware", "Uno không đọc được số lớn hơn 30"], a: 0, why: "Tham số cần thay đổi thường xuyên nên đặt ở nơi dễ sửa. Nạp lại firmware ngoài vườn tốn công và có rủi ro." },
    limits: ["Lỗi firmware có thể khiến chip treo. Cần watchdog timer để tự khởi động lại khi chương trình không phản hồi.", "Phương án khác: cập nhật OTA cho ESP32 để sửa lỗi từ xa mà không cần cáp. Uno không hỗ trợ OTA mặc định."],
    next: ["Watchdog hoạt động như thế nào?", "Vì sao firmware nên tránh dùng delay() kéo dài?"],
    ask: [["Firmware khác phần mềm thông thường ở đâu?", "Firmware chạy trực tiếp trên phần cứng không có hệ điều hành, tài nguyên nhỏ và gắn chặt với thiết bị cụ thể."]],
    refs: [["Wikipedia: Firmware", "https://en.wikipedia.org/wiki/Firmware"]]
  },
  "mqtt": {
    hook: "HTTP đã có sẵn và phổ biến. Vì sao thiết bị IoT lại hay dùng MQTT thay vì HTTP?",
    why: [
      "MQTT chạy trên TCP và dùng mô hình publish và subscribe thông qua broker. Tiêu đề cố định chỉ 2 byte, và kết nối giữ mở liên tục nên không phải bắt tay lại mỗi lần gửi. Với thiết bị gửi số đo mỗi 2 giây, điều này tiết kiệm băng thông và điện năng hơn gửi yêu cầu HTTP mới mỗi lần.",
      "Quan trọng hơn là hướng chủ động: server có thể đẩy lệnh xuống thiết bị ngay khi cần vì thiết bị giữ sẵn một kết nối. Với HTTP thông thường, thiết bị phải hỏi liên tục (polling) để biết có lệnh mới, vừa chậm vừa tốn."
    ],
    check: { q: "Server muốn ra lệnh bơm cho ESP32 ngay lập tức. Điều nào giúp MQTT làm được điều này trong khi không cần mở cổng trên mạng nhà?", opts: ["ESP32 chủ động kết nối ra broker và giữ kết nối mở, lệnh đi xuống qua kết nối đó", "Server kết nối thẳng vào địa chỉ IP của ESP32", "ESP32 hỏi server mỗi 100 mili giây"], a: 0, why: "Kết nối được tạo từ ESP32 đi ra nên router cho phép. Broker dùng đúng kết nối đó để đẩy lệnh xuống, không cần mở cổng vào mạng nhà." },
    limits: ["MQTT không có sẵn xác thực mạnh hay mã hóa, phải dùng TLS và tên đăng nhập. Broker là điểm tập trung nên nếu broker ngừng hoạt động thì cả hai bên mất liên lạc.", "Phương án khác: HTTP kết hợp WebSocket, CoAP trên UDP cho thiết bị cực nhẹ, hoặc gọi trực tiếp HTTP nếu thiết bị chỉ cần gửi số đo thưa."],
    next: ["Vì sao nhiều dịch vụ MQTT dùng cổng 8883 cho TLS?", "Điều gì xảy ra khi broker khởi động lại?"],
    ask: [["MQTT có phải của riêng IoT không?", "Không. Nó được thiết kế ban đầu cho giám sát đường ống dầu từ xa qua vệ tinh, nơi băng thông đắt và không ổn định."]],
    refs: [["OASIS: MQTT 3.1.1", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "broker": {
    hook: "Nếu ESP32 và server muốn trao đổi, vì sao không cho chúng nói chuyện thẳng với nhau mà phải qua một máy trung gian?",
    why: [
      "Broker tách bên gửi khỏi bên nhận ở ba mặt: không cần biết địa chỉ của nhau, không cần cùng online một lúc (với retained hoặc phiên giữ lại) và không cần cùng tốc độ. Bên gửi chỉ cần biết tên topic và địa chỉ broker.",
      "Thiết bị nằm sau router của mạng nhà không có địa chỉ công khai, nên server không thể gọi vào. Cả hai chủ động nối ra broker công khai nên bài toán được giải quyết. Broker cũng là nơi tập trung kiểm tra tài khoản và quyền truy cập theo từng topic."
    ],
    check: { q: "ESP32 và server cùng kết nối tới broker. Điều nào đúng về cách chúng trao đổi?", opts: ["ESP32 không cần biết địa chỉ của server, chỉ cần publish đúng topic", "ESP32 phải biết địa chỉ IP của server", "Server phải chạy trong cùng mạng Wi-Fi với ESP32"], a: 0, why: "Đó là điểm mạnh của mô hình publish và subscribe: bên gửi và bên nhận chỉ chung tên topic." },
    limits: ["Broker là điểm đơn lỗi và là nút nghẽn. Dịch vụ miễn phí có giới hạn số kết nối, lưu lượng và thời gian giữ bản tin.", "Phương án khác: chạy broker riêng (ví dụ Mosquitto) trên máy của nhóm, hoặc cụm broker có dự phòng."],
    next: ["Broker xử lý hàng triệu kết nối như thế nào?", "Dữ liệu qua broker có bị broker đọc được không?"],
    ask: [["Broker có lưu bản tin không?", "Mặc định chỉ giữ bản tin retained, và bản tin QoS 1 hoặc 2 cho phiên chưa kết nối lại. Phần lớn bản tin chuyển đi rồi bỏ."]],
    refs: [["OASIS: MQTT 3.1.1", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "emqx": {
    hook: "Vì sao nhóm chọn dịch vụ đám mây thay vì tự chạy Mosquitto trên laptop?",
    why: [
      "Dịch vụ EMQX Cloud Serverless có địa chỉ công khai ổn định, hỗ trợ TLS và tài khoản truy cập, nên ESP32 và server ở những mạng khác nhau đều kết nối được mà không cần mở cổng hay cấu hình router.",
      "Laptop thay đổi địa chỉ khi đổi mạng và thường tắt khi mang đi, còn dịch vụ đám mây chạy liên tục. Đổi lại, nhóm phụ thuộc vào dịch vụ bên thứ ba và hạn mức miễn phí."
    ],
    check: { q: "Lý do chính khiến broker đám mây tiện hơn broker trên laptop cho nhóm là gì?", opts: ["Có địa chỉ công khai cố định để thiết bị ở bất kỳ mạng nào cũng kết nối được", "Broker đám mây nhanh hơn gấp nhiều lần", "Broker trên laptop không hỗ trợ MQTT"], a: 0, why: "Vấn đề cốt lõi là khả năng truy cập từ mạng khác chứ không phải tốc độ. Broker trên laptop đòi hỏi địa chỉ cố định hoặc chuyển cổng." },
    limits: ["Gói miễn phí có hạn mức (kết nối, lưu lượng, thời gian). Cần xem điều khoản hiện hành của nhà cung cấp.", "Phương án khác: Mosquitto tự chạy trên máy chủ riêng, HiveMQ Cloud và các dịch vụ tương tự."],
    next: ["Vì sao cần tên đăng nhập riêng cho thiết bị và cho server?", "Có cách nào giới hạn mỗi tài khoản chỉ được publish vào topic của mình?"],
    ask: [["Serverless nghĩa là không có máy chủ?", "Máy chủ vẫn tồn tại nhưng nhà cung cấp quản lý. Người dùng chỉ trả theo mức dùng và không phải cấu hình máy."]],
    refs: [["EMQX: tài liệu", "https://docs.emqx.com/en/"]]
  },
  "topic": {
    hook: "Tên topic trông như đường dẫn thư mục. Vì sao thiết kế như vậy, và vì sao cần tiền tố btl/tuoicay03/?",
    why: [
      "Topic là chuỗi phân cấp, các mức cách nhau bằng dấu gạch chéo. Phân cấp cho phép đăng ký theo nhóm bằng ký tự đại diện: dấu cộng thay một mức, dấu thăng thay mọi mức phía sau. Ví dụ đăng ký btl/tuoicay03/# nhận được mọi topic của thiết bị.",
      "Tiền tố btl/tuoicay03/ gồm tên dự án và mã thiết bị. Broker miễn phí được dùng chung nhiều người, nên tiền tố riêng tránh trùng topic với nhóm khác. Với nhiều thiết bị, mỗi thiết bị có một nhánh riêng và server đăng ký bằng ký tự đại diện."
    ],
    check: { q: "Có thêm một thiết bị mới mã tuoicay04. Server muốn nhận số đo của cả hai thiết bị bằng một lần đăng ký. Cách đăng ký nào phù hợp?", opts: ["btl/+/sensor", "btl/tuoicay03/sensor", "btl/sensor/#"], a: 0, why: "Dấu cộng khớp đúng một mức, nên btl/+/sensor khớp cả btl/tuoicay03/sensor và btl/tuoicay04/sensor." },
    limits: ["Topic không có kiểm soát quyền truy cập sẵn. Nếu ai cũng đăng ký được btl/# thì đọc được mọi thứ. Cần danh sách quyền (ACL) ở broker.", "Đặt tên phải ổn định vì đổi tên topic đồng nghĩa phải đổi cả firmware và server."],
    next: ["ACL của EMQX giới hạn quyền publish và subscribe thế nào?", "Nên đặt tên topic theo thiết bị hay theo loại dữ liệu?"],
    ask: [["Topic có phân biệt chữ hoa chữ thường không?", "Có. btl/Sensor và btl/sensor là hai topic khác nhau."]],
    refs: [["OASIS: MQTT 3.1.1, topic", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "publish": {
    hook: "ESP32 publish số đo nhưng không biết ai đang nghe. Điều gì xảy ra nếu không có ai subscribe?",
    why: [
      "Publish gửi bản tin kèm tên topic cho broker. Broker tra danh sách đăng ký, chuyển bản tin cho từng bên khớp topic rồi xong việc. Nếu không ai đăng ký, bản tin bị bỏ (trừ khi là retained) và bên gửi không được báo gì.",
      "Điều này làm bên gửi hoàn toàn độc lập với bên nhận: thêm một bên nghe (ví dụ một chương trình ghi log) không cần sửa gì ở ESP32."
    ],
    check: { q: "Server đang tắt trong lúc ESP32 publish số đo QoS 0 không retained. Số đo đó sẽ ra sao?", opts: ["Bị mất, vì không có bên nhận và broker không lưu", "Được broker giữ lại và gửi khi server bật", "ESP32 gửi lại mọi bản tin khi server bật"], a: 0, why: "Broker chỉ chuyển cho bên đang đăng ký. Với số đo, 2 giây sau có số mới nên mất một mẫu không quan trọng." },
    limits: ["Bên gửi không biết bản tin có được nhận hay không (trừ khi dùng QoS cao hơn, và QoS cũng chỉ xác nhận broker đã nhận, không xác nhận bên cuối đã nhận). Vì vậy lệnh quan trọng cần cơ chế xác nhận riêng, như cmdId và pump/state."],
    next: ["Vì sao lệnh bơm cần báo cáo riêng thay vì chỉ dựa vào QoS?", "Giới hạn kích thước của một bản tin MQTT là bao nhiêu?"],
    ask: [["Publish có chặn chương trình không?", "Phụ thuộc thư viện. Thông thường lệnh chỉ ghi vào bộ đệm gửi rồi trả về ngay."]],
    refs: [["OASIS: MQTT 3.1.1", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "subscribe": {
    hook: "Sau khi subscribe, bản tin tự chảy về. Còn khi kết nối bị đứt rồi nối lại thì đăng ký có còn không?",
    why: [
      "Subscribe báo cho broker rằng client muốn nhận mọi bản tin khớp một topic. Broker lưu danh sách này gắn với phiên kết nối. Với phiên sạch (clean session), khi kết nối đứt thì danh sách bị xóa, nên sau khi nối lại, client phải subscribe lại.",
      "Vì vậy trong firmware và server, việc đăng ký nằm trong đoạn xử lý sự kiện đã kết nối, không chỉ ở lúc khởi động. Nếu đặt sai chỗ, thiết bị nối lại được nhưng không nhận lệnh."
    ],
    check: { q: "ESP32 mất Wi-Fi rồi nối lại và nối lại cả broker thành công. Vì sao vẫn có thể không nhận được lệnh bơm?", opts: ["Phiên cũ đã bị xóa và firmware chưa subscribe lại sau khi nối lại", "Broker từ chối mọi lệnh sau khi client nối lại", "Lệnh bơm bị mã hóa bằng khóa cũ"], a: 0, why: "Kết nối mới là phiên mới, danh sách đăng ký chưa có gì. Cần subscribe lại trong xử lý sự kiện kết nối." },
    limits: ["Phiên giữ lại (clean session = false) cho phép broker nhớ đăng ký và giữ bản tin QoS 1 trong lúc client offline, nhưng tốn bộ nhớ của broker và cần mã client ổn định."],
    next: ["Phiên giữ lại hữu ích khi nào?", "Có nên subscribe dấu thăng để nhận mọi thứ không?"],
    ask: [["Có thể subscribe nhiều topic không?", "Có, một client có thể có nhiều đăng ký đồng thời."]],
    refs: [["OASIS: MQTT 3.1.1", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "qos": {
    hook: "Vì sao không dùng QoS cao nhất cho mọi bản tin cho chắc chắn?",
    lab: "qos",
    why: [
      "QoS 0 gửi một lần, không xác nhận: nhanh, nhẹ, có thể mất. QoS 1 yêu cầu bên nhận trả PUBACK, nếu không thấy thì gửi lại, nên bản tin đến ít nhất một lần nhưng có thể đến trùng. QoS 2 dùng bắt tay bốn bước để đến đúng một lần, nặng nhất.",
      "Mỗi mức cao hơn tốn thêm gói tin, thêm bộ nhớ chờ xác nhận và thêm độ trễ khi đường truyền xấu. Với số đo gửi 2 giây một lần, mất một mẫu không đáng kể và mẫu mới sẽ thay thế, nên QoS 0 là hợp lý. Với yêu cầu đổi Wi-Fi hiếm gặp và quan trọng, QoS 1 đáng giá."
    ],
    check: { q: "Bản tin lệnh dùng QoS 1 được nhận hai lần do gửi lại. Điều gì giúp việc nhận trùng không gây hại?", opts: ["Lệnh có cmdId và ESP32 chỉ xử lý cmdId mới", "QoS 1 tự loại bản trùng", "Bơm tự bỏ qua lệnh thứ hai"], a: 0, why: "QoS 1 cho phép trùng. Hệ thống cần tính lũy đẳng ở tầng ứng dụng: nhận cùng cmdId lần nữa thì không thực hiện lại." },
    limits: ["QoS chỉ bảo đảm chặng gần nhất (client đến broker hoặc broker đến client), không bảo đảm đầu cuối.", "Phương án khác: dùng QoS 0 kèm cơ chế gửi lại ở tầng ứng dụng (như server gửi lại lệnh mỗi 3 giây trong dự án)."],
    next: ["Khi nào cần QoS 2?", "Vì sao server gửi lại lệnh mỗi 3 giây thay vì dựa vào QoS 1?"],
    ask: [["Nếu dùng QoS 1 thì có cần cmdId không?", "Có, vì QoS 1 chỉ lo việc đến nơi, không cho biết thiết bị đã thực hiện lệnh hay chưa và không chống trùng."]],
    refs: [["OASIS: MQTT 3.1.1, QoS", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "retained": {
    hook: "Server vừa khởi động chưa nghe được gì từ thiết bị. Làm sao nó biết thiết bị đang online hay offline ngay lập tức?",
    why: [
      "Bản tin retained được broker lưu lại làm giá trị cuối của topic. Bất cứ client nào subscribe sau đó nhận ngay bản tin này. Như vậy server biết trạng thái hiện tại mà không phải chờ thiết bị gửi lần kế tiếp.",
      "Trong dự án, topic status mang giá trị online hoặc offline và là retained. Khi ESP32 kết nối, nó publish online. Khi ESP32 mất đột ngột, broker publish offline thay mặt (Last Will). Mỗi topic chỉ giữ một bản tin retained, bản mới ghi đè bản cũ."
    ],
    check: { q: "Vì sao topic sensor không nên đặt retained?", opts: ["Bản retained có thể là số đo cũ rất lâu, server mới khởi động sẽ tưởng là mới", "Retained làm tăng tốc độ gửi", "Broker không cho phép retained với số"], a: 0, why: "Retained không có thời hạn. Dùng cho dữ liệu trạng thái chậm đổi thì tốt, dùng cho số đo thì bản tin cũ có thể gây hiểu nhầm." },
    limits: ["Để xóa bản retained phải publish một bản tin rỗng retained vào cùng topic.", "Bản retained cũ có thể tồn tại sai: thiết bị đã bị gỡ nhưng broker vẫn giữ online. Last Will giải quyết vấn đề này."],
    next: ["Làm sao xóa một bản retained?", "Last Will phối hợp với retained thế nào?"],
    ask: [["Retained khác lưu vào cơ sở dữ liệu thế nào?", "Retained chỉ giữ một giá trị cuối cho mỗi topic, không có lịch sử và không truy vấn được."]],
    refs: [["OASIS: MQTT 3.1.1", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "lastwill": {
    hook: "Thiết bị mất điện đột ngột thì không thể gửi lời báo offline. Vậy ai báo thay, và dựa vào đâu mà biết nó đã mất?",
    why: [
      "Khi kết nối, client gửi kèm một bản tin Last Will (topic, nội dung, mức retained) cho broker giữ. Nếu client đóng kết nối đúng cách bằng gói DISCONNECT thì bản tin này bị hủy. Nếu kết nối bị cắt đột ngột, broker đăng bản tin này thay.",
      "Broker phát hiện mất kết nối nhờ keepalive: client hứa gửi ít nhất một gói trong mỗi khoảng keepalive, và broker coi là mất nếu im lặng quá 1,5 lần khoảng đó. Dự án đặt keepalive 15 giây nên thời gian phát hiện khoảng 22 giây. Số này là sự đánh đổi: đặt nhỏ thì phát hiện nhanh nhưng tốn gói tin và dễ báo nhầm khi mạng chập chờn."
    ],
    check: { q: "ESP32 đặt keepalive 15 giây và bị rút điện. Khoảng bao lâu sau broker đăng bản tin Last Will?", opts: ["Khoảng 22 giây, bằng 1,5 lần keepalive", "Ngay lập tức, vì mất điện", "Sau đúng 15 giây"], a: 0, why: "Theo đặc tả MQTT, broker chờ 1,5 lần keepalive trước khi coi client đã mất. 1,5 × 15 = 22,5 giây." },
    limits: ["Last Will chỉ báo thiết bị mất kết nối với broker, không báo được lý do (mất điện, mất Wi-Fi hay lỗi chương trình).", "Thiết bị còn kết nối nhưng không gửi số đo vẫn cần kiểm tra riêng, nên server còn có timeout 7 giây cho số đo."],
    next: ["Vì sao cần cả Last Will và timeout số đo ở server?", "Đặt keepalive 5 giây thì điều gì đổi?"],
    ask: [["Last Will có đảm bảo gửi không?", "Không tuyệt đối. Nếu chính broker sập thì không ai gửi. Nhưng khi broker sống thì nó gửi theo cấu hình."]],
    refs: [["OASIS: MQTT 3.1.1, Will và keepalive", "https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html"]]
  },
  "tls": {
    hook: "Mã hóa thì dễ hiểu, nhưng làm sao ESP32 biết đang nói chuyện với đúng broker chứ không phải một máy giả mạo?",
    why: [
      "TLS làm hai việc: mã hóa dữ liệu và xác thực máy chủ. Khi bắt đầu, máy chủ gửi chứng chỉ chứa khóa công khai, được ký bởi một tổ chức cấp chứng chỉ (CA). Client kiểm tra chữ ký có do CA tin cậy tạo ra không, tên miền có khớp không và chứng chỉ còn hạn không. Sau đó hai bên thỏa thuận một khóa phiên rồi mã hóa dữ liệu bằng khóa đó.",
      "Việc kiểm tra thời hạn cần thời gian đúng. ESP32 không có đồng hồ thời gian thực chạy khi tắt nguồn, nên phải đồng bộ giờ qua NTP trước khi kết nối TLS."
    ],
    check: { q: "ESP32 khởi động, chưa đồng bộ giờ và có đồng hồ ở năm 1970. Điều gì xảy ra khi nó kết nối TLS có kiểm tra chứng chỉ?", opts: ["Kết nối thất bại vì chứng chỉ bị coi là chưa có hiệu lực", "Kết nối thành công nhưng không mã hóa", "Kết nối thành công bình thường"], a: 0, why: "Thời hạn của chứng chỉ được kiểm tra theo đồng hồ của thiết bị. Năm 1970 nằm trước ngày bắt đầu hiệu lực nên bị từ chối." },
    limits: ["Nếu firmware tắt kiểm tra chứng chỉ (chế độ không xác thực) thì dữ liệu vẫn mã hóa nhưng không chống được máy giả mạo xen giữa. Nên kiểm tra điều này trong mã nguồn của nhóm và lưu chứng chỉ gốc của CA nếu có thể.", "TLS tốn RAM (vài chục KB) và thời gian bắt tay vài trăm mili giây đến vài giây trên ESP32."],
    next: ["Khóa công khai và khóa bí mật khác nhau thế nào?", "Chứng chỉ gốc nên nhúng vào firmware như thế nào và hết hạn thì sao?"],
    ask: [["HTTPS và MQTT qua TLS có dùng cùng cơ chế không?", "Có. HTTPS chính là HTTP chạy trên TLS. MQTT qua TLS dùng cổng 8883 thay vì 1883."]],
    refs: [["RFC 8446: TLS 1.3", "https://www.rfc-editor.org/rfc/rfc8446"]]
  },
  "ntp": {
    hook: "Vì sao một thiết bị đo độ ẩm lại cần biết ngày giờ chính xác?",
    why: [
      "NTP đồng bộ giờ bằng cách hỏi máy chủ thời gian qua UDP cổng 123. Client ghi thời điểm gửi và nhận, máy chủ ghi thời điểm nhận và trả lời, từ bốn mốc đó tính độ lệch đồng hồ và độ trễ mạng, rồi chỉnh đồng hồ cục bộ.",
      "Ở dự án, lý do trực tiếp là TLS cần giờ đúng để kiểm tra hạn chứng chỉ. Lý do gián tiếp là mọi bản ghi lịch sử và thống kê theo thời gian đều cần mốc thời gian đúng."
    ],
    check: { q: "Dữ liệu nào trong dự án phụ thuộc trực tiếp vào việc đồng hồ ESP32 đúng?", opts: ["Kiểm tra hạn chứng chỉ khi kết nối TLS", "Giá trị ADC của cảm biến", "Địa chỉ I²C của Uno"], a: 0, why: "Chứng chỉ có ngày bắt đầu và ngày hết hạn, nên cần đồng hồ đúng để so sánh." },
    limits: ["Cần Internet để đồng bộ. Mất mạng thì đồng hồ trôi dần vì thạch anh không hoàn hảo, sai số vài chục phần triệu.", "Thời gian lưu trong cơ sở dữ liệu nên do server gán, không tin đồng hồ thiết bị."],
    next: ["Độ trễ mạng được loại trừ khi tính độ lệch đồng hồ như thế nào?", "Server lấy mốc thời gian từ đâu?"],
    ask: [["Có thể dùng đồng hồ thời gian thực (RTC) thay NTP không?", "Có, module RTC giữ giờ khi tắt nguồn nhờ pin. Vẫn nên hiệu chỉnh định kỳ."]],
    refs: [["RFC 5905: NTP v4", "https://www.rfc-editor.org/rfc/rfc5905"]]
  },
  "ssid": {
    hook: "Đổi Wi-Fi từ xa có rủi ro: nhập sai mật khẩu thì thiết bị mất liên lạc vĩnh viễn. Hệ thống tránh điều đó thế nào?",
    why: [
      "SSID là tên mạng. Để kết nối, thiết bị cần SSID và mật khẩu. Khi nhận yêu cầu đổi mạng, ESP32 thử nối mạng mới trong tối đa 20 giây. Thành công thì báo kết quả qua mạng mới. Thất bại thì nối lại mạng cũ và báo thất bại.",
      "Nhờ có bước quay lại mạng cũ, nhập sai mật khẩu chỉ làm yêu cầu thất bại chứ không làm thiết bị biến mất. Nếu mất mạng quá 60 giây, ESP32 mở điểm truy cập riêng để cấu hình tại chỗ."
    ],
    check: { q: "Server gửi yêu cầu đổi Wi-Fi với mật khẩu sai. Kết quả mong đợi của thiết kế là gì?", opts: ["ESP32 quay lại mạng cũ và báo thất bại", "ESP32 treo cho đến khi nhập đúng mật khẩu", "ESP32 tự thử mật khẩu khác"], a: 0, why: "Thiết kế bảo đảm mọi thay đổi có đường lui. Nếu mạng mới không dùng được thì khôi phục mạng đang chạy tốt." },
    limits: ["ESP32 chỉ hỗ trợ Wi-Fi 2,4 GHz, nên đổi sang mạng chỉ phát 5 GHz sẽ luôn thất bại.", "Mật khẩu mạng mới đi qua MQTT nên cần TLS. Không nên ghi nó vào nhật ký."],
    next: ["Vì sao chờ tối đa 20 giây mà không 5 giây?", "Điểm truy cập cấu hình tại chỗ có thể bị lạm dụng không?"],
    ask: [["Hai mạng cùng SSID có sao không?", "Có thể xảy ra, thiết bị sẽ kết nối vào điểm phát có tín hiệu mạnh hơn trong số các điểm cùng tên."]],
    refs: [["Wikipedia: Service set (802.11)", "https://en.wikipedia.org/wiki/Service_set_(802.11_network)"]]
  },
  "json": {
    hook: "Giữa Uno và ESP32 dùng khung byte, còn từ ESP32 trở lên dùng JSON. Vì sao không dùng một định dạng cho cả hai?",
    why: [
      "JSON là văn bản nên người đọc được, mọi ngôn ngữ đều có thư viện và thêm trường mới không gây lỗi cho bên cũ. Nhưng JSON tốn byte (tên trường lặp lại trong mỗi bản tin) và cần bộ phân tích tốn RAM. Khung byte cố định gọn hơn nhưng thêm trường phải sửa cả hai bên.",
      "Giữa Uno (2 KB RAM) và ESP32, khung byte cố định phù hợp. Từ ESP32 lên server, mạng và RAM dư dả hơn nên dễ đọc, dễ gỡ lỗi mới là ưu tiên."
    ],
    check: { q: "Vì sao server kiểm tra từng trường của JSON nhận được (kiểu, khoảng giá trị) trước khi dùng?", opts: ["Dữ liệu từ mạng có thể sai hoặc bị giả, không thể tin mặc định", "Vì JSON không thể chứa số", "Vì Node.js không đọc được JSON"], a: 0, why: "Bản tin MQTT là dữ liệu bên ngoài. Kiểm tra hợp lệ ở biên hệ thống giúp lỗi không đi sâu vào logic hoặc cơ sở dữ liệu." },
    limits: ["JSON không có kiểu thời gian hay số nhị phân, nên phải quy ước. Số thực có thể mất độ chính xác.", "Phương án khác: CBOR hoặc Protocol Buffers gọn hơn nhưng khó đọc bằng mắt thường."],
    next: ["Kích thước thực của bản tin sensor là bao nhiêu byte so với khung 11 byte?", "Khi nào nên chuyển sang định dạng nhị phân?"],
    ask: [["null trong JSON khác chuỗi rỗng thế nào?", "null nghĩa là không có giá trị, chuỗi rỗng là một giá trị chữ có độ dài 0."]],
    refs: [["RFC 8259: JSON", "https://www.rfc-editor.org/rfc/rfc8259"]]
  },
  "server": {
    hook: "Mọi quyết định tưới đều nằm ở server. Điều gì xảy ra với việc tưới nếu server tạm thời ngừng?",
    why: [
      "Server là chương trình chạy liên tục. Nó giữ trạng thái hiện tại trong bộ nhớ (số đo cuối, lệnh đang chờ, thời gian nghỉ) và dùng cơ sở dữ liệu cho phần cần lưu lâu dài. Mỗi khi có số đo mới, server tính mục tiêu (công suất bơm, màu đèn) và gửi lệnh nếu cần.",
      "Vì quyết định nằm ngoài vườn, thiết kế cần mức an toàn độc lập: nếu server ngừng thì Uno tự tắt bơm sau 8 giây. Cây có thể thiếu nước tạm thời nhưng không bị ngập vì bơm chạy mãi."
    ],
    check: { q: "Thiết kế chọn an toàn khi server ngừng bằng cách nào?", opts: ["Bơm tắt khi không còn nhận lệnh, thà không tưới còn hơn tưới mãi", "Bơm chạy tiếp theo lệnh cuối cùng", "ESP32 tiếp quản và tự quyết định tưới"], a: 0, why: "Thiết kế hướng đến trạng thái an toàn khi mất lệnh (fail-safe): trạng thái mặc định là tắt bơm." },
    limits: ["Server là điểm đơn lỗi cho logic tự động. Muốn tăng độ tin cậy cần chạy nhiều bản và chia sẻ trạng thái, hoặc đưa một phần logic xuống thiết bị.", "Server của nhóm chạy trên một máy duy nhất nên mất điện máy đó thì ngừng hoạt động tự động."],
    next: ["Làm thế nào nhiều bản server dùng chung trạng thái bơm?", "Nếu cần 20 vườn thì phần nào của server phải đổi?"],
    ask: [["Server có nhất thiết ở đám mây không?", "Không. Nó có thể chạy trên máy cá nhân hoặc Raspberry Pi ở nhà. Đám mây tiện vì luôn bật và có địa chỉ công khai."]],
    refs: [["Node.js: tài liệu API", "https://nodejs.org/docs/latest/api/"]]
  },
  "nodejs": {
    hook: "Một server phải giữ nhiều kết nối mở cùng lúc (MQTT, SSE, web). Node.js chỉ chạy một luồng chính, vậy làm sao đủ sức?",
    why: [
      "Node.js dùng vòng lặp sự kiện: một luồng chính xử lý các sự kiện lần lượt, còn các thao tác chờ (đọc mạng, truy vấn cơ sở dữ liệu) được giao cho hệ điều hành và báo lại khi xong, nên luồng chính không đứng chờ. Với hệ thống phần lớn thời gian chờ dữ liệu như thế này, một luồng đủ phục vụ nhiều kết nối.",
      "Đổi lại, nếu một xử lý tính toán nặng chiếm luồng chính thì mọi thứ khác bị chậm theo."
    ],
    check: { q: "Điều gì làm mất lợi thế của vòng lặp sự kiện trong Node.js?", opts: ["Một vòng lặp tính toán nặng chạy mãi trong luồng chính", "Có nhiều kết nối đang chờ dữ liệu", "Dùng hàm bất đồng bộ"], a: 0, why: "Luồng chính không thể xử lý sự kiện khác khi đang bận tính toán, nên mọi kết nối bị đứng." },
    limits: ["Không phù hợp cho tính toán nặng (xử lý ảnh, mã hóa lớn). Cần luồng phụ hoặc tiến trình riêng.", "Phương án khác: Python (asyncio), Go, hoặc Java cho hệ thống lớn hơn."],
    next: ["Hàm tick mỗi giây chạy trong luồng nào?", "Lỗi không bắt được trong một callback có làm sập cả server không?"],
    ask: [["Vì sao chọn JavaScript cho server?", "Cùng ngôn ngữ với giao diện web, và hệ sinh thái có sẵn thư viện MQTT, PostgreSQL."]],
    refs: [["Node.js: vòng lặp sự kiện", "https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick"]]
  },
  "database": {
    hook: "Server đã giữ số đo trong bộ nhớ. Vì sao vẫn phải có cơ sở dữ liệu?",
    why: [
      "Bộ nhớ của tiến trình mất khi server khởi động lại. Cơ sở dữ liệu ghi xuống đĩa nên dữ liệu tồn tại lâu dài và có thể truy vấn theo điều kiện (khoảng thời gian, tổng hợp). Nó cũng cho phép nhiều tiến trình dùng chung một dữ liệu và bảo đảm thao tác ghi không bị dở dang nhờ giao dịch.",
      "Dự án lưu số đo, lệnh, yêu cầu đổi Wi-Fi, tài khoản và phiên đăng nhập. Số đo chỉ ghi mỗi 30 giây hoặc khi công suất bơm đổi, để không tạo ra hàng chục nghìn dòng mỗi ngày mà vẫn giữ được các thay đổi quan trọng."
    ],
    check: { q: "Vì sao server chỉ ghi số đo mỗi 30 giây hoặc khi công suất bơm thay đổi mà không ghi mọi lần nhận?", opts: ["Giảm lượng dữ liệu mà vẫn giữ được các thời điểm quan trọng", "Cơ sở dữ liệu không ghi nhanh hơn 30 giây một lần", "Số đo giữa hai lần ghi luôn giống nhau"], a: 0, why: "Ghi mỗi 2 giây tạo khoảng 43 nghìn dòng mỗi ngày. Chọn thời điểm ghi theo ý nghĩa giúp tiết kiệm gói miễn phí mà vẫn giữ lịch sử đủ dùng." },
    limits: ["Ghi vào cơ sở dữ liệu có độ trễ và có thể thất bại. Thiết kế của nhóm giữ logic tưới trong bộ nhớ nên không phụ thuộc vào việc ghi thành công, nhưng đăng nhập và lịch sử sẽ không dùng được khi cơ sở dữ liệu ngừng.", "Dữ liệu chuỗi thời gian lớn nên dùng cơ sở dữ liệu chuyên cho chuỗi thời gian hoặc dọn dẹp định kỳ."],
    next: ["Chỉ mục (index) giúp truy vấn theo thời gian nhanh thế nào?", "Nếu cơ sở dữ liệu ngừng 5 phút thì hệ thống mất gì?"],
    ask: [["Cơ sở dữ liệu có thể thay bằng một file không?", "Với dữ liệu nhỏ và một tiến trình, file là đủ. Cơ sở dữ liệu có giá trị khi cần truy vấn linh hoạt, nhiều người dùng và an toàn khi ghi."]],
    refs: [["PostgreSQL: tài liệu", "https://www.postgresql.org/docs/"]]
  },
  "supabase": {
    hook: "Supabase có nhiều cách kết nối. Vì sao dự án chọn Session pooler?",
    why: [
      "Supabase cung cấp PostgreSQL được quản lý sẵn. Cơ sở dữ liệu giới hạn số kết nối đồng thời, nên có thêm bộ gom kết nối (pooler) đứng trước. Session pooler giữ một kết nối cho mỗi client trong suốt phiên, phù hợp với server chạy lâu dài như của nhóm. Transaction pooler chỉ giữ kết nối trong từng giao dịch, phù hợp môi trường serverless nhưng không dùng được một số tính năng của phiên.",
      "Kết nối trực tiếp thường dùng địa chỉ IPv6, nên mạng không hỗ trợ IPv6 cần dùng pooler."
    ],
    check: { q: "Server Node.js chạy liên tục trong nhiều giờ. Loại kết nối nào phù hợp nhất?", opts: ["Session pooler, vì server giữ kết nối lâu dài", "Mở kết nối mới cho mỗi lần ghi và đóng ngay", "Không cần kết nối, ghi trực tiếp vào đĩa của Supabase"], a: 0, why: "Server dài hạn nên giữ kết nối và tái sử dụng. Mở mới mỗi lần tốn thời gian bắt tay và dễ chạm giới hạn số kết nối." },
    limits: ["Gói miễn phí có hạn mức (dung lượng, kết nối, dự án tạm ngưng khi không hoạt động lâu). Cần xem điều khoản hiện hành.", "Phụ thuộc nhà cung cấp: dữ liệu vẫn là PostgreSQL chuẩn nên có thể chuyển sang nơi khác."],
    next: ["Dự án bị tạm ngưng sau thời gian không dùng thì khôi phục thế nào?", "Row Level Security bảo vệ dữ liệu thế nào?"],
    ask: [["Khóa nào được đặt trong trang web công khai?", "Chỉ khóa publishable (công khai). Khóa bí mật hoặc mật khẩu cơ sở dữ liệu không bao giờ được đặt trong mã chạy ở trình duyệt hoặc kho mã công khai."]],
    refs: [["Supabase: tài liệu", "https://supabase.com/docs"]]
  },
  "sql": {
    hook: "Truy vấn lấy giá trị thấp nhất, cao nhất, trung bình trong 24 giờ chỉ cần một câu lệnh. Vì sao không tính trong code server?",
    why: [
      "SQL là ngôn ngữ khai báo: mô tả kết quả cần có (điều kiện, nhóm, tổng hợp) và để cơ sở dữ liệu tự chọn cách thực hiện, ví dụ dùng chỉ mục. Việc tổng hợp được thực hiện ngay tại nơi dữ liệu nằm nên không phải chuyển hàng nghìn dòng qua mạng rồi mới tính.",
      "Server dùng truy vấn có tham số ($1, $2) thay vì ghép chuỗi. Giá trị đi riêng với câu lệnh nên dữ liệu người dùng không thể biến thành mã SQL, ngăn kiểu tấn công SQL injection."
    ],
    check: { q: "Vì sao truy vấn có tham số an toàn hơn ghép chuỗi?", opts: ["Giá trị truyền riêng với câu lệnh nên không bị hiểu thành mã SQL", "Truy vấn có tham số chạy nhanh hơn gấp đôi", "Tham số được mã hóa bằng TLS riêng"], a: 0, why: "Khi ghép chuỗi, người dùng có thể nhập đoạn chữ làm thay đổi câu lệnh. Tham số được xử lý như dữ liệu thuần túy." },
    limits: ["Truy vấn tổng hợp trên bảng rất lớn chậm nếu thiếu chỉ mục theo thời gian.", "Phương án khác: bảng tổng hợp sẵn theo giờ hoặc ngày, cập nhật định kỳ."],
    next: ["EXPLAIN cho biết gì về một truy vấn?", "Vì sao cột thời gian cần chỉ mục?"],
    ask: [["SQL có phân biệt chữ hoa chữ thường không?", "Từ khóa thì không, nhưng tên bảng, cột và dữ liệu chuỗi có thể có tùy cấu hình."]],
    refs: [["PostgreSQL: tài liệu", "https://www.postgresql.org/docs/"]]
  },
  "api": {
    hook: "Giao diện web và server nói chuyện thế nào mà không cần biết bên trong của nhau?",
    why: [
      "API là hợp đồng giữa hai bên: địa chỉ, phương thức, dữ liệu gửi và dữ liệu nhận. Giao diện web chỉ cần biết PUT /api/pump nhận công suất và trả về kết quả. Server có thể đổi cách xử lý bên trong mà giao diện web không phải sửa miễn là hợp đồng không đổi.",
      "API cũng là nơi kiểm tra quyền: mỗi yêu cầu được kiểm tra phiên đăng nhập và vai trò, nên việc ẩn nút ở giao diện chỉ là tiện lợi chứ không phải bảo mật."
    ],
    check: { q: "Nút điều khiển bơm bị ẩn với người dùng thường trên giao diện. Vì sao server vẫn phải kiểm tra quyền khi nhận yêu cầu?", opts: ["Người dùng có thể gửi yêu cầu trực tiếp mà không qua giao diện", "Giao diện không ẩn được nút", "Server không biết nút đã bị ẩn"], a: 0, why: "Mã chạy ở trình duyệt nằm trong tay người dùng. Chỉ kiểm tra ở server mới đáng tin." },
    limits: ["API cần có phiên bản khi đổi hợp đồng, nếu không giao diện cũ sẽ lỗi.", "Cần giới hạn số lần gọi (rate limit) và kiểm tra dữ liệu đầu vào."],
    next: ["Mã trạng thái nào nên dùng khi người dùng không đủ quyền?", "Khi nào nên dùng PUT thay cho POST?"],
    ask: [["API có nhất thiết là REST không?", "Không. REST chỉ là một phong cách. GraphQL, gRPC hay MQTT cũng là cách giao tiếp."]],
    refs: [["MDN: HTTP", "https://developer.mozilla.org/en-US/docs/Web/HTTP"]]
  },
  "http": {
    hook: "HTTP là giao thức không nhớ gì giữa hai yêu cầu. Vậy làm sao server biết bạn đã đăng nhập?",
    why: [
      "Mỗi yêu cầu HTTP độc lập: server không tự nhớ yêu cầu trước đó. Để duy trì đăng nhập, server cấp một mã phiên trong cookie, trình duyệt tự gửi lại ở mọi yêu cầu sau, và server tra mã đó để biết ai đang gọi.",
      "Mã trạng thái cho biết kết quả: 200 thành công, 401 chưa đăng nhập, 403 đã đăng nhập nhưng không đủ quyền, 409 xung đột trạng thái (ví dụ bơm đang trong thời gian nghỉ). Phân biệt rõ giúp giao diện hiển thị đúng thông báo."
    ],
    check: { q: "Người dùng thường bấm điều khiển bơm. Server nên trả mã nào?", opts: ["403, vì đã đăng nhập nhưng không đủ quyền", "401, vì chưa đăng nhập", "404, vì không tìm thấy trang"], a: 0, why: "401 dành cho trường hợp chưa xác thực. Đã xác thực nhưng thiếu quyền là 403." },
    limits: ["HTTP thường (không TLS) để lộ cookie. Trang phải chạy trên HTTPS khi triển khai thật.", "Giao thức hỏi đáp một chiều nên cần SSE hoặc WebSocket để server chủ động gửi."],
    next: ["HTTP/2 khác HTTP/1.1 ở điểm nào?", "Vì sao dùng PUT cho cập nhật công suất?"],
    ask: [["Vì sao có mã 409?", "Để báo yêu cầu hợp lệ nhưng trạng thái hiện tại không cho phép thực hiện."]],
    refs: [["MDN: mã trạng thái HTTP", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Status"]]
  },
  "sse": {
    hook: "Làm sao trang web cập nhật số đo mới mà không phải tải lại và cũng không phải hỏi server liên tục?",
    why: [
      "Với SSE, trình duyệt gửi một yêu cầu HTTP thường, server giữ kết nối mở và gửi từng sự kiện dạng văn bản (text/event-stream) khi có dữ liệu mới. Trình duyệt có sẵn đối tượng EventSource tự xử lý việc đọc và tự nối lại khi mất kết nối.",
      "So với hỏi liên tục (polling), SSE giảm số yêu cầu và cho độ trễ thấp vì server đẩy ngay khi có số mới. So với WebSocket, SSE chỉ một chiều (server đến trình duyệt) nhưng đơn giản hơn, chạy trên HTTP thông thường. Chiều ngược lại (lệnh điều khiển) đã có HTTP."
    ],
    check: { q: "Vì sao SSE phù hợp cho việc hiển thị số đo mới trên web?", opts: ["Luồng dữ liệu chủ yếu một chiều từ server xuống trình duyệt và cần đẩy ngay", "SSE cho phép trình duyệt điều khiển thiết bị trực tiếp", "SSE không cần kết nối mạng"], a: 0, why: "Số đo là luồng một chiều. Lệnh bơm gửi bằng yêu cầu HTTP riêng nên không cần kênh hai chiều." },
    limits: ["Với HTTP/1.1, trình duyệt giới hạn khoảng 6 kết nối mỗi tên miền, nên mở nhiều tab SSE có thể chiếm hết.", "Phương án khác: WebSocket nếu cần hai chiều tần suất cao."],
    next: ["EventSource tự nối lại sau bao lâu?", "Server cần làm gì khi có hàng nghìn người xem cùng lúc?"],
    ask: [["Nếu proxy cắt kết nối rảnh thì sao?", "Server gửi các dòng bình luận định kỳ (heartbeat) để kết nối không bị coi là rảnh."]],
    refs: [["MDN: Server-sent events", "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events"]]
  },
  "cookie": {
    hook: "Cookie phiên có thuộc tính HttpOnly. Nó ngăn kiểu tấn công nào và vì sao điều đó quan trọng?",
    why: [
      "Cookie được trình duyệt gửi tự động trong mỗi yêu cầu tới đúng tên miền. HttpOnly làm mã JavaScript trong trang không đọc được cookie, nên kẻ chèn được mã độc vào trang (XSS) cũng không lấy được mã phiên. SameSite=Lax làm trình duyệt không gửi cookie trong các yêu cầu chéo trang thông thường, giảm nguy cơ tấn công CSRF. Secure chỉ cho phép gửi qua HTTPS.",
      "Ba thuộc tính này bổ sung cho nhau: HttpOnly chống đọc trộm, SameSite chống bị lợi dụng, Secure chống nghe lén trên đường."
    ],
    check: { q: "Trang web bị chèn một đoạn JavaScript lạ. Thuộc tính nào của cookie giúp mã phiên không bị đọc ra?", opts: ["HttpOnly", "SameSite", "Max-Age"], a: 0, why: "HttpOnly cấm mã JavaScript đọc cookie. SameSite xử lý bài toán khác là yêu cầu giả mạo từ trang khác." },
    limits: ["HttpOnly không chặn được việc mã độc dùng chính phiên của người dùng để gửi yêu cầu. Cần thêm kiểm tra đầu vào và chính sách nội dung.", "Cookie bị gửi theo mọi yêu cầu nên không nên chứa dữ liệu lớn."],
    next: ["CSRF hoạt động thế nào và SameSite chặn ra sao?", "Cookie khác localStorage thế nào về bảo mật?"],
    ask: [["Cookie có thể bị xóa không?", "Có, người dùng xóa được. Server cũng đặt hạn Max-Age để cookie tự hết hiệu lực."]],
    refs: [["MDN: Cookie", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies"]]
  },
  "hash": {
    hook: "Vì sao không dùng SHA-256 để băm mật khẩu mà phải dùng thuật toán chậm như scrypt?",
    why: [
      "Hàm băm thông thường như SHA-256 được thiết kế để nhanh. Kẻ tấn công có bản băm bị lộ có thể thử hàng tỉ mật khẩu mỗi giây bằng card đồ họa. scrypt cố ý làm chậm và đòi hỏi nhiều bộ nhớ cho mỗi lần tính, nên chi phí thử mỗi mật khẩu cao hơn rất nhiều, nhất là khi tấn công song song.",
      "Muối (salt) là giá trị ngẫu nhiên riêng cho mỗi người dùng, ghép vào mật khẩu trước khi băm. Hai người cùng mật khẩu vẫn có bản băm khác nhau, và bảng băm tính sẵn không dùng được."
    ],
    check: { q: "Hai người dùng có cùng mật khẩu. Nhờ muối, điều gì đúng về bản băm lưu trong cơ sở dữ liệu?", opts: ["Hai bản băm khác nhau", "Hai bản băm giống nhau", "Cả hai đều bằng 0"], a: 0, why: "Muối khác nhau cho kết quả băm khác nhau, nên kẻ tấn công không biết hai người dùng trùng mật khẩu và không dùng bảng tính sẵn được." },
    limits: ["Băm không thể thay thế mật khẩu mạnh: mật khẩu ngắn hoặc phổ biến vẫn bị đoán nhanh.", "Cần giới hạn số lần đăng nhập sai (dự án khóa 5 phút sau 5 lần sai) để chống dò mật khẩu qua mạng."],
    next: ["Hàm băm khác mã hóa ở điểm nào?", "Tham số chi phí của scrypt chọn thế nào?"],
    ask: [["Quên mật khẩu thì khôi phục được không?", "Không khôi phục được vì băm là một chiều. Chỉ có thể đặt mật khẩu mới."]],
    refs: [["Wikipedia: scrypt", "https://en.wikipedia.org/wiki/Scrypt"]]
  },
  "session": {
    hook: "Cơ sở dữ liệu lưu bản băm SHA-256 của mã phiên chứ không lưu mã phiên. Lợi ích là gì?",
    why: [
      "Mã phiên là một chuỗi ngẫu nhiên dài. Nếu cơ sở dữ liệu lưu nguyên mã phiên, ai đọc được bảng sessions có thể đặt mã đó vào cookie và đăng nhập thay người khác. Lưu bản băm thì kẻ đọc được bảng chỉ thấy bản băm, không suy ngược được mã. Khi có yêu cầu, server băm mã trong cookie rồi tra bản băm.",
      "Vì mã phiên đã ngẫu nhiên và dài nên băm nhanh bằng SHA-256 là đủ, không cần scrypt chậm như với mật khẩu do con người đặt. Phiên có thời hạn 12 giờ để mã bị lộ cũng chỉ dùng được trong thời gian giới hạn."
    ],
    check: { q: "Vì sao mật khẩu dùng scrypt còn mã phiên chỉ cần SHA-256?", opts: ["Mã phiên là chuỗi ngẫu nhiên dài nên không thể đoán, mật khẩu do người đặt dễ đoán hơn", "SHA-256 an toàn hơn scrypt", "Mã phiên ngắn hơn mật khẩu"], a: 0, why: "Sức mạnh của scrypt là làm chậm việc đoán. Với chuỗi ngẫu nhiên đủ dài, việc đoán đã không khả thi nên băm nhanh là đủ." },
    limits: ["Phiên trong bộ nhớ hay cơ sở dữ liệu đều cần cơ chế hủy khi đăng xuất hoặc đổi mật khẩu.", "Nếu cơ sở dữ liệu ngừng, mọi yêu cầu cần xác thực đều thất bại vì không tra được phiên. Đây là phụ thuộc đáng chú ý của thiết kế hiện tại."],
    next: ["Có nên lưu cache phiên trong bộ nhớ để giảm phụ thuộc cơ sở dữ liệu?", "JWT khác phiên phía server ở điểm nào?"],
    ask: [["Đăng xuất làm gì?", "Xóa bản ghi phiên ở server và yêu cầu trình duyệt xóa cookie."]],
    refs: [["MDN: Cookie và phiên", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies"]]
  },
  "nguong": {
    hook: "Hệ thống có hai ngưỡng (30% và 60%). Vì sao không dùng một ngưỡng, và hai ngưỡng này có phải là trễ (hysteresis) không?",
    lab: "soak",
    why: [
      "Điều khiển theo ngưỡng so sánh số đo với giá trị đặt để chọn hành động. Một ngưỡng duy nhất cho hai vùng. Hai ngưỡng chia thành ba vùng: khô, đủ ẩm, quá ẩm. Vùng giữa có nghĩa là không cần hành động, nhờ đó có thể báo đèn xanh và biết đất đang ở mức tốt.",
      "Cần phân biệt với hysteresis. Hysteresis dùng hai ngưỡng để tránh bật tắt liên tục quanh một điểm: bật khi dưới ngưỡng thấp và chỉ tắt khi vượt ngưỡng cao. Trong dự án, chế độ Tự động bơm khi đất dưới ngưỡng thấp và dừng ngay khi số đo từ ngưỡng thấp trở lên, nên hai ngưỡng ở đây chia vùng báo đèn, chưa phải hysteresis. Điều bảo vệ khỏi bơm bật tắt liên tục là thời gian nghỉ 60 giây sau mỗi đợt."
    ],
    check: { q: "Trong dự án, chế độ Tự động dừng bơm khi nào?", opts: ["Ngay khi độ ẩm đo được đạt từ ngưỡng thấp trở lên", "Chỉ khi độ ẩm vượt ngưỡng cao", "Sau đúng 10 giây"], a: 0, why: "Hàm quyết định chỉ bơm khi đèn đỏ (độ ẩm dưới ngưỡng thấp). Khi số đo không còn dưới ngưỡng thấp thì công suất về 0 và bắt đầu thời gian nghỉ." },
    limits: ["Điều khiển bật tắt quanh một ngưỡng dễ dao động nếu số đo nhiễu hoặc trễ. Giải pháp: hysteresis (bơm đến ngưỡng cao), lấy trung bình số đo, hoặc thời gian nghỉ như dự án.", "Phương án khác: bộ điều khiển tỉ lệ (PID) điều chỉnh công suất theo sai lệch, hoặc tưới theo lịch kết hợp cảm biến."],
    next: ["Nếu muốn bơm cho đến ngưỡng cao thì cần sửa hàm nào?", "Vì sao đất rất khô vẫn nên tưới từ từ?"],
    ask: [["Ngưỡng 30% và 60% có đúng cho mọi loại cây không?", "Không. Mỗi loại cây và loại đất cần mức khác nhau, nên ngưỡng là tham số chỉnh được trên giao diện."]],
    refs: [["Wikipedia: Bang-bang control", "https://en.wikipedia.org/wiki/Bang%E2%80%93bang_control"], ["Wikipedia: Hysteresis", "https://en.wikipedia.org/wiki/Hysteresis"]]
  },
  "soak": {
    hook: "Cảm biến chỉ cho biết đất ẩm ở chỗ nó cắm. Vì sao việc đó khiến hệ thống phải dừng chờ sau khi bơm?",
    lab: "soak",
    why: [
      "Nước từ vòi bơm phải thấm qua đất tới vị trí đầu dò, mất thời gian. Quá trình thấm là một hệ có độ trễ: số đo của cảm biến chạy theo độ ẩm thực với một khoảng chậm. Nếu cứ thấy số đo thấp là bơm tiếp, hệ thống bơm theo số liệu cũ và tưới quá mức rồi mới thấy số đo tăng.",
      "Thời gian nghỉ 60 giây sau mỗi đợt bơm tối đa 45 giây cho nước kịp lan tới đầu dò. Sau đó mới đo lại và quyết định có bơm tiếp hay không. Đây là cách đơn giản đối phó với độ trễ của hệ thống."
    ],
    check: { q: "Hệ thống không có thời gian nghỉ và số đo trễ so với độ ẩm thực. Điều gì có khả năng xảy ra nhất?", opts: ["Bơm chạy quá lâu và đất bị tưới quá mức", "Bơm không bao giờ chạy", "Số đo luôn bằng 0"], a: 0, why: "Số đo vẫn thấp trong khi nước đang thấm. Bộ điều khiển thấy thiếu nước nên tiếp tục bơm, đến khi số đo tăng thì độ ẩm thực đã vượt xa mức cần." },
    limits: ["Thời gian nghỉ cố định 60 giây không thích ứng với loại đất. Đất cát thấm nhanh, đất sét thấm chậm. Nên hiệu chỉnh theo thực tế.", "Phương án khác: đặt cảm biến ở nhiều độ sâu hoặc gần vòi, hoặc bộ điều khiển có mô hình trễ."],
    next: ["Làm sao đo độ trễ thực của đất đang dùng?", "Đặt cảm biến gần vòi hay xa vòi thì nên chọn thời gian nghỉ khác nhau thế nào?"],
    ask: [["Vì sao giới hạn mỗi đợt tối đa 45 giây?", "Để một lỗi (cảm biến kẹt giá trị thấp) không làm bơm chạy mãi. Đây là lớp bảo vệ thứ hai ngoài thời gian nghỉ."]],
    refs: [["Wikipedia: Time constant", "https://en.wikipedia.org/wiki/Time_constant"]]
  },
  "cmdid": {
    hook: "Server gửi lại lệnh bơm mỗi 3 giây. Nếu ESP32 làm lại mỗi lần thì sao, và cmdId giải quyết việc đó thế nào?",
    why: [
      "Lệnh được gửi lặp lại để Uno biết server vẫn hoạt động (tín hiệu còn sống). Nhưng mỗi bản sao không phải một lệnh mới. cmdId là mã của lệnh: chỉ khi công suất hoặc đèn đổi mới có cmdId mới, còn các bản gửi lại mang cmdId cũ.",
      "ESP32 so cmdId với cmdId vừa xử lý. Trùng thì chỉ chuyển tiếp cho Uno để giữ tín hiệu còn sống và không báo lại. Mới thì áp dụng rồi báo pump/state kèm cmdId. Server khớp báo cáo với lệnh theo cmdId, nên không nhầm báo cáo của lệnh cũ với lệnh mới."
    ],
    check: { q: "Server gửi lệnh A rồi nhanh chóng gửi lệnh B. Báo cáo thành công của lệnh A đến sau khi lệnh B đã gửi. Nhờ cmdId, server xử lý thế nào?", opts: ["Ghi nhận báo cáo cho lệnh A, không tính cho lệnh B", "Coi lệnh B đã thành công", "Bỏ qua mọi báo cáo"], a: 0, why: "cmdId liên kết báo cáo với đúng lệnh. Nếu thiếu, báo cáo muộn của lệnh cũ có thể bị hiểu nhầm là kết quả của lệnh mới." },
    limits: ["cmdId phải duy nhất. Dự án tạo từ tiền tố, thời gian và bộ đếm, đủ cho một thiết bị. Nhiều server cùng gửi thì cần cách sinh mã khác (UUID).", "cmdId không bảo đảm lệnh đến thật sự, chỉ giúp nhận biết. Vẫn cần timeout."],
    next: ["Idempotency là gì và vì sao nó quan trọng với lệnh có thể gửi trùng?", "Nếu hai người dùng cùng gửi lệnh một lúc thì thứ tự quyết định thế nào?"],
    ask: [["cmdId khác số thứ tự gói ở khung I²C không?", "Có. Số thứ tự trong khung I²C để biết Uno còn hoạt động. cmdId dùng để khớp lệnh và báo cáo giữa server và ESP32."]],
    refs: [["Wikipedia: Idempotence", "https://en.wikipedia.org/wiki/Idempotence"]]
  },
  "pending": {
    hook: "Lệnh đã gửi nhưng chưa có phản hồi. Giao diện nên hiển thị gì, và làm sao tránh người dùng bấm liên tục?",
    why: [
      "Hệ thống phân tán chạy bất đồng bộ: gửi lệnh và nhận kết quả là hai sự kiện cách nhau. Trạng thái pending biểu diễn khoảng thời gian ở giữa. Mỗi lệnh có vòng đời xác định: pending rồi một trong ba kết cục confirmed, failed hoặc timeout.",
      "Biểu diễn rõ trạng thái giúp giao diện không nói dối: chưa có phản hồi thì không hiển thị thành công. Nó cũng giúp server dọn dẹp, vì lệnh pending quá hạn chuyển thành timeout, tránh treo mãi."
    ],
    check: { q: "Giao diện hiển thị lệnh đã thành công ngay khi người dùng bấm nút. Vấn đề của cách này là gì?", opts: ["Thiết bị có thể chưa nhận hoặc từ chối lệnh nhưng giao diện đã báo thành công", "Giao diện chạy chậm hơn", "Server không nhận được lệnh"], a: 0, why: "Thành công chỉ được biết khi thiết bị xác nhận. Hiển thị sớm cho kết quả giả." },
    limits: ["pending lâu không có nghĩa lệnh chưa thực hiện. Có thể thiết bị đã thực hiện nhưng báo cáo mất. Giao diện nên diễn đạt trạng thái chưa xác nhận chứ không khẳng định thất bại.", "Phương án khác: gửi trạng thái thực tế định kỳ để server đối chiếu độc lập với báo cáo lệnh."],
    next: ["Nếu báo cáo bị mất nhưng bơm đã chạy thì hệ thống tự điều chỉnh thế nào?", "Có nên cho phép gửi lệnh mới khi lệnh trước còn pending?"],
    ask: [["Có thể hủy lệnh pending không?", "Không có cơ chế hủy. Lệnh mới thay thế lệnh cũ và lệnh cũ sẽ hết hạn."]],
    refs: [["Wikipedia: Eventual consistency", "https://en.wikipedia.org/wiki/Eventual_consistency"]]
  },
  "timeout": {
    hook: "Trong hệ thống phân tán, im lặng có thể là chậm hoặc thiết bị đã ngừng. Làm sao biết đã chờ đủ lâu?",
    why: [
      "Bên chờ không thể phân biệt phản hồi chậm với bên kia đã dừng. Timeout là quyết định thực tế: sau một khoảng nhất định thì coi như thất bại để hệ thống không chờ vô hạn và người dùng nhận được kết quả.",
      "Giá trị timeout là đánh đổi. Quá ngắn thì báo lỗi nhầm khi mạng chỉ hơi chậm. Quá dài thì người dùng chờ lâu và tài nguyên bị giữ. Lệnh bơm chờ 5 giây vì thao tác nhanh. Đổi Wi-Fi chờ 90 giây vì ESP32 có thể mất tới 20 giây để thử mạng mới, sau đó còn quay lại mạng cũ và báo kết quả."
    ],
    check: { q: "Lệnh bơm báo timeout sau 5 giây. Kết luận nào chính xác nhất?", opts: ["Chưa nhận được xác nhận trong 5 giây, bơm có thể đã chạy hoặc chưa", "Chắc chắn bơm không chạy", "Chắc chắn bơm đã chạy"], a: 0, why: "Timeout chỉ cho biết không có phản hồi. Trạng thái thật của bơm vẫn chưa biết, nên cần đối chiếu với số đo công suất thực tế báo về." },
    limits: ["Một giá trị cố định không phù hợp khi độ trễ mạng thay đổi nhiều. Có thể dùng thời gian chờ thích ứng hoặc thử lại có tăng dần khoảng cách.", "Timeout cũng cần cho phía thiết bị (8 giây không có lệnh), không chỉ phía server."],
    next: ["Backoff lũy thừa là gì?", "Nếu server và thiết bị dùng timeout khác nhau thì có rủi ro nào?"],
    ask: [["Vì sao hệ thống có nhiều timeout khác nhau (5, 7, 8, 22, 90 giây)?", "Mỗi con số bảo vệ một giao tiếp khác nhau với tốc độ và rủi ro khác nhau. Dùng chung một số sẽ vừa quá ngắn cho việc này vừa quá dài cho việc kia."]],
    refs: [["Wikipedia: Timeout (computing)", "https://en.wikipedia.org/wiki/Timeout_(computing)"]]
  },
  "null": {
    hook: "Vì sao không báo lỗi bằng cách gửi độ ẩm bằng 0 hoặc một số đặc biệt như 255?",
    lab: "soilchain",
    why: [
      "Độ ẩm 0% là số đo hợp lệ, và 255 trông giống một số. Dùng số thật làm mã lỗi khiến mọi bước sau phải nhớ ngoại lệ. Chỉ cần một chỗ quên là số lỗi lọt vào thống kê, biểu đồ hoặc quyết định tưới. null thuộc về kiểu riêng, không thể tính toán nhầm như số.",
      "Cách phát hiện lỗi cảm biến trong dự án dựa vào cơ chế điện: khi đầu dò bị rút khỏi module, điểm giữa mạch chia áp bị kéo lên gần Vcc nên ADC đọc gần 1023. Khi chập hoặc mất nguồn thì gần 0. Hai đầu dải này không thể là đất thực, nên ADC ≤ 3 hoặc ≥ 1020 được coi là lỗi và độ ẩm gửi đi là null."
    ],
    check: { q: "Cảm biến bị rút dây khiến ADC đọc 1023. Nếu firmware không kiểm tra thì hệ thống hiểu thế nào?", opts: ["Đất rất khô, và chế độ Tự động sẽ ra lệnh bơm liên tục", "Đất rất ướt, bơm dừng", "Hệ thống tự phát hiện lỗi cảm biến"], a: 0, why: "raw = 1023 ứng với 0% độ ẩm theo công thức hiệu chuẩn. Không có kiểm tra thì lỗi phần cứng bị hiểu là đất khô và gây bơm không cần thiết, đây là lý do cần loại giá trị ở hai đầu dải." },
    limits: ["Cảm biến lỗi nhưng vẫn cho giá trị trong dải hợp lệ (ví dụ kẹt ở 500) thì kiểm tra dải không phát hiện được. Cần thêm kiểm tra như giá trị không đổi quá lâu, hoặc giới hạn thời gian bơm tối đa (dự án có).", "Nhiều ngôn ngữ có kiểu Option hoặc Optional để buộc người viết xử lý trường hợp không có giá trị."],
    next: ["Làm sao phát hiện cảm biến kẹt giá trị mà vẫn hợp lệ?", "Server xử lý null trong thống kê thế nào để không làm lệch trung bình?"],
    ask: [["null và undefined trong JavaScript khác nhau thế nào?", "null là chủ định không có giá trị. undefined là chưa được gán. JSON chỉ có null."]],
    refs: [["MDN: null", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/null"]]
  }
};
