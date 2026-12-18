# Thêm thiết bị cho PinLab

**V3.5.1** · [Node.js và API](NODEJS.md) dùng chung quy tắc với giao diện trong `web/`. Chạy `npm run check` sau khi cài công cụ bằng `npm ci`.

## Tạo nhanh ngay trên web từ V3.2

Mở [Thư viện cá nhân](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#library), chọn **Tạo module**, **Từ datasheet** hoặc **Nhập JSON**. Cách này hỗ trợ sơ đồ, GPIO số, I2C, SPI, UART1 và mã khởi tạo. Không cần thay đổi kho mã. Xem [cách sử dụng và giới hạn](QA-V3.2.md) hoặc [mẫu JSON](fixtures/contacts.modules.json).

## Khi chỉ muốn lắp thêm vào mạch

Mở **Thêm module**, tìm theo tên IC hoặc giao tiếp. Chọn **Thêm vào mạch** để giữ thiết bị hiện tại hoặc **Tạo mạch mới** để bắt đầu với một module. Danh sách **Module đang chọn** thay thế thiết bị đang chọn. PinLab giữ bản nháp khi thay dây.

**Mô phỏng** cho phép chạy trong trình duyệt khi tất cả thiết bị trong dự án đều có mô hình. **Xuất mã** cho phép cấu hình, kiểm tra, sửa sketch và tải dự án. Khi mạch có ít nhất một thiết bị chưa mô phỏng, trình soạn thảo hiển thị bảng dây và nút tải ZIP.

## Thêm driver hoặc loại thiết bị vào danh mục tích hợp cho mọi người

Cần biết mã linh kiện, phiên bản bo chuyển, tên chân, điện áp nguồn và logic, địa chỉ hoặc giao thức, thư viện và hành vi khởi động mong muốn. Ưu tiên datasheet và tài liệu của nhà sản xuất bo chuyển. Nếu chưa xác minh được tín hiệu, giữ ngoài danh mục phát hành và ghi phần còn thiếu. Ảnh hai mặt giúp nhận ra các phiên bản khác nhau.

Với một module dùng loại bus và chân đã hỗ trợ, chỉ cần thêm tệp hồ sơ và đăng ký trong [web/modules/index.mjs](../../web/modules/index.mjs). Hệ thống dùng hồ sơ đó để tạo giao diện, bảng chân, sơ đồ, kiểm tra JSON, danh sách thư viện và mã. Cần triển khai lại website để thêm loại mới. Tệp dự án có thể nhúng thông số cá nhân. Mọi hàm sinh mã vẫn xuất phát từ mã nguồn đã kiểm tra.

### Ví dụ chạy được

1. Sao chép [contact.example.mjs](contact.example.mjs) thành `web/modules/contact.mjs`. Đây là ví dụ tiếp điểm thụ động với chân IN, không cần thư viện ngoài.
2. Trong `web/modules/index.mjs` thêm dòng `import {contact} from './contact.mjs'` rồi thêm `contact` vào đối tượng `profiles`. Giữ nguyên các hồ sơ có sẵn.
3. Chạy `node --test test.mjs`. Bộ thử tự nhận hồ sơ, dựng mạch trên S3 và C3, kiểm tra nhập/xuất, tham số và ZIP. Mở trang bằng máy chủ HTTP theo [README](../../README.md), tìm “Tiếp điểm khô”, đổi chu kỳ từ 200 sang 500 ms rồi đối chiếu mã.
4. Thêm kiểm thử riêng cho trường hợp đúng, thiếu chân, xung đột và các biến thể. Khi sẵn sàng, đưa thay đổi vào kho, kiểm tra bản xem trước và triển khai.

### Quy ước của hồ sơ

| Khai báo | Cách sử dụng |
| --- | --- |
| ID trong `profiles` | Tên ổn định, ngắn, bắt đầu bằng chữ cái. Không dùng trùng ID cũ. Dự án đã lưu phụ thuộc vào ID, cấu trúc `pins` và `params`. |
| `title`, `subtitle`, `docs`, `note` | Tên, cụm từ tìm kiếm, nguồn HTTPS và lưu ý bằng tiếng Việt. Dùng `icon` có sẵn trong `web/icons.mjs`. |
| `voltage` và `pins` | `voltage` là mức logic ở phía ESP32. `VCC` ghi nguồn của thiết bị và có thể là nguồn ngoài. `none` yêu cầu một GPIO. Khóa dây đặc biệt qua `fixed`. `labels` đổi chữ in trên thiết bị. |
| `bus` | `null` cho GPIO riêng, `spi`, `i2c` hoặc `i2s` cho đường chung. Không khai báo lại dây bus trong `pins`. Dùng `requiresMiso` nếu cần đọc SPI. Đặt `params.address` bằng số cho I2C. |
| `params` và `options` | Giá trị cố định chỉ được nhập đúng giá trị gốc. Mỗi tham số thay đổi cần `label` và `choices` gồm các cặp giá trị, tên hiển thị. PinLab kiểm tra cả khóa lẫn kiểu dữ liệu trước khi sinh mã. |
| `resources` | Khai báo số kênh sử dụng. Kiểm tra hạn mức ở `web/core/validate.mjs`. Nếu tài nguyên mới thiếu hạn mức, ứng dụng chặn xuất. |
| `libraries` và `emit(ctx,m,n)` | Phụ thuộc PlatformIO và hàm sinh C++. `n` là tên C++ đã được tạo từ ID. Hằng GPIO có dạng `n_IN` cho chân IN. Không ghép tên hiển thị hoặc chuỗi tự do từ JSON vào C++. |
| `ctx` | `includes` là Set chứa đường dẫn bỏ đuôi .h. `globals` cho khai báo, `init` cho GPIO trước bus, `afterSPI` cho thẻ, `start` cho khởi tạo, `loop` cho vòng lặp. Dùng `once` khi một driver phục vụ nhiều module. |

Chân tín hiệu mới cần thêm màu, mô tả và ràng buộc đúng hướng. Giao thức mới cần thiết kế chủ sở hữu bus, cấp phát/thu hồi dây, xác thực và cách dùng chung. Khi thay đổi định dạng lưu, viết chuyển đổi dữ liệu và kiểm thử phiên bản cũ. Các thao tác có tải, âm thanh, thu dữ liệu và thông tin mạng cần mặc định thận trọng.

### Mô phỏng là bước riêng

Đọc [CONTRACTS.md](CONTRACTS.md) và [QA-V3.md](QA-V3.md). Bổ sung đầu vào trong `core/inputs.mjs`, cú pháp cho phép trong `language.mjs`, hành vi trong `sim/devices.mjs` và giao diện trong `ui/simulation.mjs`. Với thiết bị mở rộng V3.2, xem `expansionInputs`, `sim/peripherals.mjs` và `ui/peripheral-panel.mjs`. Kiểm tra phát lại, dừng, mất tín hiệu và nhiều thiết bị trước khi mở cờ `simulation`. Tệp dự án không chứa mã JavaScript thực thi.

### Lời giao việc cho AI khác

> Đọc docs/pinlab/ADD-MODULE.md và HANDOFF.md trong ngocgia/PinLab. Thêm [tên IC và phiên bản module] cho [bo cần hỗ trợ] ở mức [cấu hình và sinh mã / thêm mô phỏng]. Xác minh nguồn, logic, tên chân và thư viện qua [tài liệu]. Giữ mẫu SPI_MODE3, khóa chân, GPIO0 và dự án cũ. Tạo hồ sơ mới, thử xung đột, JSON, ZIP và biên dịch mã mẫu. Ghi riêng kết quả đã kiểm chứng và phần còn thiếu.
