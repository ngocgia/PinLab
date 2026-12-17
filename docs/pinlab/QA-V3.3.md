# PinLab V3.3 · Nhập và phân tích firmware

Ngày 17/12/2026 · [Mở cửa sổ nhập](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#firmware) · [Thử nghiệm riêng với ESP-EMU](decisions/ESP-EMU.md) · [Kế hoạch tiếp theo](FIRMWARE-PLAYGROUND.md)

## Dùng ngay

Chọn **Nhập firmware** ở thanh dự án. Dùng **Thử ZIP mẫu** để mở gói ST7789 SPI_MODE3 có hai thư mục độc lập. Chọn PlatformIO để xem chip theo môi trường. Chọn Arduino để xem sketch. Đổi chip đối chiếu trong cửa sổ này chỉ đổi báo cáo. **Xem tệp** mở nội dung văn bản. **Tải báo cáo** xuất JSON, **Hoàn tất** bỏ phiên tạm.

| Bạn có | Thao tác | Cách đọc kết quả |
|---|---|---|
| Một BIN | Chọn BIN và tệp trên máy. Dán SHA-256 từ tác giả nếu có rồi chọn Phân tích | Kiểm tra chip, checksum, hash nội bộ, thông tin app và phần thiếu. Nếu sai hash hoặc sai chip, dừng và tìm bản phù hợp |
| Kho công khai | Nhập URL gốc, có thể thêm nhánh, tag hoặc SHA 40 ký tự | Ghi lại commit. Khi tải thất bại, tải ZIP tại liên kết đúng commit rồi chuyển sang ZIP. Nếu chưa chốt được ref, kiểm tra kho và lấy SHA từ GitHub |
| ZIP mã nguồn | Chọn ZIP và tệp. Chọn thư mục gốc rồi môi trường | Mỗi gốc được xem riêng. Giá trị từ INI và SDK là khai báo. Không tự gán GPIO hoặc nhận diện revision của bo |
| ZIP phát hành | Chọn manifest hoặc từng BIN để xem | Kiểm tra địa chỉ, vùng chồng lấn, tệp thiếu, chip, sự phù hợp của app với phân vùng. Chưa quyết định slot OTA, xác thực chữ ký, tự ghép ảnh hay nạp flash |

PinLab V3.3 giữ riêng mạch, nháp, thư viện và lịch sử. Trình đọc trong Web Worker không gọi bộ thực thi, API USB, lệnh build, extra_scripts hay CMake. Đóng cửa sổ, đổi nguồn và lỗi nhập đều chấm dứt Worker. Dữ liệu tệp cục bộ không được chuyển sang GitHub hoặc trình giả lập. Báo cáo xuất ra chứa tên, đường dẫn, mã băm, khai báo cấu hình, cảnh báo và metadata. Hãy xem lại trước khi chia sẻ.

## Giới hạn cần biết

- BIN tối đa 32 MiB. ZIP tối đa 25 MiB, 2.000 mục, 100 MiB giải nén. Xem văn bản UTF-8 tối đa 2 MiB mỗi tệp. Hỗ trợ Store và Deflate qua DecompressionStream. Dùng HTTPS hoặc localhost, trình duyệt hiện đại có Web Crypto. ZIP64, ZIP nhiều phần, lồng, mã hóa, liên kết, đường dẫn lạ và tệp trùng bị từ chối.
- GitHub dùng REST với quyền công khai, không token. Khi ZIP chuyển hướng không đọc được, ứng dụng thử cây Git tại commit đó với tối đa 120 tệp thường, tổng 10 MiB, tối đa sáu yêu cầu tệp đồng thời. Mỗi tệp được đối chiếu với Git blob ID trước khi tạo ZIP tại máy. ZIP tạo lại có thể khác hash của ZIP do GitHub nén. Dùng hash cây để so nội dung sau khi bỏ thư mục bọc chung. Git LFS, submodule, liên kết và export-ignore có thể khiến hai cách lấy khác nhau. SHA gõ trực tiếp chỉ là yêu cầu tại SHA đó, đường dẫn tải dự phòng chưa xác nhận commit tồn tại.
- Nguồn được nhận theo .ino, platformio.ini, CMakeLists.txt với main/ và sdkconfig nếu có. Chỉ đối chiếu hai board ID quen dùng của PinLab. Chưa giải toàn bộ kế thừa INI, macro, cờ build, thư viện, SDK hay tab Arduino. Không suy sơ đồ từ tên ảnh.
- Ảnh dùng [định dạng Espressif](https://docs.espressif.com/projects/esptool/en/latest/esp32c3/advanced-topics/firmware-image-format.html) và [chip ID theo ESP-IDF](https://github.com/espressif/esp-idf/blob/master/components/bootloader_support/include/esp_app_format.h). Kiểm tra header, kích thước từng đoạn, XOR và SHA-256 nếu có. Ảnh có nhiều thành phần chỉ là ứng viên khi tìm được bảng có cấu trúc phù hợp tại biên 4 KiB và app có mô tả hợp lệ ở vị trí bảng ghi, với giả thiết gốc 0. Đây không phải chứng nhận có thể boot. Các layout khác có thể chưa nhận dạng. Chưa xác minh MD5 bảng, mật mã, eFuse, NVS, trạng thái OTA hoặc toàn bộ dữ liệu flash.
- Gói nhiều tệp hỗ trợ flash_files trong flasher_args.json và các dòng địa chỉ/tệp riêng của flash_args. Chỉ đọc dữ liệu. Trạng thái integrity của một ảnh là kiểm tra định dạng và toàn vẹn trong phạm vi bộ đọc. Tất cả thao tác chạy mã nhập, build, chip ảo và USB đều bị khóa. Trình mô phỏng V3.2 vẫn phục vụ các mạch được hỗ trợ như trước.

## Bằng chứng ngày 17/12/2026

Chạy từ thư mục gốc với Node.js 24.24.0.

```sh
node --test test.mjs
node --test tests/firmware/*.mjs
node docs/pinlab/next.mjs --check
git diff --check
```

119/119 bài đạt, bao gồm 101 bài của bản trước và 18 bài mới. Đối chiếu [kịch bản](fixtures/firmware-cases.json) với [kiểm thử nhập](../../tests/firmware/import.mjs), [phiên](../../tests/firmware/session.mjs) và kết quả sau.

| Ca | Kết quả |
|---|---|
| FP-01 | Worker cũ bị hủy, kết quả tới muộn bị bỏ qua. Trình duyệt giữ dự án đang mở và trạng thái hoàn tác sau Hủy và Hoàn tất. Chưa có bài tự động so từng khóa lưu trữ trong trình duyệt |
| FP-02–04 | ZIP mẫu có 3 tệp, Arduino và PlatformIO tách biệt. Đã mở sketch SPI_MODE3 và tải JSON trong trình duyệt. Từ chối lỗi giới hạn, CRC, đường dẫn, liên kết, mã hóa, trùng Unicode. Bộ ảnh không đòi INO |
| FP-05–07 | Kiểm tra app đặt nhầm tên merged, hỏng header/đoạn/XOR/hash, khác đích, thiếu app, sai offset, vùng trùng. esptool 5.7.0 xác nhận chip 5 và 9, 3 đoạn và hai checksum hợp lệ cho hai mẫu riêng. Chọn tệp S3 trong trình duyệt, mã tham chiếu khớp, đổi C3 báo sai đích |
| FP-08–09 | Chrome chốt [557915a](https://github.com/ngocgia/PinLab/tree/557915a2e2ce51f3a12005e791c5c11981b209e4), khi đọc ZIP trực tiếp thất bại đã thấy đường tải tại SHA. Sau khi bổ sung tải cây, đọc đủ 95 tệp. Hash cây trùng với git archive từ cùng tree Git |
| FP-10 | Test hai env, đổi chip và hook chỉ đọc. Trình duyệt đổi PlatformIO sang Arduino loại kết luận chip của env trước |
| FP-11–12 | [Thử nghiệm tách riêng](decisions/ESP-EMU.md). Hai lượt chạy mỗi đích, có dừng giữa chừng. Log ROM và lặp reset được kiểm tra bằng ca âm tổng hợp |
| FP-13–18 | Thuộc các mốc sau. Chưa công bố trong V3.3 |

Hash cây nguồn PL-053 dùng SHA-256 trên JSON của các cặp đường dẫn tương đối và SHA-256 từng tệp, xếp theo đường dẫn. Giá trị đối chiếu trên 95 tệp là `b5d90a0a3e9632390fbc7b2ae9253d32f98d6057b36d7799bfa4923c41261c70`.
