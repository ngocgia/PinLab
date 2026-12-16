# PinLab V3.2 · Thư viện cá nhân và thiết bị ảo

Ngày 16/12/2026 · [Mốc V3.1](https://github.com/ngocgia/PinLab/commit/f0528f6f8b383e44d76d0dcd603bf1152071720e) · [Mở thư viện](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#library) · [Mạch mẫu](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#gps-sd-rtc)

## Tự thêm module trong trình duyệt

1. Vào **Thư viện**, chọn **Tạo module**. Khi thư viện trống, thử mẫu tiếp điểm khô để xem cách khai báo chân IN và GND. Có thể vào thư viện từ **Thêm module**.
2. Ghi tên IC kèm phiên bản bo chuyển. Chọn nguồn, giao tiếp, thông số và chân riêng. Khai báo hướng từ phía ESP32. Mức HIGH hoặc LOW cho ngõ ra sẽ áp dụng trong setup. Chỉ chọn khi biết trạng thái phù hợp. Đối chiếu thứ tự chân, nguồn và mức tín hiệu với tài liệu của đúng phiên bản.
3. Ghi nguồn đối chiếu, kiểm tra lại và chọn **Lưu module**. Chọn **Mạch mới** để thử riêng hoặc **Thêm vào mạch** để ghép. Chọn GPIO, kiểm tra cảnh báo, mở **Viết mã** hoặc **Xuất mã**.
4. Tải từng mục hoặc chọn **Xuất tất cả**. Ở máy khác, chọn **Nhập JSON**, kiểm tra danh sách và xác nhận. Trùng tên sẽ hủy cả lần nhập. Đổi tên trong bản cần nhập trước khi thử lại. [Tệp mẫu để nhập](fixtures/contacts.modules.json).
5. Khi **Sửa** hoặc xóa trong thư viện, dự án giữ nguyên bản đã lắp. Mục **Bản trong mạch** giúp phân biệt phiên bản cũ. Muốn thay phiên bản, chọn mục mới trong danh sách module, rồi kiểm tra lại GPIO. Có thể lưu bản trong mạch vào thư viện dưới tên riêng.

| Loại | Mã khởi tạo và ràng buộc |
|---|---|
| GPIO | 1–6 chân số riêng. INPUT, INPUT_PULLUP hoặc OUTPUT với mức đã chọn. |
| I2C | SDA/SCL dùng chung. Địa chỉ 7 bit từ 0x08 đến 0x77, xuất hằng ADDR và kiểm tra trùng. |
| SPI | SCK/MOSI chung, CS riêng kích LOW, MISO tùy chọn. Trạng thái CS mặc định HIGH. Mẫu ST7789 thiếu CS sẽ chặn ghép bus. |
| UART1 | TXD của module vào RX1, RXD vào TX1. Dùng 8N1 và baud đã chọn. Không dùng đôi với GPS. |

Module cá nhân tạo khung mã khởi tạo. Cần viết thêm logic điều khiển theo thiết bị. Khi có hồ sơ cá nhân, mạch chuyển sang chế độ xuất mã. Để triển khai driver và hành vi mô phỏng chuyên biệt, xem [ADD-MODULE.md](ADD-MODULE.md).

### Dùng datasheet

Dán tối đa 6.000 ký tự trích đoạn văn bản. Nút **Dùng AI trên máy** chỉ gọi [Prompt API](https://developer.chrome.com/docs/ai/prompt-api) khi mô hình đã sẵn sàng. Chọn tài liệu tiếng Anh. PinLab không tải mô hình hoặc tự gửi trích đoạn ra dịch vụ AI. Nếu thiếu mô hình, dùng **Tách bằng quy tắc** cho tên, giao tiếp, địa chỉ hoặc tốc độ, hoặc **Sao chép yêu cầu** để tự gửi cho ChatGPT. Dán một đối tượng JSON phản hồi và chọn **Xem bản nháp**. Quy tắc có thể nhầm địa chỉ thanh ghi với địa chỉ thiết bị. Kiểm tra lại mọi trường. Không suy diễn tín hiệu từ tên gần giống hoặc dây chưa ghi rõ.

### Lưu dữ liệu

Thư viện trên trình duyệt này dùng khóa `PinLab:library:1`, tối đa 64 mục. Tệp thư viện dùng `format=pinlab.modules`, `version=1`. Tệp dự án giữ schemaVersion 2 và thêm `modules[].spec` cho loại cá nhân. V3.2 mở được tệp cũ. Bản cũ không biết loại cá nhân. Chỉ tệp dự án chứa mã nháp. Trước khi gửi tệp, kiểm tra thông tin riêng, nguồn đối chiếu và ghi chú. Hãy tải bản sao trước khi xóa dữ liệu trình duyệt.

## Chạy thử bảy nhóm V3.1

Mở **Cấu hình mẫu**, chọn mạch, vào **Viết & chạy**, nhấn **Chạy thử**. Sửa mã rồi chạy lại để tạo phiên mới. Khi cần kiểm tra phản ứng trong setup, đặt điều kiện lỗi trước khi chạy. Mỗi công tắc có chữ “Thử” cấp đầu vào ảo độc lập với mã nạp.

| Việc | Cách kiểm tra và giới hạn |
|---|---|
| PL-040 · RTC | DS3231 và DS1307 dùng thời gian mô phỏng UTC, mặc định hai giây trước ngày 29/02/2028. Tạm dừng giữ nguyên đồng hồ. Thử mất trạng thái, mất phản hồi và đổi năm. |
| PL-042 · SG90 | Kiểm tra PWM tắt, 50 Hz, 14 bit, LEDC nhánh 3.x. Góc quy ước 0–180° tương ứng 1–2 ms trong mô hình. −1 trả về lệnh từ mã. Không dùng để suy ra biên độ thực của servo. |
| PL-043 · A4988 | Đếm cạnh lên STEP theo DIR khi EN thấp. Thanh xung thử cấp bước ảo độc lập với EN. Đặt về 0 để xem lệnh trong sketch. Không mô phỏng mô men hoặc tải cơ học. |
| PL-044 · microSD | Chọn ví dụ ghi và đọc tệp. Thẻ trong bộ nhớ từng lượt, tối đa 16 tệp ở thư mục gốc và 64 KiB dữ liệu. Thử đầy thẻ, tháo, CS sai, ghép TFT. Ví dụ tùy chọn sẽ ghi /pinlab-demo.txt nếu nạp lên phần cứng. Mã mặc định chỉ đọc dung lượng. |
| PL-046 · GPS | Thay tọa độ, tắt định vị, bật lỗi checksum. Phát bản tin RMC tổng hợp khoảng 1 Hz. Kiểm tra baud và hướng TX/RX. Không mô phỏng tốc độ truyền từng bit hay mọi bản tin NMEA. |
| PL-047 · I2S | Hai đầu thử tín hiệu 1 kHz độc lập, đo đỉnh mẫu số. Thử im lặng, sai định dạng và hết kênh. Không phát, thu, mô phỏng DMA hoặc truyền audio trực tiếp qua bo. |
| PL-048 · Wi-Fi và BLE | Thử kết nối, từ chối, hết thời gian chờ, ngắt và nối lại. IP và số gói là dữ liệu mẫu. BLE mô phỏng quảng bá và đọc đặc tính GATT cố định. Không kết nối mạng hay Bluetooth thật. |

Trình thông dịch chạy một tập con Arduino C++ trong Worker. `dist/sim/adapter.mjs` nhận dạng nguyên khối khởi tạo I2S, BLE và nhánh LEDC chuẩn từ bộ sinh mã. Sửa thông số các khối này từ sơ đồ. Cú pháp vượt phạm vi sẽ báo lỗi. Thời gian trễ ngắn trong Worker được làm tròn, nên chỉ dùng để thử logic.

## Kết quả kiểm tra

- `node --test test.mjs` đạt 101/101 trên Node.js 24.24.0. Thử 340 cặp có thứ tự trên S3 và C3, gồm 318 mạch chạy qua 1,1 giây ảo và 22 cấu hình bị chặn trước khi chạy. Đã kiểm tra lỗi, tạm dừng, khôi phục, đầu vào, phân tách dữ liệu giữa các lượt và mã người dùng.
- Thử bốn loại module cá nhân trên hai bo, JSON lỗi, dữ liệu lạ, trùng địa chỉ và ghi đè từ thẻ trình duyệt khác. Một tiến trình Node mới mở được mạch chứa bốn định nghĩa mà không cần thư viện cũ.
- Chrome trên bản xem trước đã kiểm tra tạo mẫu, chặn khi thiếu xác nhận, xuất mã INPUT_PULLUP, tải lại, nhập JSON bằng cách dán, tải tệp thư viện, đọc trích đoạn theo quy tắc và chạy bốn mạch mẫu mở rộng. Đã thấy lỗi checksum, tháo thẻ, ghi và đọc lại 8 byte, ngày nhuận, xung thử, hai biên độ và mạng ảo.
- Trình duyệt thử nghiệm chưa có mô hình AI khả dụng. Đã kiểm tra đường xử lý khi thiếu AI. Trường hợp API có sẵn kiểm thử bằng đối tượng giả. Chưa đo chất lượng trích xuất với mô hình thật.
- `node tests/export-sketches.mjs <thư-mục-mới>` sinh 30 dự án. Đã so sánh toàn bộ 60 tệp với V3.1, nội dung giống nhau. Kết quả biên dịch trước đây nằm ở [QA-V3.1.md](QA-V3.1.md). Đợt này chưa biên dịch cho phần cứng hoặc nạp bo.

Nguồn tham khảo bổ sung gồm [NMEA và checksum RMC](https://gpsd.gitlab.io/gpsd/NMEA.html), [Arduino-ESP32 LEDC](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ledc.html) và [ví dụ thẻ SD của Espressif](https://github.com/espressif/arduino-esp32/blob/master/libraries/SD/examples/SD_Test/SD_Test.ino).
