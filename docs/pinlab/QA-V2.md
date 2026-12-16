# PinLab V2.0 · Kết quả kiểm tra ngày 16/12/2026

Mốc so sánh [ce9630b](https://github.com/ngocgia/PinLab/commit/ce9630b3a1beeb9fe3f2194904c6bc438be9428a). Node.js 24.24.0. Chạy tại thư mục gốc.

```sh
node --test test.mjs
node docs/pinlab/next.mjs --check
node docs/pinlab/next.mjs
```

**42/42 bài đạt.** Có 12 bài của V1, 9 bài trong `tests/legacy.mjs` và 21 bài trong `tests/project.mjs`. Trong bước chốt V1, đổi tạm một kỳ vọng từ SPI_MODE3 thành giá trị sai làm một bài thất bại. Khôi phục mẫu cho kết quả 21/21 trước khi sửa logic.

| Ca | Đã kiểm tra | Kết quả |
|---|---|---|
| A | 8 mẫu một màn, khóa cũ và bản nháp rỗng. Mở ST7789 ở khung 390 px. Sửa mã trong mạch nhiều module, đổi chân, chọn giữ nháp | Mẫu gốc đúng 6 dây, SPI_MODE3, CS −1. Trình chạy một màn thực hiện xong setup. Còn dòng mã đã thêm sau khi đổi chân |
| B | Thử revision unknown, v10, v11, chân header, USB, PSRAM, UART và chuyển S3 sang C3 bằng kiểm thử tự động | Cảnh báo theo hồ sơ. Chân không còn trên bo mới chuyển sang trạng thái chờ gán khi giữ cấu hình |
| C | Hai OLED C3 chung SDA 0 và SCL 1. Đổi địa chỉ màn thứ nhất thành 0x3D trên giao diện, sau đó hoàn tác | Báo đúng một lỗi trùng địa chỉ, hết lỗi khi hoàn tác. Một lần khởi tạo Wire |
| D | Thử mô hình hai màn SPI, CS bỏ nối, GND, CS dùng chung hoặc riêng, đường DC trùng | Chặn các trường hợp tranh chấp. Yêu cầu MISO chỉ thử bằng định nghĩa giả, chưa cung cấp module đọc SPI |
| E | Kéo LED trong mạch S3 bốn thiết bị. Đặt hai LED vào GPIO11, sửa thành GPIO13. Sao chép hai định dạng mã. Thêm, nhân bản, gợi ý, xóa và tải lại dự án trên C3 | Chặn xuất khi có lỗi, chấp nhận khi sửa. Giữ dữ liệu sau tải lại. Đọc được hai mã LED độc lập và cấu hình PlatformIO. Gói ZIP qua kiểm tra cả ba tệp với `unzip -t` |
| F | Hai khung trình duyệt 390 × 844 và 1366 × 1030. Thử clipboard bị giới hạn trong iframe. Tệp File UTF-8, JSON hỏng, kích thước quá giới hạn, lỗi lưu và hai phiên sửa bằng bộ thử | Giao diện dùng được ở hai chiều rộng. Bản sao JSON giữ mã, khóa, vị trí và thông tin bo. Từ chối tệp lỗi và phát hiện bản lưu đã đổi |

## Giới hạn còn lại

- Kiểm thử giao diện dùng Chromium trong khung xem trước. Lần kiểm tra cửa sổ tải và chọn lại tệp JSON bị gián đoạn. Đã kiểm tra riêng hàm xuất và nhập cùng đối tượng File bằng Node. Cần thử lại trình chọn tệp gốc trên thiết bị đích.
- Trình mô phỏng hiện áp dụng cho một màn SPI hoặc I2C. V2 cho phép chỉnh và xuất mã toàn mạch. Các bài kiểm tra mã sinh chưa bao gồm biên dịch toolchain ESP32, nạp firmware, đo dòng tải hay xác minh trên bo thật.
- Phép kiểm tra ngoại vi dùng thông số hồ sơ khi có. Chưa có hồ sơ module PWM hoặc ADC trong danh mục V2. Không giả định dòng hoặc số kênh khả dụng khi thiếu tài liệu.
- Việc lưu cục bộ phát hiện bản đã bị thẻ khác thay đổi thông qua số phiên bản. Nên tải JSON dự phòng trước khi xóa dữ liệu trình duyệt hoặc chuyển máy.

## Bổ sung loại thiết bị sau V2

1. Định nghĩa chân, mức logic, tham số, tài liệu đúng biến thể và khả năng mô phỏng ở `dist/core/catalog.mjs`. Không cho phép thực thi mã trong JSON.
2. Mở rộng kiểm tra cấu trúc và tham số ở `core/project.mjs`. Chỉ thêm quy tắc điện vào `core/validate.mjs` khi có căn cứ. Kiểm tra trùng với cả bus và chân riêng.
3. Cập nhật `core/generate.mjs`, `ui/pins.mjs` và `ui/wiring.mjs`. Thêm kiểm thử cho một thiết bị, hai thiết bị cùng loại, thiếu chân, xung đột, nhập lại JSON và mã được tạo.
4. Chỉ bật khả năng chạy thử sau khi bộ phân tích và runtime cùng hỗ trợ. Không ghi nhận đã thử bo từ kết quả mô phỏng.
