# PinLab · Nhập và thử firmware từ BIN, GitHub và ZIP

**[V3.6](QA-V3.6.md)** · PL-061 thêm hai BIN vẽ trực tiếp lên ST7789 ảo.

**V3.5.1** · [Node.js và API](NODEJS.md) dùng chung quy tắc với giao diện trong `web/`. Chạy `npm run check` sau khi cài công cụ bằng `npm ci`.

**Đề xuất kỹ thuật ngày 16/12/2026** · [Bản nền V3.2](https://github.com/ngocgia/PinLab/commit/5cb934e40047f1286f13e6e1fa1d42ef9e9718d8) · [Danh sách công việc](tasks.json) · [Kịch bản nghiệm thu](fixtures/firmware-cases.json)

**Quyết định đề xuất** — Xây một màn hình nhập chung và hai cách chạy. Mã nguồn đơn giản có thể dùng trình thông dịch hiện tại. Firmware đã biên dịch cần trình giả lập chip. Thử nghiệm ESP-EMU ngay với ảnh flash đã gộp, song song với phần nhập mã nguồn. Nhờ đó có thể đánh giá khả năng chạy BIN trước khi đầu tư dịch vụ biên dịch.

**Cập nhật 18/12/2026** · [V3.3](QA-V3.3.md) có nhập và báo cáo. [V3.4](QA-V3.4.md) bổ sung sửa bản sao, đối chiếu GPIO, chạy nhanh mã tương thích và thử bốn ảnh BIN đã kiểm chứng. Các mục dưới đây mô tả cả phần dự kiến. [V3.5](QA-V3.5.md) thêm hai ảnh đo GPIO. Kiểm chứng phía phát SPI và I2C trên hai chip ảo. Chưa có thiết bị nhận, build V4 hoặc USB.

## 1. Bắt đầu từ thứ người dùng đang có

| Đầu vào | PinLab cần làm trước | Hành động khi đủ dữ liệu | Khi chưa đủ |
|---|---|---|---|
| A · Tệp `.bin` | Kiểm tra định dạng, chip đích, phạm vi ảnh và mã SHA-256 | Mở ảnh flash đủ thành phần với trình giả lập đã kiểm chứng cho chip đó | Liệt kê thành phần thiếu hoặc báo chưa nhận dạng được. Vẫn cho xem báo cáo |
| B · URL GitHub | Xác định kho, ref và commit. Lấy bản chụp tại commit đó | Chuyển sang cùng quy trình xử lý với ZIP. Chọn thư mục dự án và cấu hình build | Khi không tải được, hướng dẫn tải ZIP của cùng commit. Nếu là tệp phát hành BIN, dùng A |
| C · ZIP | Đọc cây tệp có giới hạn, tìm các dự án và bộ ảnh flash | Mở mã để sửa, chạy phần được hỗ trợ hoặc chuyển gói nhị phân sang A | Cho chọn lại thư mục, chỉ ra thư viện, tệp, bo hoặc thiết lập chưa rõ |

**Thử BIN trong PinLab** · Mở [mẫu C3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-c3) hoặc [mẫu S3](https://pinlab-esp32-vn.ngocgia-82.chatgpt.site/#chip-s3), nhấn **Chạy chip ảo** rồi kiểm tra Serial Monitor. BIN chưa được kiểm chứng chỉ có báo cáo. Xem [điều kiện và giới hạn](QA-V3.4.md) trước khi mở rộng danh sách.

## 2. Luồng giao diện đề xuất

1. **Nhập firmware** mở ba lựa chọn BIN, GitHub, ZIP. Dự án hiện tại giữ nguyên. Tệp cục bộ được đọc tại máy.
2. **Kiểm tra** hiển thị tên, dung lượng, nguồn, mã băm, chip, cấu hình và phần còn thiếu. Người dùng chọn đúng thư mục gốc, môi trường và phiên bản bo khi có nhiều khả năng.
3. **Xem sơ đồ** hiển thị mỗi kết luận kèm nơi lấy thông tin. Chọn một tín hiệu để đi tới tệp và dòng. Chỉ tạo dự án mới từ các lựa chọn đã xác nhận. Nếu chỉ có BIN và chưa biết dây, cho xem log khi có thể chạy độc lập.
4. **Chọn chế độ** chỉ bật nút phù hợp. Khi bị khóa, hiện lý do và cách giải quyết ngay cạnh nút.
5. **Xem kết quả** tách nhật ký của trình thông dịch, trình biên dịch, chip ảo và bo USB. Ghi đầu vào, cấu hình, phiên bản công cụ, bằng chứng, giới hạn và lỗi. Có thể dừng và mở lại dự án cũ.

| Nút | Điều kiện bật | Kết quả được phép báo |
|---|---|---|
| Phân tích | Tệp qua kiểm tra kích thước và cấu trúc | Đã đọc dữ liệu, kèm cảnh báo |
| Chạy mã mẫu | Một chương trình thuộc tập con V3.2, đủ sơ đồ, không có lỗi chặn | Đã mô phỏng mã nguồn. Trạng thái này không chứng minh đã biên dịch |
| Biên dịch | Có nguồn, cấu hình và bộ build được duyệt ở V4 | Đã build đúng cấu hình, kèm danh sách sản phẩm và hash |
| Chạy chip ảo | Ảnh đủ, đích phù hợp, trình giả lập hỗ trợ và người dùng chủ động chạy | Phân biệt đã khởi động, có log ứng dụng, lỗi vòng lặp reset, hết thời gian và ngoại vi chưa hỗ trợ |
| Kết nối USB | Theo mốc riêng PL-029–031 | Bằng chứng trên bo thật ghi riêng cho từng bo và revision |

## 3. A · Chạy BIN theo bằng chứng

### Xác định loại tệp

- **Chỉ có tên `firmware.bin`.** Đọc kích thước, SHA-256, kiểm tra giới hạn đoạn và cấu trúc header theo [định dạng ảnh Espressif](https://docs.espressif.com/projects/esptool/en/latest/esp32c3/advanced-topics/firmware-image-format.html). Đối chiếu kết quả trên mẫu chuẩn với [esptool image-info](https://docs.espressif.com/projects/esptool/en/latest/esp32s3/esptool/basic-commands.html#output-bin-image-details-image-info). Tên tệp, kích thước hoặc một byte nhận dạng không đủ để kết luận đây là ảnh đầy đủ.
- **Chỉ có app hoặc OTA.** Đề nghị lấy bản merged đúng phiên bản, hoặc bootloader, bảng phân vùng, app, các vùng dữ liệu bắt buộc và mô tả địa chỉ từ cùng lần build. Hiển thị tệp còn thiếu. Không ghép bootloader mẫu hoặc đoán offset.
- **Có gói nhiều tệp.** Ưu tiên thông tin từ `flasher_args.json`, `flash_args` hoặc manifest đã đối chiếu. Chỉ đọc trường dữ liệu được hỗ trợ. Kiểm tra tệp thật, kích thước, phạm vi, vùng chồng lấn, chip, app khởi động và phân vùng. Tạo ảnh mới trong bộ nhớ, giữ nguyên bản gốc.
- **Ảnh merged.** Kiểm tra địa chỉ gốc, bootloader, bảng phân vùng, app và các vùng bắt buộc theo bố cục đã xác định. Kết quả chỉ đọc header ảnh đầu tiên không đủ xác nhận các phần còn lại.
- **Không nhận dạng, mã hóa hoặc phụ thuộc dữ liệu riêng của thiết bị.** Đánh dấu chưa đủ điều kiện và yêu cầu bản thử nghiệm phù hợp từ tác giả. Không yêu cầu khóa bí mật. Mã băm tự tính giúp nhận dạng tệp, chỉ có giá trị đối chiếu nguồn khi so với giá trị độc lập đáng tin cậy.

### Chọn trình giả lập

| Công cụ | Vai trò đề xuất | Điều phải kiểm chứng |
|---|---|---|
| [ESP-EMU WebAssembly](https://github.com/espressif/esp-emulator/blob/main/docs/guides/BROWSER.md) | Thử đầu tiên vì có bản chạy trong trình duyệt cho cả hai chip | Phiên bản phát hành cụ thể, quyền phân phối từng thành phần, kích thước tải, Worker, log, dừng, sử dụng RAM và khả năng gắn thiết bị ảo |
| [QEMU ESP32-C3](https://docs.espressif.com/projects/esp-idf/en/stable/esp32c3/api-guides/tools/qemu.html) và [QEMU ESP32-S3](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-guides/tools/qemu.html) | Kiểm thử đối chiếu trên môi trường phát triển hoặc CI tách biệt | Ảnh flash, phiên bản QEMU, khả năng mô phỏng từng ngoại vi và cách thu log |
| [Wokwi](https://docs.wokwi.com/guides/esp32) | Đối chiếu thủ công tùy chọn với mẫu có quyền chia sẻ | Chỉ dùng khi người dùng chọn. Không tự chuyển tệp cho dịch vụ bên ngoài |

**Hai thử nghiệm phải độc lập.** Dùng một ảnh C3 và một ảnh S3 có mã nguồn, gói build và chuỗi log kỳ vọng do nhóm tự tạo. Cả hai phải in dấu hiệu ứng dụng đã vào setup và bộ đếm tăng ít nhất hai lần. Chạy lại hai lượt, thử dừng giữa chừng, ảnh sai đích và ảnh thiếu dữ liệu. Log ROM riêng lẻ chưa chứng minh ứng dụng chạy. Nếu không có log, kiểm tra kênh console dự kiến và ghi “Chưa quan sát được đầu ra”.

Tách kết quả chip C3 khỏi xác minh pinout Super Mini. Với S3 N16R8, kiểm tra riêng cấu hình flash 16 MB, PSRAM Octal 8 MB và hành vi cấp phát thực tế của mẫu. Xác minh từng ngoại vi theo [bảng tính năng ESP-EMU](https://github.com/espressif/esp-emulator/blob/main/docs/guides/FEATURES.md). Chỉ công bố những tổ hợp có bằng chứng. Không tự gắn mô hình ST7789 của V3.2 vào firmware nếu chưa có cầu nối giao dịch SPI.

## 4. B và C · Một quy trình cho mã nguồn

**Làm ZIP trước.** Dùng chính ZIP PinLab xuất làm mẫu đầu tiên. Trong [archive.mjs](../../web/core/archive.mjs), một ZIP có cả `Arduino/PinLab/PinLab.ino` và `PlatformIO/src/main.cpp` cùng `PlatformIO/platformio.ini`. Trình nhập phải đề xuất hai lựa chọn. Nếu ghép cả hai, chương trình sẽ có hai bản setup và loop.

| Dạng dự án | Dấu hiệu cần đọc | Phạm vi đầu tiên |
|---|---|---|
| Arduino | Thư mục sketch, tệp chính cùng tên, các tab INO, C++ và header | Chạy nhanh sketch đơn tương thích. Nhiều tab cần giữ thứ tự và bản đồ dòng theo [quy trình Arduino](https://docs.arduino.cc/arduino-cli/sketch-build-process/) |
| PlatformIO | `platformio.ini`, từng `[env:…]`, board, framework, thư mục nguồn, cờ build, phụ thuộc | Chọn một môi trường. Hiển thị giá trị chưa giải được. Kiểm tra thủ công trước khi tạo cấu hình build tối thiểu |
| ESP-IDF | `CMakeLists.txt`, `main/`, components, sdkconfig, bảng phân vùng | Đọc cây tệp, gợi ý chip, xem dữ liệu build có sẵn. Hoãn build tổng quát cho đến khi có bộ xử lý riêng |
| Kho nhiều ví dụ | Nhiều thư mục hợp lệ hoặc nhiều bo | Chọn rõ thư mục và môi trường. Giữ đường dẫn gốc để truy lỗi |
| ZIP phát hành | BIN, bảng phân vùng và metadata | Dùng bộ kiểm tra A. Nếu có cả nguồn và BIN, lưu quan hệ là chưa xác minh cho đến khi có bằng chứng cùng bản build |

**Nhập GitHub.** Bắt đầu với kho công khai, URL gốc và ô ref riêng. Dùng [GitHub Commits](https://docs.github.com/en/rest/commits/commits#get-a-commit) để chốt SHA, rồi lấy [ZIP tại SHA đó](https://docs.github.com/en/rest/repos/contents#download-a-repository-archive-zip). Nếu trình duyệt gặp hạn mức, CORS hoặc chuyển hướng không dùng được, cho tải ZIP thủ công. Cảnh báo submodule, Git LFS và phụ thuộc chưa có. Chưa hỗ trợ kho riêng ở lượt đầu. Không nhúng token trong JavaScript, URL, JSON hay nhật ký.

### Ví dụ suy ra mạch ST7789

Giả sử tệp của dự án chứa các dòng dưới đây và đã xác nhận biến `tft` dùng đối tượng SPI tương ứng.

```cpp
constexpr int SCK_PIN = 42;
constexpr int MOSI_PIN = 41;
SPI.begin(SCK_PIN, -1, MOSI_PIN, -1);
tft.init(240, 240, SPI_MODE3);
```

| Kết luận trong báo cáo | Bằng chứng |
|---|---|
| SCK 42, MOSI 41 | Đối số của SPI.begin và hai hằng đã giải |
| Kích thước 240 × 240, MODE3 | Lệnh init trong cấu hình đang chọn |
| CS màn, DC, RST, BLK và nguồn chưa rõ | Cần xem constructor, cấu hình khác hoặc sơ đồ thật. Đối số SS của SPI.begin không đủ kết luận chân CS màn |

Nếu firmware có hai nhánh điều kiện cho S3 và C3, chỉ phân tích nhánh xác định được theo môi trường. Giữ các khả năng mâu thuẫn và vị trí từng dòng. Không chép DC 43, RST 44 hoặc CS −1 từ preset cá nhân sang dự án nhập. Động tác đổi chân trên sơ đồ chỉ tạo đề xuất sửa mã kèm bản so sánh. Không sửa BIN bằng thao tác kéo dây.

## 5. Kiến trúc để các AI triển khai tiếp

```mermaid
flowchart TD
  A["A · BIN"] --> I["Kiểm tra ảnh flash"]
  B["B · GitHub tại SHA"] --> Z["Đọc ZIP có giới hạn"]
  C["C · ZIP trên máy"] --> Z
  Z -->|"Gói nhị phân"| I
  Z -->|"Mã nguồn"| P["Chọn dự án và môi trường"]
  P --> D["Bằng chứng GPIO và sơ đồ"]
  D -->|"Mã tương thích"| S["Mô phỏng V3.2"]
  P -->|"Khi có V4"| F["Build cô lập"]
  F --> I
  I -->|"Đủ điều kiện"| E["Giả lập chip"]
  I -->|"Chưa đủ"| R["Báo phần còn thiếu"]
```

| Thành phần dự kiến | Trách nhiệm và ranh giới |
|---|---|
| `web/import/` | Đọc tệp, GitHub, ZIP, phân loại dự án, xác định khả năng thao tác. Không thực thi nội dung nhập |
| `web/analysis/` | Lấy bằng chứng theo tệp, dòng, điều kiện build. Chỉ chuyển kết quả đã xác nhận cho [project.mjs](../../web/core/project.mjs) và [validate.mjs](../../web/core/validate.mjs) |
| `web/ui/firmware-import.mjs` | Tạo bản xem trước và dự án mới sau xác nhận. Tách khỏi [firmware.mjs](../../web/ui/firmware.mjs) vốn hiển thị sơ đồ trong trình soạn thảo |
| `web/emulation/` | Adapter riêng cho chip, Worker riêng, giới hạn thời gian và log, cấu hình chip, khả năng từng ngoại vi. Tái sử dụng nguyên tắc runId và seq từ [protocol.mjs](../../web/sim/protocol.mjs) |
| `builder/` | Phạm vi V4. Tác vụ độc lập theo PL-025–028, khóa phiên bản, lưu kết quả theo hash của toàn bộ đầu vào |
| `tests/firmware/` | Mẫu tổng hợp, kiểm thử phân loại, chống mất dữ liệu, test adapter giả và bằng chứng thực nghiệm tách riêng |

### Hợp đồng dữ liệu đề xuất

Lưu phiên nhập `FirmwareSessionV1` riêng. Không nhét kho mã hoặc BIN vào ProjectV2. Mặc định giữ dữ liệu tạm trong phiên. Nếu người dùng chọn lưu, dùng IndexedDB cho blob, có hạn mức và nút xóa. Giữ mã nguồn gốc bất biến, bản sửa lưu theo đường dẫn.

- `origin` gồm loại, kho và commit khi có, tên tệp an toàn, hash và thời điểm nhập. Tách hash ZIP khỏi hash cây nội dung đã chuẩn hóa.
- `files[]` gồm đường dẫn tương đối chuẩn hóa, số byte, hash, loại và khóa blob. `selected` ghi thư mục, môi trường, chip, bo và revision. Dùng null khi chưa rõ.
- `claims[]` ghi tín hiệu, giá trị, trạng thái, tệp, dòng, điều kiện và lý do. Phân biệt bằng chứng từ mã, xác nhận thủ công, mâu thuẫn và chưa rõ.
- `image` ghi loại, chip, nguồn layout, các vùng gồm offset, độ dài, hash, cùng thành phần bắt buộc còn thiếu. Không lấy chuỗi lệnh trong manifest làm lệnh thực thi.
- `capabilities` do PinLab tính lại sau mỗi thay đổi. Mỗi thao tác có cờ cho phép và danh sách lý do chặn. Không tin cờ từ tệp nhập.
- `runs[]` ghi engine, phiên bản, hash đầu vào, cấu hình, thời gian, điều kiện dừng, log đã lọc và bằng chứng ứng dụng. Đổi mã, môi trường hoặc ảnh khiến kết quả trước đó trở thành cũ.

### Bảo vệ dự án và máy người dùng

- Đề xuất giới hạn ban đầu cho ZIP là 25 MiB nén, 100 MiB sau giải nén, 2.000 mục, 2 MiB mỗi tệp mở trong trình soạn thảo. BIN đơn tối đa 32 MiB. Đây là ngân sách ứng dụng cần đo lại, không phải giới hạn chip. Đếm cả byte thực trong lúc đọc. Dừng và dọn phiên tạm nếu vượt giới hạn.
- Không chấp nhận đường dẫn tuyệt đối, thoát thư mục, liên kết tượng trưng, tên trùng sau chuẩn hóa, ZIP mã hóa hoặc tự giải nén lồng nhau. Hiển thị tệp, README và log dưới dạng văn bản. Xem [hướng dẫn OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
- Không thực thi [extra_scripts của PlatformIO](https://docs.platformio.org/en/latest/projectconf/sections/env/options/advanced/extra_scripts.html), CMake, hook hoặc lệnh lấy từ README trong quá trình nhập. Ở V4, ưu tiên bộ build dùng một lần, cấu hình tái tạo từ danh sách cho phép, tách tải thư viện, không có bí mật, cổng USB hoặc mạng tùy ý. Hạn thời gian, RAM, CPU, dung lượng và dọn sạch sau khi hủy.
- Trình giả lập tách khỏi dữ liệu dự án và phiên đăng nhập, ưu tiên origin riêng, chặn kết nối mạng ra, tắt relay, thiết bị thật và plugin nhập ngoài. Worker hỗ trợ dừng và giữ giao diện phản hồi. Kiểm tra chính sách cô lập của môi trường triển khai trước khi nhận ảnh lạ.
- Không tự chạy sau khi nhập, không tự tải firmware lên dịch vụ khác, không ghi flash thật. Cảnh báo dữ liệu nhạy cảm trong cấu hình và ảnh flash. Dùng mẫu do nhóm tự tạo hoặc có quyền chia sẻ trong kho công khai.

## 6. Thứ tự phát triển

| Mốc đề xuất | Công việc | Điều kiện kết thúc |
|---|---|---|
| V3.3 · Nhập và phân tích | PL-050–054 | ZIP xuất từ PinLab nhập lại được. GitHub chốt được commit hoặc có đường lui ZIP. BIN có báo cáo loại và phần thiếu. Cả ba không làm mất nháp |
| Thử nghiệm song song V3.3 | PL-055 | Báo cáo chạy ESP-EMU riêng cho C3 và S3, có log, thời gian, bộ nhớ và quyết định tiếp tục hoặc hoãn theo từng chip |
| V3.4 · Làm việc với dự án | PL-056–058 | Sửa được nhiều tệp, chạy sketch tương thích, xác nhận sơ đồ. Chỉ mở thử nghiệm BIN cho đích vượt qua kiểm chứng |
| V3.6 · ST7789 | PL-061 | [Bốn khung đã xác minh](QA-V3.6.md) từ hai BIN và hai bảng màu. |
| V3.5 · Bàn đo GPIO | PL-060 | [Ma trận đã đo](QA-V3.5.md) cho C3 và S3, kiểm tra SPI và I2C phía phát, không suy ra hiển thị hay ACK từ UART |
| V4.0 · Biên dịch | PL-025–028 và PL-059 | Nguồn đã duyệt tạo được gói tái lập có layout và hash. Tệp ứng dụng đơn lẻ vẫn được phân biệt với gói đầy đủ |
| V5 · Bo thật | PL-029–031 | Theo lộ trình hiện hành. Tách xem Serial khỏi đồng ý nạp, kiểm tra riêng từng bo |

**Chốt phiên bản.** Giữ V5 cho USB để thống nhất với [lộ trình hiện hành](PinLab-ROADMAP.md). Trình thiết kế hình dáng module cá nhân là nhánh độc lập. Chưa chuyển việc V4 sang triển khai. Nếu ESP-EMU không phù hợp môi trường web, vẫn phát hành nhập và báo cáo, cho xuất gói để người dùng chủ động thử bên ngoài.

## 7. Giao việc cho phiên phát triển tiếp theo

> Đọc HANDOFF.md, QA-V3.4.md, decisions/ESP-EMU.md và tasks.json. Chạy node --test test.mjs và node docs/pinlab/next.mjs --check. PL-056–058 đã hoàn thành. PL-059 phụ thuộc bộ build V4 đang tạm dừng. PL-060 đã có FP-18. Đọc QA-V3.5.md và chạy lại hardware/check.mjs trước khi mở rộng kiểm thử ngoại vi.

**Mẫu đã dùng** · ZIP PinLab, kho ngocgia/PinLab tại commit ghi trong QA-V3.3, hai ảnh gộp và hai mẫu chẩn đoán UART. Mã nguồn nằm ở tests/firmware/emulator và tests/firmware/diagnostic. Không dùng hash của một bản dựng để suy ra hành vi của bản khác.
