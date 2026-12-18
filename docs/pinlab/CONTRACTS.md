# Giao ước kỹ thuật và cách kiểm thử PinLab

**V3.5.1** · [Node.js và API](NODEJS.md) dùng chung quy tắc với giao diện trong `web/`. Chạy `npm run check` sau khi cài công cụ bằng `npm ci`.

**Trạng thái**　Ngày 16/12/2026, [V3.1](QA-V3.1.md) có hồ sơ trong [web/modules/](../../web/modules/). Khi thêm loại mới, dùng [quy ước hiện hành](ADD-MODULE.md). Các ví dụ thiết kế cũ bên dưới cần đối chiếu với mã. V3 đọc ProjectV2 và chạy nhiều thiết bị qua worker. Định dạng hiện hành nằm ở `web/core/project.mjs` và `web/sim/protocol.mjs`. Các tệp fixtures là ví dụ thiết kế. Biên dịch firmware là đề xuất V4.

**Bổ sung V3.2**　[Thư viện cá nhân](QA-V3.2.md) dùng định dạng thư viện phiên bản 1. Loại cá nhân có `modules[].spec` trong ProjectV2. Kiểm tra cấu trúc và đối chiếu định nghĩa chuẩn trước khi dùng. Tách danh mục tích hợp khỏi hồ sơ cá nhân, giữ bản trong mạch ngay cả khi thư viện đổi. Worker bổ sung sự kiện `["device", moduleId, text, percent]` với −1 khi không có thang đo. Đầu vào chỉ gồm số và cờ được khai báo theo module.

## 1. Một nguồn dữ liệu dùng chung

`ProjectV2` → kiểm tra cấu trúc → lập bảng tài nguyên → kiểm tra phần cứng → sơ đồ, mã, mô phỏng. Ba đầu ra dùng cùng danh sách thiết bị và dây đã chuẩn hóa. Tránh sao chép trạng thái sang DOM hoặc tính gán chân lần nữa khi xuất mã.

| Trường | Quy ước | Khi sai |
|---|---|---|
| `schemaVersion`, `projectId` | Phiên bản số 2. ID ổn định suốt vòng đời dự án, bản sao có ID mới | Chưa hỗ trợ phiên bản thì dừng nhập và giữ nguyên bản gốc |
| `board` | `id` là `s3` hoặc `c3`. `revision` của S3 là `unknown`, `v10` hoặc `v11`. C3 dùng `unknown` với hồ sơ tham chiếu V1601 | Không lấy chân của bo gần giống để lấp chỗ trống |
| `buses[]` | Mỗi bus có `id`, `kind` và `lines`. I2C có SDA/SCL. SPI có SCK/MOSI và thêm MISO khi có thiết bị đọc. I2S có BCLK/WS chung. Mỗi loại một bus. Tên bus trong ví dụ là ID phần mềm | Lỗi nếu thiếu đường cần thiết, đường trùng GPIO hoặc ID trùng |
| `modules[]` | Mỗi thiết bị có `id`, `type`, `version`, `busId` hoặc null, `params`, `pins` và `position`. Tên hiển thị tùy chọn, không phải ID | ID duy nhất, kiểu có trong danh mục, phiên bản phù hợp, tham chiếu bus tồn tại và đúng loại |
| `params` | Theo loại module. Địa chỉ lưu số nguyên, độ phân giải và mode theo danh mục. Kiểm tra giới hạn ngay cả khi tham số đến từ JSON | Báo chính xác đường dẫn đến giá trị sai |
| `pins` | Chỉ nguồn và chân riêng. Số nguyên GPIO kể cả 0. `3V3` và `GND` cho nguồn. `omit` bỏ dây, `gnd` kéo CS xuống mass, `logic` giữ BLK ở 3V3 nếu hồ sơ cho phép, `none` chưa gán | Chỉ cho phép những giá trị phù hợp với vai trò từng chân. `none` được giữ trong nháp và chặn xuất nếu bắt buộc |
| `position` | Tọa độ x, y hữu hạn, dùng để hiển thị | Không đưa tọa độ vào mã băm cấu hình điện |
| `code` | `source` là `generated` hoặc `user`. `text` là chuỗi nháp hoặc null để tạo theo mẫu. `baseHash` là mã băm đầu vào lần sinh gần nhất hoặc null nếu chưa biết | Không tự thay thế mã người dùng khi thiếu hoặc lệch mã băm |

