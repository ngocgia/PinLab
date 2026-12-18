# V3.6 · PL-061 · Màn hình ST7789 nhận SPI từ BIN

Mở [ESP32-S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#tft-s3) hoặc [ESP32-C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#tft-c3), chọn **Chạy chip ảo**. Đợi xác minh trước khi tải PNG. Chọn Băng lam rồi chạy lại. Cùng một BIN đọc GPIO 1 khi khởi động để chọn Hoàng hôn (LOW) hoặc Băng lam (HIGH). Dừng giữa chừng giữ phần đã nhận và khóa nút tải.

## Phạm vi

Hai chương trình trong [main.c](../../tests/firmware/display/main.c) chạy trong RAM trên ESP-EMU 1.6.0, dùng GPIO 6 SCK, 7 MOSI, 4 DC, 10 CS tác động thấp. Đây là chân mô phỏng riêng. Không nạp mẫu này lên bo thật. Preset S3 42/41/44/43 và CS -1 trong công cụ nối dây vẫn giữ nguyên.

Worker đọc GPIO sau mỗi 10 lệnh CPU. Firmware giữ mỗi nửa chu kỳ đủ lâu, truyền MSB trước, lấy mẫu ở cạnh lên SPI_MODE3. Bit 8 của mỗi từ chuyển về giao diện là DC. Bộ nhận kiểm tra biên byte, vùng ghi, định dạng và trạng thái màn hình. Xem [ST7789V, phần lệnh](https://www.lcd-module.com/fileadmin/eng/pdf/zubehoer/ST7789V.pdf#page=154). Tập con gồm SWRESET, SLPOUT, DISPON, DISPOFF, COLMOD 0x55, CASET, RASET và RAMWR. Canvas cập nhật theo dữ liệu RGB565, không chứa ảnh nền dựng sẵn.

Mỗi lần chạy nhận một khung, 115.216 byte SPI gồm 16 byte điều khiển và 115.200 byte ảnh. Yêu cầu nhả CS, hiển thị bật, đủ 57.600 lần ghi, UART đúng thứ tự và SHA-256 của RAM khớp mới mở tải PNG. Giới hạn 4,5 triệu lần lấy mẫu, 130.000 byte, 256 lệnh và 30 giây chạy chip. Không mô phỏng SPI phần cứng, DMA, MADCTL, tốc độ vật lý, reset ngoài hay điều khiển đèn nền. Các BIN khác không tự động được phép vẽ.

## FP-19 · Kết quả ESP-EMU

| Chip | GPIO 1 | SHA-256 của 115.200 byte RGB565 theo hàng, byte cao trước |
| --- | --- | --- |
| C3 | LOW | 78ff65f6a03d3a8e7fd9fad36bd24d19b749b7d77eb552595a8a3b13622706d9 |
| C3 | HIGH | 516cd3c32e4a44f6ecb270e1f2503adc1d68f33001b710786777654f3f1150bc |
| S3 | LOW | bd444086a6bfec42e77b31be352d103cb4f99ac3b196aac42b7473f586bf9f6a |
| S3 | HIGH | cf69e1f292b5f871bc4b3ad4f750f857e2311f11232dad44fbee2ebe49937ee5 |

## Chạy lại

Từ thư mục gốc, chạy `npm run check`. Phép thử tích hợp riêng cần thư mục www/pkg của [ESP-EMU 1.6.0](https://github.com/espressif/esp-emulator/releases/tag/v1.6.0). Script kiểm tra mã băm trước khi nạp JS và WASM.

```sh
node tests/firmware/display/check.mjs /path/to/www/pkg
cd tests/firmware/display
gcc -O2 -DC3 reference.c -o /tmp/pinlab-ref-c3
gcc -O2 reference.c -o /tmp/pinlab-ref-s3
for chip in c3 s3; do
  /tmp/pinlab-ref-$chip | sha256sum
  /tmp/pinlab-ref-$chip ice | sha256sum
done
```

Bản tham chiếu gọi cùng hàm tính màu trên máy chủ, bỏ qua ESP-EMU, SPI và bộ nhận. Đối chiếu này kiểm tra đường truyền, không đánh giá độ chính xác của thuật toán vẽ cảnh. Để dựng lại BIN, sao chép main.c vào thư mục tạm, đặt PKG trỏ đến thư mục packages PlatformIO theo [V3.5](QA-V3.5.md), chạy `sh /path/to/tests/firmware/diagnostic/make.sh` tại đó. Đối chiếu với `web/emulation/display-samples.mjs`. Khi đổi toolchain phải kiểm chứng lại chương trình, nhịp lấy mẫu và khung ảnh trước khi cập nhật danh sách cho phép.
