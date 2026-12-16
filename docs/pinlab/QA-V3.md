# PinLab V3.0 · Kiểm thử phòng mô phỏng

Ngày 16/12/2026 · Mốc GitHub trước thay đổi [a1add0e](https://github.com/ngocgia/PinLab/commit/a1add0e47baedf83647d4e93ec4065dac1819cea) · PL-019 đến PL-024

[Mở nhiệt kế](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#demo-dht22) tạo dự án S3 mới từ mẫu có sẵn và chạy ngay. Dùng **Nối dây → Cấu hình mẫu** để chọn bản C3, hai OLED hoặc hai LED và nút nhấn. Mở một dự án đã lưu để sửa tiếp bản nháp.

## Cách kiểm tra lại

Chạy từ thư mục gốc bằng Node.js 22 trở lên. Phiên này dùng Node.js 24.24.0. Không cần tải thêm thư viện để thử trình mô phỏng.

```sh
node --test test.mjs
node docs/pinlab/next.mjs --check
node docs/pinlab/next.mjs PL-024
```

Đạt 61/61 bài, gồm 42 bài từ V1–V2 và 19 bài V3. Kỳ vọng về khả năng chạy nhiều module được cập nhật trong [project.mjs](../../tests/project.mjs). [simulation.mjs](../../tests/simulation.mjs) đưa đồng hồ kiểm thử vào cùng bộ xử lý lệnh mà Web Worker sử dụng.

| Ca | Thao tác và kết quả quan sát |
| --- | --- |
| G · phân luồng | Trên hai hồ sơ bo, OLED #1 nhận `0x3C`, OLED #2 nhận `0x3D`. Quét thấy cả hai, sau khi xóa lần lượt còn một rồi không còn thiết bị. Hai TFT định tuyến theo CS. Sai mode hoặc DC báo đúng dòng. |
| G · phiên chạy | Chạy lại bỏ qua gói cũ và gói lặp. Tạm dừng giữ thời gian, tiếp tục không thêm bộ hẹn giờ thứ hai. Vòng lặp vô hạn, đầu vào sai loại, tràn hàng đợi và khung quá lớn bị chặn. Chạy lại được sau lỗi. |
| H · ngưỡng | Ở cả hai hồ sơ, 25 °C cho `OK`, 35 °C cho `HOT`, 28 °C trở về `OK`. Đúng 30 °C có cảnh báo. Đổi nhiệt độ giữa hai lần đọc chỉ thay đổi kết quả ở lần đọc tiếp theo. |
| H · nút và lỗi | Nhấn nút khi nóng giữ `HOT / MUTE` và tắt còi. Hạ nhiệt rồi tăng lại thì còi bật. Mất dữ liệu hiện `DHT ERROR`, hai giá trị đọc là `NaN` và còi tắt. Bỏ chọn lỗi phục hồi dữ liệu. Ép nhánh lỗi khởi tạo OLED hay I2C trong mẫu C3 vẫn cho cảnh báo độc lập. |
| GPIO và dữ liệu | Giữ nút làm bật hai LED. Sửa sketch có thể điều khiển từng LED độc lập. Nạp lại JSON có nháp chờ thao tác chạy. Đầu vào không gọi lại `setup()`. Phát lại cùng chuỗi có cùng thời điểm và kết quả. |

## Thử trong Chrome trên bản xem trước

- S3 với ST7789 và DHT22 ở 25 °C, chọn **35°**. Khung giây 2,0 báo nóng và bật còi. Nhấn nút cho mức LOW ở GPIO11. Lọc nhật ký **Còi chủ động** thấy đúng chuỗi LOW, HIGH, LOW. Tạm dừng ở giây 9,0, chọn **28°** vẫn giữ bản đọc 35 °C. Tiếp tục đến giây 10,0 nhận 28 °C. Giả lập mất tín hiệu rồi khôi phục ở 30 °C cho cảnh báo mới.
- Sửa `LIMIT_C` từ 30 thành 39 rồi bấm chạy ở 35 °C, còi tắt. Khôi phục 30 và chạy lại, còi bật. Xác nhận khi mở lại dự án nhiều thiết bị, trạng thái là **Sẵn sàng**.
- Giao diện 390 × 832 px trong khung trình duyệt hiển thị nhiệt kế, nút, trạng thái còi và nhật ký. Thử liên kết trực tiếp, chọn 35 °C và tắt tiếng. ST7789 giữ `HOT / MUTE`. Chưa thử trên điện thoại vật lý.
- C3 hiển thị hai địa chỉ trên hai Canvas độc lập. Mẫu C3 DHT22 và SSD1306 đọc được 25 °C. Đã đối chiếu clipboard của cả sketch và cấu hình PlatformIO có thư viện DHT. S3 bật và tắt hai LED theo nút. Mẫu SPI_MODE3 gốc vẫn mở được bản xem trước và chạy.
- Lỗi ban đầu `Illegal invocation` xuất hiện sau khung đầu tiên do gọi bộ hẹn giờ trình duyệt sai ngữ cảnh. Đã sửa trong `dist/sim/protocol.mjs`, thêm kiểm thử riêng và chạy lại trên Chrome.

## Lệnh Arduino được mô phỏng

| Nhóm | Hỗ trợ và giới hạn |
| --- | --- |
| Chương trình | `setup`, `loop`, hàm tự viết, biến, mảng một chiều, điều kiện, `for`, `while`, `delay`, `millis`, `micros`, `random` có thể tái hiện. Thời gian ảo có thể chậm khi tab ở nền. |
| GPIO, Serial | `pinMode`, `digitalWrite`, `digitalRead`, `INPUT_PULLUP`, `Serial.begin`, `print`, `println`, một phần `printf`. Trạng thái nút được giữ đến khi nhả. |
| I2C và SPI | `Wire.begin`, `beginTransmission`, `endTransmission`, `SPI.begin`, `Adafruit_ST7789.init`, `Adafruit_SSD1306.begin`. Kiểm tra khớp dây, mode, CS và địa chỉ. Không mô phỏng từng bit trên bus. |
| Hiển thị | `fillScreen`, `clearDisplay`, `display`, `setCursor`, `setRotation`, `setTextColor`, `setTextSize`, `print`, các lệnh vẽ điểm, đường, hình và `drawRGBBitmap` cho TFT. Xem danh sách chính xác trong [devices.mjs](../../dist/sim/devices.mjs). |
| DHT22 | `DHT(pin, DHT22)`, `begin`, `readTemperature`, `readHumidity`, `isnan`. Bộ nhớ mẫu riêng 2 giây mỗi cảm biến. Mẫu dùng cảm biến đầu tiên điều khiển màn hình và còi, các cảm biến còn lại ghi ra Serial. |
| Còi | Mô phỏng mức SIG bằng GPIO số. Tắt âm thanh mặc định, chọn **Âm thanh** để nghe khi còi bật. Âm thanh là tín hiệu minh họa. Chưa xác nhận âm lượng qua loa thật. |

## Nguồn tham khảo và giới hạn

- Hai mạch dưới đây là **lựa chọn GPIO cho ví dụ**. Nối theo ký hiệu tín hiệu và kiểm tra đúng phiên bản phần cứng. Không dùng vị trí trên bản vẽ để suy ra thứ tự chân linh kiện.
- [Adafruit DHTxx](https://learn.adafruit.com/dht/connecting-to-a-dhtxx-sensor) và [DHT.cpp](https://github.com/adafruit/DHT-sensor-library/blob/master/DHT.cpp) là cơ sở cho cách kéo lên DATA, thời gian lấy mẫu và lỗi đọc. [Ví dụ tầng đệm cho còi chủ động](https://docs.sunfounder.com/projects/fusion-hat/en/latest/project/active_buzzer.html) minh họa nguyên tắc điều khiển. PinLab giả định cụm còi có mạch đệm, ngõ logic 3,3 V kích HIGH. Phải kiểm tra module cụ thể trước khi nối. Không cấp tải còi từ GPIO.
- Đã thử **mô phỏng** trên hai hồ sơ. Chưa biên dịch bằng Arduino IDE hay PlatformIO, chưa nạp bo, đo điện hay xác nhận trên thiết bị vật lý. Xem thêm [giới hạn V2](QA-V2.md).

| Mạch nhiệt kế | Màn hình | DHT22 DATA | Còi SIG | Nút IN |
| --- | --- | --- | --- | --- |
| S3 | ST7789 MODE3, SCK 42, MOSI 41, RES 16, DC 17, bỏ CS và BLK | 12 | 11 | 10 |
| C3 | SSD1306 128 × 64, SDA 0, SCL 1, địa chỉ 0x3C | 6 | 7 | 3 |

Mẫu S3 gốc vẫn giữ RES 44 và DC 43. Mẫu nhiệt kế tách hai chân này khỏi UART0 để dùng Serial.