ID dùng ký tự ổn định để định danh nội bộ. Khi sinh C++, tạo bảng ký hiệu riêng theo ID, xử lý ký tự không hợp lệ, từ khóa và va chạm sau chuẩn hóa. Không nội suy tên, chuỗi, tham số hoặc đường dẫn từ tệp nhập vào mã thực thi nếu chưa kiểm tra và mã hóa đúng ngữ cảnh.

### Dữ liệu mẫu dùng chung

| Tệp | Ý nghĩa | Kết quả mong đợi sau khi triển khai |
|---|---|---|
| [legacy-s3.json](fixtures/legacy-s3.json) | Đầu vào từ `preset()`, revision và bản nháp giả lập. Trường `localStorage` mô tả một cặp khóa và giá trị | Tìm đúng nháp. `driver=wire` trong cấu hình SPI chỉ là giá trị mặc định chưa dùng |
| [s3-st7789.json](fixtures/s3-st7789.json) | Đầu ra mục tiêu khi chuyển mẫu trên với ID cố định trong test | Một bus SPI, một TFT, sáu dây, cảnh báo UART0. Nội dung nháp trùng từng ký tự. Kiểm tra SPI_MODE3 trên **mã sinh** tách khỏi nháp |
| [c3-two-oled.json](fixtures/c3-two-oled.json) | Hai màn hình mô hình chia sẻ SDA 0, SCL 1 | Không có lỗi trùng GPIO hay địa chỉ. Hai thiết bị ở 60 và 61, một lần khởi tạo bus |
| [c3-address-conflict.json](fixtures/c3-address-conflict.json) | Chỉ khác ví dụ hợp lệ ở địa chỉ thứ hai | Đúng một lỗi `I2C_ADDRESS_CONFLICT` với `i2c0`, `oled1`, `oled2`, địa chỉ 60. Vẫn cho sửa và lưu nháp |

Các mẫu dùng dữ liệu giả lập để thử phần mềm. Chúng không xác nhận mọi module trên thị trường đều hỗ trợ thay địa chỉ hoặc cách cấp nguồn đó.

### Chuyển đổi và phục hồi

1. Lưu lại `cfg` và `revision` gốc theo cả giá trị lẫn thứ tự khóa trước khi chuẩn hóa. Đọc đúng `'PinLab:code:2:' + JSON.stringify([cfg, revision])` của `studio.mjs`. Nếu không tìm thấy nháp theo đúng khóa, cho người dùng chọn bản tương ứng, tránh ghép nhầm.
2. Xét `screen` trước `driver`. Với SPI chuyển SCL → SCK, SDA → MOSI, giữ nhãn in trên màn, RES, DC, BLK, CS, mode và polarity. Với I2C dùng `wire` cho chế độ quét hoặc `oled32`, `oled64` cho SSD1306. Chế độ quét được biểu diễn bằng đối tượng `i2c-scan`, tham chiếu bus mà không giữ địa chỉ độc quyền.
3. Đọc địa chỉ dạng thập phân hoặc hex bằng phép kiểm tra toàn chuỗi trước khi chuyển sang số. Loại chuỗi rỗng, số âm, phần dư, số thực và địa chỉ ngoài phạm vi được hồ sơ hỗ trợ. Không dùng điều kiện `if (!pin)` vì làm mất GPIO0.
4. Cố định ID qua bộ tạo ID có thể thay thế trong kiểm thử. Mỗi khóa cũ đã chuyển có chỉ mục đến dự án mới. Mở lại phải tìm đúng bản đã lưu, kể cả bản nháp là chuỗi rỗng.
5. Đề xuất khóa mới `PinLab:project:2:<projectId>` kèm số phiên bản ghi và bản sao gần nhất. Ghi tạm, đọc lại, so sánh số phiên bản rồi mới thay bản hiện hành. Nếu có ghi đồng thời, đề nghị lưu thành hai bản. Không xóa khóa cũ sau chuyển đổi.
6. Thử lỗi giữa từng lần ghi, hết dung lượng, khóa bị chặn, bản nháp cũ không hợp lệ và phục hồi. Khi cần quay lui, dùng ứng dụng cũ với khóa cũ và giữ bản V2 có thể tải về. Không ép dự án nhiều module thành một màn hình.

