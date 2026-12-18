# PinLab V3.4 · Xưởng mã và chip ảo

Ngày 18/12/2026 · [Mở PinLab](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/) · [Nguồn và ảnh kiểm thử V3.3](QA-V3.3.md) · [Quyết định về ESP-EMU](decisions/ESP-EMU.md)

## Thử trên trình duyệt

| Bạn đang có gì? | Bắt đầu | Điều cần kiểm tra |
|---|---|---|
| Mã Arduino | [Xưởng mã ST7789](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#workspace) | Chọn **Chạy nhanh** để xem màn hình ảo. Sửa `pins.h` rồi kiểm tra lại trong **Chân GPIO**. |
| B · Kho công khai hoặc C · ZIP | [Nhập firmware](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#firmware) | Chọn gốc dự án, môi trường PlatformIO nếu có và chip. Chọn **Sửa bản sao**. Khi GitHub giới hạn truy cập, dùng ZIP của cùng commit. |
| A · BIN | [Ảnh mẫu C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-c3) hoặc [ảnh mẫu S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-s3) | Chọn **Chạy chip ảo**. Đối chiếu dòng `PINLAB_SETUP` với chip và đợi `PINLAB_TICK` từ 1 đến 3. Các BIN khác được phân tích trước khi quyết định có thể chạy. |

### PL-056 · Sửa nhiều tệp và chạy nhanh

- Mỗi bản sao chứa các tệp dưới gốc đã chọn. Có thể đổi tab, mở theo đường dẫn, khôi phục từng tệp về lúc mở, tải ZIP hoặc **Lưu bản sao**. ZIP giữ tệp nhị phân ở dạng byte. Thư mục khác ngoài gốc đã chọn không nằm trong ZIP.
- Trình duyệt chỉ giữ một bản firmware trong IndexedDB sau khi bạn chọn lưu. Quay lại **Nhập firmware** để mở hoặc xóa. Lưu đè cần xác nhận. Tải ZIP nếu cần nhiều bản hoặc cần chuyển máy. Kiểm tra thông tin riêng trong mã trước khi chia sẻ ZIP.
- Chạy nhanh dùng trình thông dịch Arduino hiện có. Hỗ trợ các sketch tương thích, header cục bộ, nhiều tab INO và một số dự án PlatformIO dùng Arduino. Nhấn **Dừng**, sửa mã hoặc đổi chip để kết thúc lượt cũ. Lỗi có vị trí thì có thể mở đúng tệp và dòng.
- Với ESP-IDF, thư viện chưa hỗ trợ, nhiều đơn vị biên dịch hoặc cấu hình build phức tạp, vẫn có thể sửa mã và xuất ZIP trong giới hạn. Không chạy hook, cài thư viện hoặc build firmware. Mã Serial đơn giản chạy được ngay cả khi chưa đủ thông tin để tạo sơ đồ.
- Giới hạn bản sao ZIP 25 MiB ở chế độ không nén, mỗi tệp văn bản UTF-8 tối đa 2 MiB. Quét tối đa 300 tệp mã nguồn và 2.097.152 ký tự. Sau khi ghép header, giới hạn khoảng 170.000 ký tự và 20.000 dòng. Có thêm giới hạn của trình thông dịch.

### PL-057 · Đối chiếu GPIO

1. Mở mẫu ST7789, xem SCK 42, MOSI 41, RST 44, DC 43, CS bỏ qua và SPI_MODE3. Đây là cấu hình của mẫu. Không lấy các số này để bổ sung dữ liệu thiếu của tệp nhập.
2. Chọn liên kết bên cạnh SCK để đến khai báo ở dòng 2 của `pins.h`. Đặt SCK thành 41 để thấy lỗi trùng MOSI. Sửa thành 12 và kiểm tra lại. Chú ý cảnh báo về phiên bản bo và UART.
3. Chỉ khi mã qua kiểm tra và có đủ dữ liệu, xác nhận đã đối chiếu chân, module, nguồn rồi chọn **Tạo mạch mới**. Mạch mới có ID riêng và bản mã đã ghép. Giữ ZIP để tiếp tục làm việc với từng tệp. Mạch cũ vẫn nằm trong danh sách dự án.

Bộ quét nhận một số hằng số và dạng gọi trực tiếp của SPI, Wire, ST7789, SSD1306, SD, DHT22, UART1 và GPIO. Xem các trường hợp cụ thể trong [bài kiểm thử](../../tests/firmware/workbench.mjs). Tín hiệu bus đơn lẻ chưa xác định được thiết bị. `SPI.begin` không xác minh chân CS thực tế của màn. GPIO0 là giá trị hợp lệ trong phân tích. Điều kiện tiền xử lý ngoài phạm vi, tín hiệu mâu thuẫn hoặc thiếu thông tin vẫn cần người dùng xem lại. Không suy GPIO từ dữ liệu BIN.

### PL-058 · Thử BIN theo danh sách đã kiểm chứng

Chỉ cho chạy bốn chuỗi byte đã kiểm tra, với chip khớp và ảnh nguyên vẹn. SHA-256 do người dùng nhập dùng để so sánh. Mỗi lần chạy, PinLab kiểm tra lại chính các byte sắp chuyển cho chip ảo. Tệp khác vẫn có báo cáo và lý do khóa.

| Ảnh | SHA-256 |
|---|---|
| C3 chẩn đoán UART | `20a4a35a5caabcd6e6464867c23316a65ce4d6825d4b8c0a9d025126beb5cab4` |
| S3 chẩn đoán UART | `07486cff5625ab7c12924883002e7ed4d6fc96b8ff16c4d42a5254198804b9e8` |
| C3 gộp V3.3 | `a319541390ece83c7d33c04fc7528137c4e8027428266fcbf63153f3355396dd` |
| S3 gộp V3.3 | `1bc7e74dc5d233c27b8009d896c8200f0359a949b8bc3ded1a3da3e10cc34f9a` |

- Hai chương trình UART đi kèm phục vụ chẩn đoán chip ảo. [Mã C](../../tests/firmware/diagnostic/main.c) và [lệnh dựng](../../tests/firmware/diagnostic/make.sh) dùng công cụ GCC cho RISC-V và Xtensa, esptool 5.7.0. Chạy `sh make.sh` trong thư mục tạm chứa hai tệp, biến `PKG` trỏ đến thư mục packages của PlatformIO. Không nạp mẫu chẩn đoán lên phần cứng.
- Lần đầu bấm chạy, trang tải khoảng 7,5 MB từ Espressif. Nếu bản trực tuyến thay đổi, chọn hai tệp từ thư mục `www/pkg` của [gói ESP-EMU 1.6.0](https://github.com/espressif/esp-emulator/releases/download/v1.6.0/esp-emu-1.6.0-wasm.tar.gz) trong **Nạp bộ giả lập từ máy**. [engine.mjs](../../dist/emulation/engine.mjs) kiểm tra SHA-256 của cả JS và WASM trước khi sử dụng. Không đưa WASM vào kho.
- Chip chạy trong worker của iframe sandbox không có quyền cùng nguồn. CSP chặn kết nối trong vùng chạy. Trình giả lập nhận mã máy và hai tệp giả lập đã xác minh. Không có cầu nối mạng, kho dự án hoặc USB cho firmware. Giới hạn tải 45 giây, chạy 15 giây và log 32 KiB. Dừng, hết hạn, đổi đích hoặc đóng hộp thoại đều kết thúc phiên.
- Chỉ xác nhận nhật ký UART0 có dấu hiệu ứng dụng đúng chip và đủ ba lần đếm sau lần reset gần nhất. Dung lượng hiển thị là bộ nhớ tuyến tính WASM. Chưa kiểm chứng ngoại vi, màn hình, tốc độ, bộ nhớ thực hay việc nạp lên bo.

## Bằng chứng và cách kiểm thử lại

```sh
node --test test.mjs
node --test tests/firmware/*.mjs
node docs/pinlab/next.mjs --check
```

135/135 bài đạt, trong đó 34 bài thuộc nhóm firmware. Bộ tự động dùng mô hình thay thế cho môi trường thực thi ESP-EMU. Các lần chạy trên trình duyệt bên dưới dùng JS và WASM thật.

| Ca | Đã kiểm tra |
|---|---|
| FP-13 | Trình duyệt hiển thị chữ PinLab trên ST7789 240×240, sửa header, tải ZIP, lưu và mở lại bản sao sau khi tải lại trang. Kiểm thử tự động đối chiếu byte ZIP và dòng lỗi thư viện. |
| FP-14 | Đến dòng khai báo SCK, thấy lỗi trùng GPIO 41 và nút chạy bị khóa. Đổi thành 12, xác nhận tạo mạch mới giữ SPI_MODE3. Mẫu thiếu constructor không tự điền chân màn. |
| FP-15 | Bài tự động tách nhánh S3 và C3, giữ GPIO0, đánh dấu khi chưa chọn chip, loại chú thích và chuỗi. Có ca thẻ nhớ thiếu MISO, trùng tín hiệu và OLED. |
| FP-16 | Trình duyệt nhận đủ ba lần đếm với cả hai BIN chẩn đoán. Thử dừng giữa chừng, chọn sai chip và chạy lại. Bài tự động kiểm tra sự kiện đóng đến muộn khi đổi mẫu, log phiên cũ, reset, hết giờ và BIN đã sửa. |
| Đối chiếu V3.3 | Đã đọc lại hai ảnh gộp, xác nhận đúng hash, ứng dụng ở `0x10000` và đúng điều kiện chạy. Kết quả thực thi riêng từng ảnh gộp nằm trong [biên bản V3.3](decisions/ESP-EMU.md). |

FP-17 và FP-18 còn ở dạng đề xuất. Trước khi mở thêm ảnh, cần kiểm tra nguồn gốc, cách dựng và hành vi kỳ vọng trên từng chip, đo trong môi trường cô lập rồi bổ sung kiểm thử cho cả trường hợp từ chối.
