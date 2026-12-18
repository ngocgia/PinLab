# PinLab V3.5 · Đo tín hiệu từ BIN trên chip ảo

18/12/2026 · PL-060 · FP-18 · [Xưởng mã và cách tải ESP-EMU](QA-V3.4.md)

## Thử trong một phút

1. Mở [Đo trên S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#scope-s3) hoặc [Đo trên C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#scope-c3). Từ trang chính, chọn **Nhập firmware** rồi chọn chip ở hàng **Đo GPIO · SPI · I2C**.
2. Chọn **Chạy chip ảo**. Lần đầu cần tải bộ giả lập của Espressif. Sau khi UART0 in đủ ba lần đếm, xem biểu đồ sáu đường và dịch thanh trượt bằng phím mũi tên để xem từng trạng thái. Z là chân đang nhả. Không suy ra điện áp thực tế từ Z.
3. Đổi **Chế độ đối chiếu** sang SPI_MODE0. Mức nghỉ SCK không khớp. Trả về SPI_MODE3 rồi đổi **Chân CS đối chiếu** sang 4 hoặc 7. Cả hai đều sai với BIN mẫu. Chọn lại 10 để xem lệnh và dữ liệu. Phép đối chiếu luôn dùng cùng dữ liệu đã thu.
4. Chọn **Tải JSON** trong **Bàn đo GPIO**. Tệp `pinlab-trace/1` có mã băm BIN, chip, phiên bản giả lập, cấu hình đối chiếu, log ứng dụng, trạng thái và kết quả. **Tải báo cáo** ở cuối hộp thoại vẫn là báo cáo nhập tệp.
5. Để thử ca đối chứng FP-18, chạy [C3 chỉ UART](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-c3) hoặc [S3 chỉ UART](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-s3). Có ba lần đếm, không có đồ thị GPIO hoặc hình màn hình.

## Kết quả xác minh theo tổ hợp

| Ảnh và chip · ESP-EMU 1.6.0 | UART0 | GPIO | SPI phát bằng phần mềm | I2C phía phát | Hiển thị, ACK, bo thật |
|---|---|---|---|---|---|
| BIN đo C3 · 832 byte | Đúng chip và ba lần đếm | 58 trạng thái | 16 bit, 0x3A và 0x55 | Địa chỉ 0x3C, ghi | Chưa xác minh Super Mini hoặc ngoại vi |
| BIN đo S3 · 1.088 byte | Đúng chip và ba lần đếm | 58 trạng thái | 16 bit, 0x3A và 0x55 | Địa chỉ 0x3C, ghi | Chưa xác minh N16R8 hoặc ngoại vi |
| Hai ảnh UART V3.4 và hai ảnh gộp V3.3 | [Bằng chứng UART](QA-V3.4.md) | Chưa đo | Chưa đo | Chưa đo | Chưa xác minh |
| BIN khác | Chỉ báo cáo nhập | Chưa đo | Chưa đo | Chưa đo | Chưa xác minh |

[Chương trình C](../../tests/firmware/hardware/main.c) dành riêng cho chip ảo. Chương trình tự đổi mức GPIO để tạo xung chậm. CS 10, SCK 6, MOSI 7, DC 4, SCL 5 và SDA 1 chỉ là các chân nội bộ của phép thử. Cấu hình ST7789 của dự án hiện tại được giữ nguyên. Không dùng BIN này để nạp bo thật. Chưa đo bộ điều khiển SPI hoặc I2C phần cứng, tốc độ đường truyền, chất lượng điện hay trạng thái vật lý của màn hình.

### Cách đọc dữ liệu

- [Worker](../../dist/emulation/runner.mjs) đọc `gpio_state()` sau từng đợt 25.000 bước cho hai hash mới. Lưu mẫu đầu và các lần thay đổi của hai thanh ghi thấp theo thứ tự `[batch, GPIO_OUT, GPIO_ENABLE]`. Tối đa 512 mẫu trong mỗi lượt. Đợt chạy không phải đơn vị thời gian thực. Xung ngắn hơn khoảng lấy mẫu có thể bị bỏ qua. Probe có khoảng chờ giữa các bước.
- [Bộ đối chiếu](../../dist/emulation/parts/trace.mjs) kiểm tra CS thấp trọn khung, mức nghỉ SCK, 16 cạnh lên và DC tách lệnh và tham số. Đối chiếu lệnh COLMOD 0x3A và tham số 0x55. Chưa có mô hình ST7789 nhận lệnh từ BIN. [Chế độ SPI của Espressif](https://docs.espressif.com/projects/rust/esp-hal/1.1.1/esp32h2/esp_hal/spi/enum.Mode.html) và [ST7789V của Sitronix](https://orientdisplay.com/pdf/ST7789V.pdf) mô tả quy ước áp dụng.
- Với I2C, các bit biểu diễn ý định kéo thấp hoặc nhả của bên phát. Bộ đối chiếu tìm START, 7 bit địa chỉ, bit ghi, lần nhả SDA tại xung thứ chín và STOP. Không có thiết bị phản hồi, kết quả `ack` giữ `null`. Tham khảo [UM10204 của NXP](https://www.nxp.com/docs/en/user-guide/UM10204.pdf).
- Thanh ghi GPIO của hai chip được đối chiếu với `soc/soc.h` và `soc/gpio_reg.h` trong SDK Arduino-ESP32 2.0.17 của từng đích. Kiểm tra riêng [C3](https://github.com/espressif/esp-idf/tree/v4.4.7/components/soc/esp32c3/include/soc) và [S3](https://github.com/espressif/esp-idf/tree/v4.4.7/components/soc/esp32s3/include/soc). Bản giả lập sử dụng [ESP-EMU v1.6.0](https://github.com/espressif/esp-emulator/releases/tag/v1.6.0).

## Tái lập

```sh
node --test test.mjs
node --test tests/firmware/*.mjs
node docs/pinlab/next.mjs --check
node tests/firmware/hardware/check.mjs /path/to/www/pkg
```

- 146 bài tự động đạt, gồm 45 bài firmware. [11 bài mới](../../tests/firmware/scope.mjs) bao gồm hai chip, sai chip, sai chế độ và CS, mất cạnh, dữ liệu sai, mất STOP, giới hạn và phiên cũ. FP-18 tách kết quả UART khỏi bằng chứng ngoại vi.
- Lệnh cuối dùng gói ESP-EMU 1.6.0 đã giải nén, kiểm tra SHA-256 JS và WASM rồi chạy cả hai ảnh. So khớp từng trạng thái với dữ liệu [C3](../../tests/firmware/hardware/c3.json) và [S3](../../tests/firmware/hardware/s3.json) ghi từ WASM. Tệp mẫu chỉ dùng trong kiểm thử. Trang web luôn đo lại từ chip ảo.
- Chrome đã chạy cả hai mẫu. Đã kiểm tra chuyển chip, dịch con trỏ, đổi chế độ, thử sai CS, khôi phục và tải JSON. Chưa thử trên bo vật lý.

Để dựng lại, sao chép `tests/firmware/hardware/main.c` và `tests/firmware/diagnostic/make.sh` vào thư mục tạm. Đặt `PKG` đến thư mục packages của PlatformIO có GCC cho hai đích. Chạy `sh make.sh` tại đó với esptool 5.7.0 và đối chiếu SHA-256. Không thêm hash vào danh sách tin cậy nếu chưa kiểm tra lại ảnh và tín hiệu.

| BIN | SHA-256 |
|---|---|
| C3 | `bd7bb6e2c6a8308a0e776e2f386832f4f10cdc2395e96b8c91072a0004b29bd1` |
| S3 | `da06b50a12caf5c2b0e68eeadfb85361eedc0d2fa0298c8875e7716eaf803788` |

## Điểm tiếp tục

Có thể mở rộng kiểm thử bằng mô hình nhận dữ liệu ST7789 hoặc thiết bị I2C có ACK. Cần đối chiếu với dữ liệu thực và thêm ca phủ định trước khi gắn nhãn hỗ trợ. PL-059 cùng dịch vụ build V4 vẫn tạm dừng.