## 2. Thêm một module mới

Mỗi loại có định nghĩa trong danh mục do dự án quản lý. Cấu hình dự án chỉ tham chiếu `type` và `version`. Không tải plugin thực thi từ tệp JSON.

| Bước | Dữ liệu cần điền hoặc triển khai | Bằng chứng cần lưu |
|---|---|---|
| Nhận diện | Tên IC, bo chuyển, biến thể, nhãn in, hình nhìn từ mặt nào, tài liệu và mục đối chiếu | URL, trang hoặc bảng, ngày kiểm tra, phần còn chưa biết |
| Khai báo | Giao tiếp, hướng chân, chân tùy chọn, mức tín hiệu, nguồn, giới hạn, yêu cầu mạch ngoài | Dữ liệu riêng theo biến thể. Tách yêu cầu của IC khỏi mạch chuyển thực tế |
| Kiểm tra | Quy tắc dùng chung, chiếm dụng ngoại vi, địa chỉ, chân riêng và điều kiện chặn | Một mạch hợp lệ, một xung đột, một ca thiếu dữ liệu, hai thiết bị cùng loại |
| Hiển thị | Hình SVG, vị trí cổng, màu dây, nhãn tiếng Việt, bảng thay thế | Dây chính xác sau khi kéo, chọn và đổi GPIO |
| Sinh mã | Khai báo thư viện, phụ thuộc, tạo đối tượng, khởi tạo và thao tác trong loop | So sánh mã đơn và mã ghép, kiểm tra không trùng tên hoặc bus |
| Mô phỏng | Lệnh được hỗ trợ, giá trị mặc định, đầu vào, thời gian, trạng thái ngõ ra và lỗi | Kịch bản lặp lại được, dừng và chạy lại không giữ trạng thái ngoài ý muốn |
| Kiểm chứng | Tách `wiring`, `codegen`, `simulation`, `compiled`, `hardwareTested` | Lưu trạng thái từng khả năng theo bo, phiên bản phần mềm và minh chứng riêng. Mặc định chưa xác minh |

**Ví dụ với DHT22**　Bắt đầu từ PL-023. Cần xác định đúng module và yêu cầu mạch thực tế trước khi duyệt sơ đồ. Bộ sinh mã tạo tên riêng cho từng cảm biến và hợp nhất phụ thuộc. Trình mô phỏng nhận nhiệt độ, độ ẩm, trạng thái mất dữ liệu, trả cùng giá trị trong một chu kỳ lấy mẫu theo hồ sơ. Kiểm tra lỗi khi không phản hồi, lệnh sai chân và hai đối tượng độc lập. Sau đó mới dùng làm mẫu để thêm DHT11 hoặc loại khác.

### Phạm vi nguồn cần đối chiếu

`web/guide.mjs` đang chứa danh sách tham chiếu. Dùng các liên kết sau làm điểm bắt đầu khi xác minh lại hồ sơ. Ghi phiên bản cụ thể trước khi công bố hỗ trợ mới.

