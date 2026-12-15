# PinLab

Công cụ tiếng Việt để cấu hình GPIO và chạy thử mã Arduino cho ESP32-S3 N16R8 và ESP32-C3 Super Mini. Ứng dụng tĩnh, dùng HTML, CSS và JavaScript thuần. Tất cả mã chạy trên trình duyệt. Không cần tài khoản dịch vụ hay khóa API khi chạy cục bộ.

## Kế hoạch phát triển và bàn giao

Để tiếp tục dự án, đọc [hướng dẫn bàn giao](docs/pinlab/HANDOFF.md), [lộ trình từng chức năng](docs/pinlab/PinLab-ROADMAP.md) và [quy ước kỹ thuật](docs/pinlab/CONTRACTS.md). Các phiên bản trong lộ trình là kế hoạch đề xuất. Xem việc tiếp theo bằng Node.js từ thư mục gốc.

```sh
node docs/pinlab/next.mjs
```

## Chạy trên máy tính

Cài Python 3, mở terminal ở thư mục gốc và chạy một trong các lệnh sau.

**Windows**

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

**Linux và macOS**

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Mở [trang nối dây](http://127.0.0.1:8000/) hoặc [trình soạn thảo](http://127.0.0.1:8000/#code). Trình duyệt cần hỗ trợ ES modules, Web Worker và Canvas. Mở bằng máy chủ HTTP để trình duyệt tải được các mô-đun và worker. Có thể triển khai nguyên thư mục `dist/` trên dịch vụ web tĩnh. Dịch vụ cần trả tệp `.mjs` với kiểu MIME JavaScript.

## Cách sử dụng

1. Chọn bo mạch, màn hình và GPIO. Xem cảnh báo, kiểm tra nhãn chân thực tế trong **Vị trí chân** và xem nguồn kỹ thuật trong **Tài liệu**.
2. Bấm **Viết & chạy**. Sửa `PinLab.ino` hoặc chọn một ví dụ như bóng nảy, màu TFT, ảnh RGB565, GPIO và Serial, bộ đếm OLED.
3. Bấm **Chạy thử** hoặc Ctrl + Enter. Theo dõi màn hình và Serial Monitor. Bấm vào thông báo lỗi để chọn dòng liên quan. Bấm **Dừng** hoặc Esc để ngắt chương trình.
4. Bản nháp nằm trong bộ nhớ trình duyệt theo cấu hình. Chuyển về đúng cấu hình để mở lại bản nháp. Tải bản đã sửa từ trình soạn thảo. Nút **Xuất mã** ở trang nối dây luôn sinh mã mới từ sơ đồ.
5. Với PlatformIO, đặt mã đã sửa vào `src/main.cpp` và đặt `platformio.ini` ở thư mục gốc dự án. Thêm thư viện vào cấu hình nếu tự thay đổi các phụ thuộc. Với Arduino IDE, dùng tệp `.ino` và cài các thư viện tương ứng.

## Phạm vi mô phỏng

Trình thông dịch chạy một tập con Arduino C++ trong Web Worker. Hỗ trợ hàm, biến, mảng một chiều, if, for, while, delay, millis, Serial, GPIO số, SPI, quét I2C ảo và một số lệnh đồ họa Adafruit cho ST7789 và SSD1306. Có giới hạn độ dài chương trình, dữ liệu mỗi khung và số lệnh liên tiếp.

PinLab không tạo firmware và không đọc, nạp hay điều khiển bo thật. Thời gian, phông chữ, phép toán số, thư viện và thiết bị ngoại vi được mô phỏng gần đúng. Kết quả mô phỏng không đảm bảo mã sẽ biên dịch hoặc chạy trên phần cứng. Chưa hỗ trợ Wi-Fi, Bluetooth, FreeRTOS, ngắt, lớp C++ tùy chỉnh hoặc thư viện tùy ý. Dùng Arduino IDE hoặc PlatformIO cho bước biên dịch và nạp thật.

## Mẫu chân

- Mẫu ST7789 240×240 trên S3 sử dụng SPI_MODE3, SCK 42, MOSI 41, RES 44, DC 43 và CS −1 cho màn không có CS. GPIO43 và GPIO44 dùng chung UART0. Ưu tiên RES 16, DC 17 nếu dùng cầu USB–UART. BLK cần đối chiếu mạch đèn nền.
- Tham chiếu S3 là DevKitC-1 dùng WROOM-1 N16R8 với 16 MB flash và 8 MB PSRAM. C3 tham chiếu Tenstar Robot V1601 với flash 4 MB. Kiểm tra đúng mã bo và phiên bản trước khi đấu dây.
- Chỉ dùng cấu hình nguồn cho mô-đun tương thích 3,3 V. Luôn ngắt nguồn trước khi thay đổi dây. Địa chỉ I2C trong trình mô phỏng là địa chỉ ảo.

## Kiểm thử

Dùng Node.js 22 trở lên, không cần cài thêm gói.

```sh
node --test test.mjs
```

## Mã nguồn

| Tệp trong dist | Chức năng |
| --- | --- |
| index.html, style.css, app.mjs | Giao diện và thao tác nối dây |
| model.mjs, guide.mjs | Dữ liệu bo, kiểm tra GPIO, sinh mã và nguồn tham khảo |
| diagram.mjs, pattern.mjs | Sơ đồ SVG và ảnh thử RGB565 |
| studio.mjs, studio.css | Trình soạn thảo và các ví dụ |
| language.mjs, runtime.mjs, worker.mjs | Phân tích cú pháp và thông dịch trong worker |
| screen.mjs | Mô phỏng màn hình với Canvas |
| icons.mjs, mark.svg, Inter.woff2 | Biểu tượng và phông chữ |

Phông Inter đi kèm giấy phép SIL Open Font License trong [Inter-LICENSE.txt](dist/Inter-LICENSE.txt).
