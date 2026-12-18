# PinLab V3.6 · Node.js

Công cụ tiếng Việt để cấu hình GPIO và chạy thử mã Arduino cho ESP32-S3 N16R8 và ESP32-C3 Super Mini. Máy chủ Node.js cung cấp giao diện và API v1. Sơ đồ, soạn thảo, nháp và mô phỏng vẫn chạy trên trình duyệt. Không cần tài khoản dịch vụ hay khóa API khi chạy cục bộ.

[Mở PinLab](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site) · [Chạy ngay nhiệt kế DHT22](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#demo-dht22) · [Lệnh mô phỏng và kết quả kiểm thử](docs/pinlab/QA-V3.md)

Trong mẫu nhiệt kế, chọn **35°** rồi đợi lần đọc tiếp theo, tối đa 2 giây mô phỏng. Nhấn và nhả nút để tắt còi trong đợt nóng hiện tại. Chọn **28°** để hạ nhiệt. Sửa `LIMIT_C` ở trình soạn thảo và nhấn **Ctrl+Enter** để chạy từ đầu với ngưỡng mới. Âm thanh mặc định tắt.

## ST7789 từ firmware

[Vẽ bằng S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#tft-s3) · [Vẽ bằng C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#tft-c3) · [Kiểm thử V3.6](docs/pinlab/QA-V3.6.md)

Chọn **Chạy chip ảo** để xem từng hàng ảnh RGB565 do BIN phát qua GPIO. Đổi GPIO 1 sang Băng lam và chạy lại để so sánh. **Tải PNG** mở sau khi xác minh đủ 57.600 điểm ảnh. Hai mẫu dùng SPI_MODE3 bằng phần mềm, dành riêng cho chip ảo.

## Bàn đo GPIO trên chip ảo

[Đo trên ESP32-S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#scope-s3) · [Đo trên ESP32-C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#scope-c3) · [Kiểm thử và cách tái lập](docs/pinlab/QA-V3.5.md)

Chọn **Chạy chip ảo**. Kéo thanh trượt để xem sáu đường GPIO của BIN đo. Thử đổi SPI_MODE3 sang SPI_MODE0 hoặc chọn CS khác 10 để kiểm tra cảnh báo. **Tải JSON** lưu trạng thái, log UART và kết quả đối chiếu. Hai ảnh này phát SPI và I2C bằng phần mềm. Chưa xác minh hiển thị ST7789, phản hồi I2C hoặc bo thật.

## Thử firmware và chỉnh sửa mã

[Xưởng mã ST7789](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#workspace) · [Nhập BIN, GitHub hoặc ZIP](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#firmware) · [Chip ảo C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-c3) · [Chip ảo S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-s3) · [Kiểm thử và giới hạn](docs/pinlab/QA-V3.4.md)

Mở mẫu ST7789, nhấn **Chạy nhanh** rồi sửa `pins.h` để kiểm tra GPIO. Với mã của bạn, nhập URL kho công khai hoặc ZIP, chọn dự án và môi trường, bấm **Sửa bản sao**. Bấm vào tên tệp cạnh tín hiệu để đến đúng dòng. Xác nhận chân trước khi **Tạo mạch mới**. Có thể lưu một bản sao trên trình duyệt hoặc tải ZIP.

**Chạy nhanh** hỗ trợ một tập con Arduino C++. **Chạy chip ảo** chỉ mở cho hai BIN ST7789, hai BIN đo GPIO, hai BIN chẩn đoán UART và hai ảnh gộp đã kiểm chứng từ V3.3. Lần chạy đầu tải ESP-EMU 1.6.0 từ Espressif (khoảng 7,5 MB). Tệp cục bộ ở lại trên máy. Với BIN khác, PinLab phân tích và hiển thị báo cáo. Chưa hỗ trợ biên dịch hoặc nạp USB.

## Thư viện cá nhân

[Mở thư viện](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#library) · [Dùng V3.2 và kiểm tra kết quả](docs/pinlab/QA-V3.2.md)

Tạo module GPIO, I2C, SPI hoặc UART1 từ biểu mẫu hay trích đoạn datasheet. Kiểm tra nguồn và tín hiệu trên đúng phiên bản trước khi lưu. Hồ sơ cá nhân hỗ trợ sơ đồ và mã khởi tạo. Thư viện lưu trên trình duyệt, có thể nhập và xuất JSON. Mỗi dự án giữ định nghĩa riêng của module đã dùng.

## Cấu hình các module mới

[Mở mẫu GPS + microSD + RTC](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#gps-sd-rtc) · [Kết quả kiểm thử V3.1](docs/pinlab/QA-V3.1.md) · [Cách thêm loại module mới](docs/pinlab/ADD-MODULE.md)

Vào **Thêm module**, tìm theo tên IC hoặc giao tiếp. Chọn **Thêm vào mạch** hoặc **Tạo mạch mới**. Dùng **Viết mã** để sửa Arduino, xem bảng chân và tải ZIP theo bản đang sửa. **Xuất mã** cho phép chọn giữa bản sinh tự động và bản nháp.

V3.1 thêm GPS NEO-6M, microSD, DS3231, DS1307, SG90, A4988, INMP441, MAX98357A, Wi-Fi và Bluetooth LE. V3.2 bổ sung mô phỏng cho cả 10 cấu hình, gồm đầu vào ảo và các API trong ví dụ. Chức năng chạy thử chỉ mở khi mọi thiết bị của mạch đều có nhãn **Mô phỏng**. Mẫu Wi-Fi để trống thông tin mạng. Chỉ điền bí mật trên máy riêng sau khi tải mã.

## Hướng phát triển cho BIN, GitHub và ZIP

[Kế hoạch tích hợp firmware](docs/pinlab/FIRMWARE-PLAYGROUND.md) và [19 kịch bản kiểm tra](docs/pinlab/fixtures/firmware-cases.json). V3.3 hoàn thành PL-050–055. V3.4 hoàn thành PL-056–058. V3.5 hoàn thành PL-060 trong phạm vi đo tín hiệu phát trên hai mẫu. V3.6 hoàn thành PL-061. PL-059 chờ V4.

## Kế hoạch phát triển và bàn giao

Để tiếp tục dự án, đọc [hướng dẫn bàn giao](docs/pinlab/HANDOFF.md), [lộ trình từng chức năng](docs/pinlab/PinLab-ROADMAP.md) và [quy ước kỹ thuật](docs/pinlab/CONTRACTS.md). PL-001 đến PL-024 đã hoàn thành. V3.2 hoàn thành bảy việc MX đã chọn và PL-049 về thư viện cá nhân. V4 tạm dừng. Xem việc tiếp theo bằng Node.js từ thư mục gốc.

```sh
node docs/pinlab/next.mjs
```

## Chạy trên máy tính

Dùng Node.js 22 trở lên. Mở terminal tại thư mục gốc và chạy lệnh sau.

```sh
npm start
```

Mở [PinLab](http://127.0.0.1:3000/) hoặc [API](http://127.0.0.1:3000/api/v1/health). Máy chủ Node.js chạy được ngay từ mã nguồn. Dùng `npm start -- --port 8000` để giữ địa chỉ của bản Python trước đây. Dữ liệu trình duyệt phụ thuộc cả tên máy và cổng.

[Hướng dẫn Node.js, API và triển khai](docs/pinlab/NODEJS.md) có ví dụ PowerShell để lấy mẫu, kiểm tra GPIO và xuất Arduino, PlatformIO hoặc ZIP. Website công khai dùng Worker với cùng mã API. Giao diện chỉ gọi API để lấy mẫu công khai. Bản nháp, cấu hình riêng và BIN không tự động tải lên máy chủ.

## Cách sử dụng

1. Chọn bo mạch và loại module đầu tiên. Dùng **Thêm module** để thêm thiết bị. Ngoài 10 lựa chọn mới, danh mục có ST7789, SSD1306, quét I2C, DHT22, còi chủ động qua mạch đệm, LED có điện trở hạn dòng và nút nhấn thường hở. Giới hạn hiện tại là 16 module, một bus mỗi loại SPI, I2C, I2S và một GPS UART1.
2. Chọn module trên sơ đồ hoặc thanh tên. Đổi GPIO, địa chỉ, chế độ SPI. Khóa chân cần giữ khi sử dụng **Gợi ý chân**. Bấm vào tên lỗi để đến vị trí cần sửa. Chỉ áp dụng sau khi kiểm tra gợi ý. Phân biệt chân theo từng phiên bản trong **Vị trí chân** và **Tài liệu**.
3. Dùng nút **⋯** cạnh danh sách loại module để đặt tên, nhân bản hoặc xóa. Trên sơ đồ nhiều module, kéo từng khối hoặc dùng phím mũi tên khi khối đang có tiêu điểm. **Xếp gọn** căn lại vị trí. Ctrl+Z và Ctrl+Shift+Z hoàn tác và làm lại thay đổi nối dây.
4. Bấm vào tên dự án phía trên để đổi tên, mở bản cũ, lưu bản sao hoặc chuyển máy bằng JSON. PinLab tự lưu theo ID dự án trên trình duyệt này. Nhập JSON tạo bản sao, giữ nguyên dự án cũ. Chỉ chia sẻ tệp sau khi xem lại mã nháp. Bản nháp V1 vẫn nằm dưới khóa cũ và có thể mở từ mục **Bản nháp trước V2**.
5. Dùng **Viết & chạy** khi toàn mạch hỗ trợ mô phỏng. Ctrl+Enter chạy thử, Esc dừng. Tạm dừng cạnh đồng hồ, chỉnh đầu vào rồi tiếp tục. Lọc Serial Monitor theo thiết bị. Dùng **Cấu hình mẫu** để thử hai OLED, hai LED và nút nhấn hoặc nhiệt kế trên S3 và C3. Khi mã nháp lệch sơ đồ, có thể so sánh, giữ nháp hoặc lưu bản sao trước khi thay thế.
6. **Xuất mã** cho phép chọn mã từ sơ đồ hoặc bản nháp. Sao chép Arduino, platformio.ini, hoặc tải ZIP gồm `Arduino/PinLab/PinLab.ino`, `PlatformIO/src/main.cpp` và `PlatformIO/platformio.ini`. Mở đúng thư mục PlatformIO nếu dùng VS Code. Thư viện bổ sung do người dùng tự thêm vào mã nháp cần được khai báo thủ công.
7. Đường SCL/SDA của ST7789 là SCK/MOSI. Chỉ dùng chung SPI nếu mỗi thiết bị có chân CS điều khiển riêng. Đối với I2C, đổi dây bus tác động đến mọi thành viên, mỗi OLED cần địa chỉ thực khác nhau. Không tự đổi địa chỉ trên module bằng cách đổi giá trị trong PinLab.

## Phạm vi mô phỏng

Trình thông dịch chạy một tập con Arduino C++ trong Web Worker. Hỗ trợ hàm, biến, mảng một chiều, if, for, while, delay, millis, Serial, GPIO số, DHT22, SPI, quét I2C ảo và một số lệnh đồ họa Adafruit cho ST7789 và SSD1306. Có giới hạn độ dài chương trình, dữ liệu mỗi khung và số lệnh liên tiếp.

PinLab không tạo firmware và không đọc, nạp hay điều khiển bo thật. Thời gian, phông chữ, phép toán số, thư viện và thiết bị ngoại vi được mô phỏng gần đúng. Kết quả mô phỏng không đảm bảo mã sẽ biên dịch hoặc chạy trên phần cứng. Wi-Fi và Bluetooth chỉ dùng dữ liệu giả lập. Chưa hỗ trợ FreeRTOS, ngắt, lớp C++ tùy chỉnh hoặc thư viện tùy ý. Dùng Arduino IDE hoặc PlatformIO cho bước biên dịch và nạp thật.

## Mẫu chân

- Mẫu ST7789 240×240 trên S3 sử dụng SPI_MODE3, SCK 42, MOSI 41, RES 44, DC 43 và CS −1 cho màn không có CS. GPIO43 và GPIO44 dùng chung UART0. Ưu tiên RES 16, DC 17 nếu dùng cầu USB–UART. BLK cần đối chiếu mạch đèn nền.
- Tham chiếu S3 là DevKitC-1 dùng WROOM-1 N16R8 với 16 MB flash và 8 MB PSRAM. C3 tham chiếu Tenstar Robot V1601 với flash 4 MB. Kiểm tra đúng mã bo và phiên bản trước khi đấu dây.
- Chỉ dùng cấu hình nguồn cho mô-đun tương thích 3,3 V. Luôn ngắt nguồn trước khi thay đổi dây. Địa chỉ I2C trong trình mô phỏng là địa chỉ ảo.

## Kiểm thử

Chạy `npm test` để kiểm tra ứng dụng và HTTP Node. Cài công cụ đóng gói và kiểm tra thêm Worker bằng hai lệnh sau.

```sh
npm ci
npm run check
```

## Mã nguồn

`server.js` khởi động HTTP. `server/` chứa API và hai cách chạy Node.js hoặc Worker. `scripts/build.mjs` tạo bản Worker trong `dist/`. `web/` chứa giao diện, dữ liệu và quy tắc dùng chung.

| Tệp trong web | Chức năng |
| --- | --- |
| app.mjs, index.html, style.css, workspace.css | Kết nối các thao tác, trạng thái và bố cục |
| core/boards.mjs, core/catalog.mjs | Hồ sơ bo, chân, loại thiết bị và nguồn kỹ thuật |
| core/project.mjs, core/storage.mjs, core/history.mjs | Dữ liệu dự án V2, chuyển V1, lưu nháp và hoàn tác |
| modules/ | Hồ sơ mở rộng, tham số và mã Arduino của từng nhóm |
| core/validate.mjs | Tài nguyên, chẩn đoán và gợi ý |
| core/generate.mjs, core/thermometer.mjs, core/archive.mjs | Sinh mã toàn mạch, đọc nhiệt và đóng gói ZIP |
| core/examples.mjs, core/inputs.mjs | Mạch tham khảo và kiểm tra đầu vào mô phỏng |
| ui/ | Sơ đồ, bảng chân, dự án, xuất mã và kết nối trình soạn thảo |
| model.mjs, guide.mjs | API tương thích và mẫu mã một màn hình, hướng dẫn |
| diagram.mjs, pattern.mjs | Sơ đồ SVG và ảnh thử RGB565 |
| studio.mjs, studio.css | Trình soạn thảo và các ví dụ |
| import/, analysis/, ui/workbench.mjs | Nhập tệp, sửa bản sao, tìm GPIO và đối chiếu dòng mã |
| emulation/, ui/chip.mjs | Kiểm tra ảnh, chạy chip ảo và đọc UART |
| language.mjs, runtime.mjs, worker.mjs | Phân tích cú pháp và thông dịch trong worker |
| sim/protocol.mjs, sim/devices.mjs | Phiên chạy, đồng hồ, sự kiện, mô hình thiết bị |
| ui/run.mjs, ui/simulation.mjs, simulation.css | Quản lý worker và điều khiển thiết bị |
| screen.mjs | Mỗi màn hình dùng một Canvas |
| icons.mjs, mark.svg, Inter.woff2 | Biểu tượng và phông chữ |

Phông Inter đi kèm giấy phép SIL Open Font License trong [Inter-LICENSE.txt](web/Inter-LICENSE.txt).