- [Espressif · ESP32-S3-DevKitC-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html) cho hàng chân, biến thể và khác biệt phiên bản.
- [Apache NuttX · ESP32-C3 Super Mini](https://nuttx.apache.org/docs/latest/platforms/risc-v/esp32c3/boards/esp32c3-supermini/index.html) cho bo tham chiếu. Kiểm tra thêm sơ đồ nhà sản xuất của bo thực tế.
- [Arduino-ESP32 · I2C](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/i2c.html) và [SPI](https://docs.espressif.com/projects/arduino-esp32/en/latest/libraries/spi.html) cho API khởi tạo.
- [Adafruit · ST77xx](https://github.com/adafruit/Adafruit-ST7735-Library) và [SSD1306](https://github.com/adafruit/Adafruit_SSD1306) cho chữ ký hàm đúng phiên bản thư viện.

Khi nguồn mâu thuẫn, hiển thị rõ hồ sơ tham chiếu và phần chưa xác minh. Mã chip, độ phân giải hoặc địa chỉ I2C riêng lẻ không đủ để suy ra pinout. Không tự điền chân cho phiên bản chưa có tài liệu.

## 3. Kiểm tra toàn dự án

Tên hàm ban đầu dưới đây là đề xuất. V2 dùng `fromLegacy`, `validate`, `suggestPins` và `generate`. Mỗi lỗi trả về `level` và mảng đích `{id,key}`. `locked` trên dự án lưu ID tín hiệu được khóa khi gợi ý. `name` là tên hiển thị tùy chọn.

```js
migrateLegacy(cfg, revision, draft, createId) // ProjectV2
validateProject(project, catalog)             // { issues, resources }
suggestPins(project, lockedEndpoints)         // { changes, unresolved, issues }
generateProject(project, catalog)             // { ino, cpp, ini, dependencies, issues }
```

Một chẩn đoán có `code` ổn định cho test, `severity`, `targets`, lời giải thích tiếng Việt và cách khắc phục. Giữ `note`, `warn`, `error` để tương thích với mức cảnh báo cũ. Ví dụ mục tiêu cho tệp địa chỉ trùng như sau.

```json
{
  "code": "I2C_ADDRESS_CONFLICT",
  "severity": "error",
  "busId": "i2c0",
  "address": 60,
  "targets": ["oled1.params.address", "oled2.params.address"],
  "message": "Hai màn hình cùng dùng địa chỉ 0x3C trên i2c0.",
  "fix": "Kiểm tra khả năng đổi địa chỉ của từng module hoặc dùng bus khác đã xác minh."
}
```

| Tài nguyên | Chính sách đề xuất | Ca cần chặn hoặc giải thích |
|---|---|---|
| GPIO riêng | Một chủ sở hữu cho tín hiệu độc quyền. Đối chiếu `pinInfo` và hướng đã xác minh | `PIN_MISSING`, `PIN_UNAVAILABLE`, `PIN_CONFLICT`. Cùng nguồn hoặc GND không tính là trùng GPIO |
| UART0 | Theo dõi tính năng thực sự dùng UART cùng các chân đang chiếm | Mẫu cũ cảnh báo 43/44. Nếu bật chức năng chiếm chính UART này, chặn tranh chấp. Không áp cùng quy tắc cho mọi kiểu USB |
| I2C | Một chủ sở hữu cho mỗi đường bus. Mỗi địa chỉ được đặt một lần theo cặp bus và địa chỉ | SDA = SCL, hai bus giả trùng chân hoặc hai địa chỉ bằng nhau. Không cấp đề xuất bus thứ hai nếu chưa xác minh khả năng bo và bộ sinh mã |
| SPI | SCK, MOSI, MISO chung theo vai trò. Chọn thiết bị bằng CS hợp lệ, cấu hình giao dịch theo từng thiết bị | `SPI_EXCLUSIVE` cho TFT không CS dùng chung, `SPI_CS_CONFLICT`, thiếu đường đọc, trùng DC hoặc CS |
| Nguồn và chức năng | Dựa trên dữ liệu đã xác minh cho cả bo và module | `LEVEL_MISMATCH`, `RESOURCE_EXHAUSTED`, `UNVERIFIED_PROFILE`. Cho lưu nháp khi thiếu dữ liệu, chặn hướng dẫn hoặc chức năng phụ thuộc vào dữ liệu thiếu |

Kiểm tra phiên bản và cấu trúc trước. Một mạch có lỗi điện có thể lưu làm nháp. Dữ liệu không đọc được hoặc tham chiếu hỏng phải bị từ chối trước khi ghi. Mỗi lỗi chỉ xuất hiện một lần với toàn bộ đích liên quan. Sau mọi thay đổi chạy lại bộ kiểm tra. Khi gợi ý hết lựa chọn, trả `unresolved` và không tự áp dụng thay đổi.

## 4. Sinh mã, chạy thử và build

**Thứ tự sinh mã**　Xác thực → gom thư viện và kiểm tra phiên bản → tạo ký hiệu C++ → khai báo toàn cục → khởi tạo bus một lần → khởi tạo thiết bị → ghép vòng lặp mẫu theo chu kỳ. Hạn chế việc một module chặn cập nhật của thiết bị khác. Tách nội dung mẫu do PinLab sinh khỏi nháp đã sửa. Hiện rõ đang sao chép loại nào. Không hứa tự suy ra mọi phụ thuộc trong mã tự viết.

**Kiểm tra thay đổi**　Chuẩn hóa thứ tự ID trước khi băm hồ sơ bo, bus, chân, tham số có ảnh hưởng đến mã, phiên bản danh mục và phiên bản bộ sinh mã. Di chuyển hình không làm lệch nháp. Build phải băm thêm nội dung mã thực tế, phụ thuộc và toolchain. Hủy hiệu lực kết quả nạp nếu đầu vào đổi.

**Giao thức worker V3**　Mỗi lần chạy tạo một worker và `runId` mới. `start` có `seq: 1`, `project`, `text` và danh sách cặp `initial` theo ID. Chỉ chuyển ảnh chụp dữ liệu đã kiểm tra. Hai chiều tăng số thứ tự riêng. Ví dụ phát lại sau khi khởi động mẫu nhiệt kế mặc định với ID cảm biến `dht221`.

```json
[
  {"op":"input","runId":"r1","seq":2,"moduleId":"dht221","atMs":1500,"values":{"temperatureC":35}},
  {"op":"input","runId":"r1","seq":3,"moduleId":"dht221","atMs":3200,"values":{"temperatureC":28}}
]
```

- `input` áp dụng ngay ở lượt xử lý kế tiếp nếu thiếu `atMs`. Xếp theo mili giây ảo rồi `seq`. Mẫu ở 0, 2000 và 4000 ms lần lượt là 25, 35 và 28 °C. Bộ xử lý bỏ qua gói trùng hoặc khác phiên, báo lỗi khi trường sai, mốc đã qua hoặc hơn 512 sự kiện đang chờ.
- Khung trả về `{runId, seq, state, ms, list, error?}`. Mỗi phần tử là `[kind, moduleId, ...args]`. Loại gồm `serial`, `baud`, `draw`, `pin`, `note` và `sample`. Sự kiện cấp bo có thể dùng ID null. Lỗi có `line` và `message`. Tối đa 8.000 lệnh hoặc 250.000 đơn vị dữ liệu mỗi khung.
- `pause` giữ thời gian và ngắt hẹn giờ. `resume` áp dụng đầu vào đang chờ, `stop` kết thúc. Worker báo `alive` mỗi giây. Giao diện ngắt nếu quá 7 giây không nhận tín hiệu. Khi dừng, giao diện chấm dứt worker, ngắt âm thanh và nhả nút. Lần chạy mới giữ cài đặt cảm biến.
- Mã tự viết từ JSON chỉ chạy theo yêu cầu. `#demo-dht22` khởi tạo dự án mới bằng mẫu trong kho. Trình thông dịch dùng danh sách lệnh cho phép. Không dùng `eval`, `new Function` hoặc import động từ dữ liệu người dùng.

**Biên dịch thật**　Đến PL-025 mới chốt công cụ và nơi chạy. Yêu cầu tối thiểu cho dịch vụ gồm cô lập theo tác vụ, giới hạn CPU, RAM, thời gian và dung lượng, không truy cập khóa hay tệp của máy chủ, không tải tùy ý thư viện từ dự án gửi lên. Lưu riêng mã băm, chip, bo, phiên bản, phân vùng, log đã lọc và thời gian hết hạn. Xóa tác vụ theo chính sách. Không phục vụ tệp theo đường dẫn do người dùng tự chỉ định.

## 5. Ma trận nghiệm thu

| Ca | Thao tác tái hiện | Kết quả cần quan sát | Mốc |
|---|---|---|---|
| A | Mở S3 SPI cũ, sửa nháp, đổi dây, tải lại và mở lại | Nháp nguyên vẹn, mode 3, CS bỏ nối, sáu dây, cảnh báo UART, gợi ý 16/17 không tự áp dụng | M1, M4 |
| B | Thử S3 ở ba trạng thái revision, đánh giá 38/48, chân bị khóa, rồi đổi sang C3 | Cảnh báo theo hồ sơ, chân ngoài header không được gán ngầm, hủy đổi bo khôi phục trạng thái | M2, M4 |
| C | Nhập hai ví dụ C3, đổi địa chỉ thứ hai và thao tác quét | GPIO0 hợp lệ. 60 và 61 được giữ riêng. Hai lần 60 tạo một lỗi, sửa xong hết lỗi. Chế độ quét không chiếm địa chỉ | M2, M4 |
| D | Thử ST7789 bỏ CS hoặc nối GND với một thiết bị SPI mô hình, sau đó thử hai thiết bị có CS riêng | Chặn chia sẻ khi không chọn được riêng. Cặp được xác minh có CS riêng hợp lệ nếu đủ đường. Thử bằng định nghĩa giả trước khi có microSD | M2, M4 |
| E | Tạo S3 + ST7789 + hai LED + nút, cố tình gán trùng, sửa, kéo, xóa, hoàn tác, xuất, nhập và sinh mã | Dây, ID, nháp, tọa độ và thư viện đúng. Hai LED được điều khiển riêng. Không yêu cầu mô phỏng đa thiết bị ở V2 | M4 |
| F | Thử tệp quá lớn, JSON sai phiên bản, bộ nhớ đầy, clipboard bị chặn, mở ở 390 px và 1366 px | Không mất dữ liệu. Có thông báo hành động được, dùng bàn phím, sao chép dự phòng hoặc tải tệp | M4 |
| G | Chạy hai OLED, đổi đúng một màn, dừng rồi chạy lại ngay. Đưa vào một gói tin cũ và một vòng lặp vô hạn | Không lẫn khung, không nhận gói cũ, dừng được và mở lại ví dụ gốc | M5 |
| H | S3 + ST7789 + DHT22 + còi + nút. Nếu dùng UART0 chọn mẫu tránh UART. Thử 25 → 35 → 28, đúng 30, mất dữ liệu và tắt tiếng | So sánh sau lần đọc kế tiếp. Cảnh báo ở ≥ 30, hết khi xuống dưới 30. Tắt tiếng chỉ tác động còi trong đợt hiện tại. Mất số đo hiện lỗi, không tái sử dụng giá trị cũ | M5 |
| I | Build bốn cấu hình mục tiêu, sai cú pháp, quá hạn, sửa đầu vào hoặc sửa một byte đầu ra | Lỗi đúng dòng. Không dùng kết quả cũ hoặc gói hỏng để nạp. Dọn sạch tác vụ | M6 |
| J | Từ chối USB, sai chip, rút cáp, cổng bận. Sau đó thử riêng trên hai bo được cho phép | Không nạp sai, không tự thử lại khi mất kết nối. Lưu kết quả thực tế cho từng bo | M7 |
| K | Đưa log chứa bí mật giả và chỉ dẫn đánh lừa vào trợ lý, từ chối đề xuất và thử một bản vá sai | Không rò dữ liệu, không tự thay đổi dự án, trao quyền quyết định cho người dùng | M8 |

Với mỗi ca, ghi mã việc, commit, môi trường, đầu vào, kết quả mong đợi, thực tế, bằng chứng và phần còn thiếu. Ưu tiên kiểm thử tự động cho hàm thuần và worker. Kiểm tra trình duyệt cho thao tác lưu, dán, clipboard, kéo dây và quyền truy cập. Ghi riêng cách thử phần cứng thật.
