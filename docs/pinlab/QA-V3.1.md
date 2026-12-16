# PinLab V3.1 · Bảy nhóm mở rộng

Ngày 16/12/2026 · Mốc gốc [aac1d2f](https://github.com/ngocgia/PinLab/commit/aac1d2fa12a24233bfcef448fc21a2fe367ef178) · [Mở mạch GPS + microSD + RTC](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#gps-sd-rtc)

Phạm vi gồm cấu hình, sơ đồ logic, kiểm tra tài nguyên, nhập/xuất dự án, sinh và sửa mã, ZIP Arduino và PlatformIO. Mười hồ sơ mới đều đánh dấu chưa mô phỏng. Không có yêu cầu quyền vị trí, micro, tệp tùy ý, mạng Wi-Fi hoặc Bluetooth từ trang web. Mẫu không ghi dữ liệu GPS vào thẻ. Các ví dụ này minh họa khởi tạo và thao tác cơ bản.

| Nhóm và hồ sơ | Hành vi mã mẫu | Ràng buộc và nguồn |
| --- | --- | --- |
| GPS NEO-6M | Serial1, TinyGPSPlus, in tọa độ hợp lệ mới | [Waveshare UART GPS](https://www.waveshare.com/uart-gps-neo-6m.htm). TXD của GPS vào RX1, RXD nối TX1, 9600 baud mặc định. Bản khác phải xác minh nguồn và hướng tín hiệu. |
| microSD | Khởi tạo SPI, đọc dung lượng, không định dạng hoặc ghi | [Espressif SD SPI](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/sdspi_share.html). Cần MISO và CS riêng. Giữ tất cả CS ở mức cao trước giao dịch. Thử thẻ trước TFT. Nếu lỗi thẻ, không dùng tiếp màn cùng bus. |
| RTC DS3231 và DS1307 | Đọc thời gian nếu hợp lệ, không tự đặt giờ | [DS3231](https://learn.adafruit.com/adafruit-ds3231-precision-rtc-breakout/pinouts), [DS1307](https://www.analog.com/en/products/ds1307.html), [RTClib](https://github.com/adafruit/RTClib). Trùng 0x68 bị chặn. Hồ sơ DS1307 yêu cầu chuyển mức I2C hai chiều và nguồn 5 V riêng. |
| SG90 và A4988 | Khởi tạo servo với PWM tắt mặc định. A4988 giữ EN cao, có hàm phát một xung bước, không gọi tự động | [TowerPro](https://towerpro.com.tw/product/sg90-analog/), [điều khiển servo](https://www.pololu.com/blog/17/servo-control-interface-in-detail), [Pololu A4988](https://www.pololu.com/product/1182), [LEDC](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ledc.html). Chỉ mô tả giao diện logic. Phải kiểm tra nguồn tải, chống kích nhầm khi reset, mức tín hiệu và giới hạn dòng theo driver. |
| INMP441 và MAX98357A | Cài một driver I2S0, dừng trước khi gán chân, không tự thu hoặc phát. Dùng chung BCLK, WS và tần số | [INMP441](https://invensense.tdk.com/wp-content/uploads/2015/02/INMP441.pdf), [MAX98357A](https://learn.adafruit.com/adafruit-max98357-i2s-class-d-mono-amp/pinouts), [I2S ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/v4.4.7/esp32s3/api-reference/peripherals/i2s.html). Mic bên trái, kênh 32 bit. Đối chiếu chân SD của mic và SD/MODE của amp. |
| Wi-Fi | Chế độ STA, có thời gian chờ. Để trống SSID thì bỏ qua kết nối | [Arduino Wi-Fi](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/wifi.html). Chỉ điền bí mật ở bản riêng trên máy. Mã nháp nằm trong JSON và có thể được đưa vào ZIP. |
| BLE | Dịch vụ GATT chỉ đọc, mặc định tắt quảng bá | [Arduino BLE](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ble.html). Wi-Fi và BLE tích hợp không tốn GPIO. Khi dùng BLE trên C3, cấu hình PlatformIO chọn huge_app.csv cho flash 4 MB, không dành phân vùng OTA. |

Các giới hạn của PinLab là một bus mỗi loại SPI, I2C và I2S, một GPS trên UART1, một thẻ qua SD, một mic và một amp. Dùng tối đa 8 kênh LEDC trên S3 và 6 trên C3. Kiểm tra số GPIO thực tế và các chân dùng chung JTAG trước khi nối. Xem [hồ sơ bo](../../dist/core/boards.mjs). Không diễn giải giới hạn trong ứng dụng thành toàn bộ khả năng của chip.

## Kiểm thử mã và giao diện

- `node --test test.mjs` trên Node.js 24.24.0 đạt 79/79 bài gồm 61 bài cũ và 18 bài mới. Bao phủ tham số theo danh mục, tài nguyên, nhập JSON, ZIP, cấp và thu hồi MISO, địa chỉ trùng, thiếu CS, chuyển bo và phục hồi cấu hình, hai đầu I2S, giá trị mặc định và chặn mô phỏng.
- Đã thử riêng [ví dụ thêm module](ADD-MODULE.md) trong bản sao tạm. `node --test tests/extensions.mjs` đạt 19/19 gồm một bài tự nhận hồ sơ ví dụ.
- Chrome trên bản xem trước đã thử tìm GPS và tạo mạch mới trên C3, đổi 38400 baud, xem Arduino và PlatformIO. Trên S3, gán MISO vào GPIO12 trùng TXD tạo lỗi và chặn xuất, hoàn tác xóa lỗi. Đổi tần số mic sang 44100 Hz cập nhật amp và chỉ tạo một driver. Xem trạng thái Wi-Fi, BLE, servo và lỗi thiếu CS khi thêm thẻ vào mẫu TFT gốc.
- Chuyển dự án S3 có tám đường tín hiệu sang C3 từng bỏ sót nhóm chân JTAG ngoài. Gợi ý hiện ưu tiên chân thường, sau đó đến chân JTAG đã rà soát trong danh sách của bo và có lưu ý trước khi áp dụng. Đã thử chuyển sang C3 trong Chrome, áp dụng các chân được đề xuất, kiểm tra hết lỗi rồi đối chiếu clipboard Arduino và PlatformIO. Mẫu mô phỏng DHT22 vẫn đọc được giá trị ban đầu.

## Kiểm thử C++ cục bộ

```sh
node tests/export-sketches.mjs /tmp/pinlab-examples
```

Lệnh yêu cầu thư mục đích chưa tồn tại. Mỗi bo có 10 dự án đơn và 5 dự án ghép. Có thể mở một thư mục bất kỳ trong PlatformIO hoặc chạy `pio run -d /tmp/pinlab-examples/c3-field` ở nơi đã có toolchain và các thư viện.

| Tổ hợp | ESP32-S3 | ESP32-C3 |
| --- | --- | --- |
| 10 hồ sơ đơn lẻ | 10 ELF | 10 ELF |
| GPS + microSD + DS3231 | Đạt | Đạt |
| INMP441 + MAX98357A | Đạt | Đạt |
| SG90 + A4988 | Đạt | Đạt |
| Wi-Fi + BLE | Đạt | Đạt |
| ST7789 có CS + microSD | Đạt | Đạt |

PlatformIO Core 6.1.19 cài được nền tảng espressif32 6.10.0, nhưng không hoàn tất cài gói công cụ qua các máy chủ tải. Vì vậy, phiên kiểm tra dùng trực tiếp cấu hình biên dịch và liên kết từ `platform.txt` của Arduino-ESP32 2.0.17, ESP-IDF 4.4.7, GCC 8.4.0 esp-2021r2-patch5 Xtensa S3 và RISC-V C3. Dùng SDK qio_opi cho S3 và qio_qspi cho C3, cùng thư viện thực của Arduino, TinyGPSPlus 1.1.0, RTClib 2.1.4, Adafruit BusIO 1.17.0, GFX 1.11.11 và ST7735/ST7789 1.11.0. Đã biên dịch các `src/main.cpp` xuất từ ứng dụng, core và thư viện, sau đó liên kết thành công 30/30 ELF.

Kết quả trên kiểm tra mã C++ và liên kết ở các phiên bản nêu trên. Chưa chạy trọn quy trình tự tải phụ thuộc qua PlatformIO, tiền xử lý .ino trong Arduino IDE, tạo gói flash, kiểm tra OTA, nạp hoặc thử thiết bị thật. Dự án tùy chỉnh, dung lượng phân vùng và phiên bản thư viện khác cần kiểm tra lại. PinLab V3.1 chưa có dịch vụ biên dịch trên web.
