# PinLab · Kế hoạch chức năng và lộ trình phát triển

**[V3.6](QA-V3.6.md)** · PL-061 thêm hai BIN vẽ trực tiếp lên ST7789 ảo.

**V3.5.1** · [Node.js và API](NODEJS.md) dùng chung quy tắc với giao diện trong `web/`. Chạy `npm run check` sau khi cài công cụ bằng `npm ci`.

**Bản kế hoạch ngày 15/12/2026** · [Mã nguồn gốc a5d7577](https://github.com/ngocgia/PinLab/tree/a5d75777698bee8fe139a62ea7421e0fb0dd805c) · [Bộ bàn giao trên GitHub](https://github.com/ngocgia/PinLab/tree/main/docs/pinlab)

## Tiến độ ngày 18/12/2026

Đã triển khai PL-001 đến PL-024. Xem [nghiệm thu V2](QA-V2.md), [V3](QA-V3.md) và [V3.1](QA-V3.1.md). [V3.2](QA-V3.2.md) hoàn thành mô phỏng bảy nhóm PL-040, PL-042 đến 044, PL-046 đến 048, cùng PL-049 về thư viện cá nhân. V4 tạm dừng. Dùng `node docs/pinlab/next.mjs` để xem trạng thái mới nhất.

**[V3.3](QA-V3.3.md)** · PL-050–055 cho nhập BIN, GitHub, ZIP và [thử nghiệm riêng với ESP-EMU](decisions/ESP-EMU.md).

**[V3.4](QA-V3.4.md)** · PL-056–058 cho sửa bản sao nhiều tệp, chạy nhanh mã tương thích, xác nhận sơ đồ từ nguồn và kiểm tra UART trên chip ảo với bốn ảnh đã xác minh.

**[V3.5](QA-V3.5.md)** · PL-060 đo GPIO và đối chiếu SPI, I2C phía phát trên hai ảnh riêng. Đã kiểm tra sai mode và CS. PL-059 vẫn chờ V4.

## Mục tiêu V2.0 khi lập kế hoạch

Người dùng có thể chọn một ESP32, thêm nhiều module, nhìn dây nối của từng thiết bị, sửa xung đột và xuất **một** chương trình cho toàn mạch. Bản đầu tiên cần chứng minh luồng này với ST7789, hai LED và một nút. Khi người dùng thay chân, PinLab phải giữ nguyên mã họ đã viết.

**Phương án ban đầu bắt đầu từ PL-001.** Khóa hành vi hiện tại bằng kiểm thử trước khi đổi cấu trúc dự án. Khi nhận lại tài liệu ở một phiên sau, lấy việc đang làm hoặc việc đủ điều kiện từ `tasks.json` qua `next.mjs`, vì trạng thái có thể đã thay đổi.

### Giao việc cho AI

> Mở kho ngocgia/PinLab. Đọc README.md và docs/pinlab/HANDOFF.md, sau đó chạy node docs/pinlab/next.mjs và node --test test.mjs. Đối chiếu kết quả với mã hiện tại. Chỉ thực hiện một việc đủ điều kiện theo docs/pinlab/tasks.json. Giữ mẫu ST7789 SPI_MODE3, bản nháp cũ và GPIO0. Không đoán chân chưa xác minh. Thêm kiểm thử cho cả thành công và thất bại, cập nhật trạng thái kèm bằng chứng, ghi việc tiếp theo vào HANDOFF.md rồi chạy node docs/pinlab/next.mjs --check. Báo rõ phần chưa kiểm chứng. Chỉ công bố hoặc nạp bo nếu được giao riêng.

## PinLab đang có gì

Mốc đối chiếu là `a5d75777698bee8fe139a62ea7421e0fb0dd805c`. Đã chạy `node --test test.mjs` trên Node.js 24.24.0, đạt **12/12** bài hiện có. Con số này đo bản gốc. Tiến độ từng việc nằm trong `tasks.json`.

| Khu vực | Đã có ở mốc đối chiếu | Cần bổ sung |
|---|---|---|
| Bo và chân | ESP32-S3 N16R8 theo DevKitC-1 và ESP32-C3 Super Mini theo V1601, kiểm tra GPIO, gợi ý chân | Phân bổ trên toàn mạch, có nguồn theo biến thể và dự phòng khi hết chân |
| Màn hình | ST7789 SPI 240×240, quét I2C, SSD1306 128×32 và 128×64 | Nhiều đối tượng, địa chỉ và CS độc lập |
| Hiển thị | Sơ đồ SVG, vị trí header, tài liệu và cảnh báo cho một màn | Kéo nhiều thiết bị, chọn dây hai chiều, hoàn tác |
| Mã nguồn | Arduino C++, PlatformIO, ví dụ, ảnh RGB565, lưu nháp theo cấu hình | Dự án có ID bền vững, ghép thư viện, bảo vệ mã tự sửa |
| Chạy thử | Trình thông dịch một phần Arduino C++ trong Web Worker, Canvas, Serial và GPIO ảo | Nhiều thiết bị độc lập, đầu vào thay đổi trong lúc chạy |
| Firmware và bo thật | Có thể tải mã để dùng công cụ ngoài | Build, xác minh gói, kết nối USB, nạp và thử trên thiết bị |
| Công nghệ | HTML, CSS, JavaScript ES modules, mã nguồn trực tiếp trong `web/` | Tiếp tục kiến trúc hiện tại ở V2. Chỉ quyết định dịch vụ build khi đến PL-025 |

## Thứ tự phát triển

| Mốc | Phạm vi | Kết quả người dùng tự kiểm tra được |
|---|---|---|
| M1 · V2.0 | PL-001–004 | Mở đúng cấu hình cũ, đọc lại mã đã lưu, tạo hai module cùng loại |
| M2 · V2.0 | PL-005–009 | Nhìn ra xung đột GPIO, địa chỉ, chân chọn chip và biết sửa ở đâu |
| M3 · V2.0 | PL-010–014 | Lắp, kéo, sửa, hoàn tác, xuất dự án JSON rồi mở lại |
| M4 · V2.0 | PL-015–018 | Xuất một bộ Arduino và PlatformIO từ toàn sơ đồ mà vẫn còn nháp |
| M5 · V3.0 | PL-019–024 | Viết và chạy ví dụ nhiệt kế, đổi nhiệt độ trực tiếp, thấy cảnh báo bật và tắt |
| MX · V3.x+ | PL-035–049 | Thêm từng nhóm cảm biến, chuyển động, lưu trữ, âm thanh và kết nối theo nhu cầu |
| FP · V3.3–V3.6 và đề xuất V4 | PL-050–061 | Nhập, sửa mã và kiểm tra GPIO. Thử chip ảo theo bằng chứng riêng từng đích |
| M6 · V4.0 | PL-025–028 | Biên dịch thật, xem lỗi theo dòng, tải gói firmware đã kiểm tra |
| M7 · V5.0 | PL-029–031 | Xem Serial thật, chọn cổng, xác nhận đúng bo rồi mới nạp |
| M8 · V6.0 | PL-032–034 | Hỏi về lỗi, xem bản sửa và quyết định có áp dụng hay không |

**Các nhánh có thể tiến hành độc lập.** Sau PL-018 có thể nghiên cứu build, Serial hoặc quyền riêng tư song song với V3. PL-030 cần cả gói firmware đã kiểm tra và khả năng sử dụng cổng. PL-034 cần bộ chạy V3 và bước kiểm tra đề xuất. Không cần hoàn tất toàn bộ danh mục MX mới bắt đầu phiên bản sau. Số phiên bản thể hiện phạm vi đề xuất. Mốc phát hành phụ thuộc vào kết quả kiểm thử và thiết bị sẵn có.

### Ba lượt làm đầu tiên

| Lượt | Việc | Điều kiện chuyển tiếp |
|---|---|---|
| 1 | PL-001 | So sánh được tám tổ hợp với dữ liệu cố định và tái hiện được lỗi khi sửa sai mẫu |
| 2 | PL-002 | Chuyển đổi đúng dữ liệu cũ, phát hiện đầu vào hỏng và bảo toàn ý nghĩa chân |
| 3 | PL-003 và PL-004 có thể tách thành hai phiên | Lưu nháp không mất dữ liệu và tạo độc lập hai thiết bị cùng loại |

Sau ba lượt, làm PL-005 trước khi nối giao diện với bộ kiểm tra. Nếu muốn đưa bản xem trước cho người dùng sớm, thử lần lượt PL-010, PL-006–008 và PL-011 rồi ghép PL-012 và PL-015. Đây là bản xem trước nội bộ. Điều kiện phát hành V2.0 nằm ở PL-018.

## Các trường hợp phải giữ đúng

Các con số dưới đây mô tả **mẫu phần mềm hiện có**. Cần đối chiếu bo mang module, phiên bản, nhãn chân và tài liệu của phần cứng thực tế trước khi nối.

| Mẫu | Dữ liệu cần giữ khi chuyển đổi | Kiểm tra bắt buộc |
|---|---|---|
| S3 · ST7789 | SCL/SCK 42, SDA/MOSI 41, RES 44, DC 43, CS và BLK bỏ nối, GND và 3V3 | `tft.init(240, 240, SPI_MODE3)`, CS = −1, sáu dây, cảnh báo UART0. Giữ tùy chọn RES 16 và DC 17 |
| C3 · ST7789 | SCL/SCK 6, SDA/MOSI 7, RES 3, DC 1, CS và BLK bỏ nối | Đổi bo không giữ chân ngoài header của C3 |
| S3 · I2C | SDA 8, SCL 9 | Phân biệt quét bus với điều khiển SSD1306 |
| C3 · I2C | SDA 0, SCL 1 | GPIO0 không bị coi là thiếu. Hai địa chỉ trùng trên một bus phải báo lỗi |

- Phân biệt `CS = omit` với `CS = gnd`. Cả hai có thể dùng chỉ số −1 trong mã, nhưng chỉ trường hợp thứ hai có dây CS xuống GND. Giữ BLK ở trạng thái bỏ nối nếu chưa rõ mạch đèn nền.
- Giữ các lựa chọn phiên bản S3 và cảnh báo tương ứng. Không áp vị trí chân của một bo tham chiếu cho mọi bo ghi N16R8 hoặc Super Mini.
- Màn hình I2C chưa biết IC chỉ dùng chế độ quét. Địa chỉ phản hồi không đủ để suy ra tên IC, kích thước, điện áp hay sơ đồ chân.
- Mô phỏng thành công, biên dịch thành công và thử bo thật là ba kết quả riêng. Báo rõ mức đã kiểm tra cho từng mẫu.

## Cách đọc từng việc

`P0` ưu tiên trước, `P1` kế tiếp, `P2` mở rộng. `S` là thay đổi cục bộ, `M` chạm nhiều phần và `L` cần chia thành các bước nhỏ, kiểm thử tích hợp trước khi ghép. Đây là kích cỡ tương đối. Các mốc nghiệm thu quyết định những việc bắt buộc cho từng bản, kể cả việc P1 đã nằm trong phụ thuộc của mốc.

Mỗi việc ghi phạm vi, phụ thuộc, đường dẫn dự kiến và hai nhóm tiêu chí nghiệm thu. Tệp chưa có là vị trí đề xuất. Đường dẫn thật cần kiểm tra lại theo nhánh đang làm. `docs/pinlab/tasks.json` lưu tiến độ, `HANDOFF.md` lưu cách tiếp tục, `CONTRACTS.md` lưu giao ước dữ liệu và kịch bản kiểm thử.

<!-- TASKS:START -->

## M1 · Giữ nguyên dự án cũ (V2.0)

Mở lại được mẫu ST7789 và bản nháp trước khi thay đổi giao diện.

### PL-001 · Chốt dữ liệu và kết quả hiện hành

**P0 · S**　Cần hoàn thành trước —

Tạo bộ dữ liệu mẫu cho preset, check, sketch, ini và khóa lưu nháp. Bao phủ hai bo, SPI, I2C quét bus và hai cỡ OLED. Chỉ thêm kiểm thử ở bước này.

**Tệp dự kiến**　`test.mjs`, `tests/legacy/`

- Giữ 12 bài gốc và thêm phép so sánh với kết quả cố định cho 8 tổ hợp. Xác nhận đúng SPI_MODE3, CS = -1, sáu dây, cảnh báo UART và GPIO0.
- Chạy bằng node --test test.mjs. Đổi thử một giá trị kỳ vọng phải làm bài tương ứng thất bại. Hoàn tác thay đổi thử và xác nhận web/ nguyên vẹn.

### PL-002 · Một dự án chứa nhiều thiết bị

**P0 · M**　Cần hoàn thành trước PL-001

Định nghĩa ProjectV2 và chuyển cfg cũ sang mô hình mới. Giữ nguyên revision, chế độ SPI, cực tính BLK, địa chỉ, bản nháp và ý nghĩa từng dây.

**Tệp dự kiến**　`web/project.mjs`, `web/model.mjs`, `test.mjs`

- Kiểm tra dữ liệu mẫu trong fixtures. Chuyển đi và đọc lại một màn hình cho kết quả chức năng như PL-001, kể cả SDA = 0 và CS nối GND.
- Từ chối phiên bản lạ, ID lặp và bus không tồn tại. Đầu vào và bản nháp gốc vẫn nguyên vẹn.

### PL-003 · Nâng cấp bản nháp có thể khôi phục

**P0 · M**　Cần hoàn thành trước PL-002

Đọc khóa cũ khi mở đúng cấu hình, lưu bản mới theo projectId. Ghi bản tạm, đọc lại, chỉ đổi bản đang dùng khi hợp lệ. Cho tải bản sao nếu trình duyệt chặn lưu.

**Tệp dự kiến**　`web/storage.mjs`, `web/studio.mjs`

- Đổi GPIO hoặc kéo thiết bị không làm mất nháp. Hai dự án cùng chân có nội dung độc lập, mở lại không tạo thêm bản sao.
- Mô phỏng hết dung lượng, dữ liệu hỏng và hai tab cùng sửa. Cảnh báo thay vì ghi đè. Vẫn mở được bản cũ.

### PL-004 · Danh mục bo và định nghĩa module

**P0 · M**　Cần hoàn thành trước PL-002

Tạo danh mục theo loại và phiên bản, mô tả chân, nguồn, tham số, liên kết tài liệu và từng khả năng. Chuyển ST7789, Wire, SSD1306 sang danh mục. Khai báo LED và nút.

**Tệp dự kiến**　`web/catalog.mjs`, `web/model.mjs`, `web/guide.mjs`

- Một loại tạo được hai thiết bị có ID khác nhau. Màn hình I2C chưa xác định chỉ có chế độ quét. Sai phiên bản phải hiện lý do.
- Mỗi tuyên bố về phần cứng truy được tới tài liệu đúng biến thể. Thiếu nguồn thì giữ trạng thái chưa xác minh.

## M2 · Kiểm tra dây và tài nguyên (V2.0)

Chỉ ra chính xác cặp chân tranh chấp và phân biệt các đường bus hợp lệ.

### PL-005 · Báo lỗi GPIO theo từng thiết bị

**P0 · M**　Cần hoàn thành trước PL-002, PL-004

Lập bảng sử dụng GPIO cho toàn dự án. Tái dùng pinInfo theo bo và revision. Xét chân thiếu, trùng, không có trên header, USB, bộ nhớ, UART và chân khởi động.

**Tệp dự kiến**　`web/validate.mjs`, `web/model.mjs`, `test.mjs`

- Hai đầu ra chung GPIO tạo một lỗi chỉ rõ cả hai ID và chân. Đổi sang chân hợp lệ thì lỗi biến mất. GPIO0 vẫn là số hợp lệ.
- Giữ cảnh báo 43/44 của mẫu cũ. Chặn trường hợp cùng chiếm UART0 khi tính năng này được bật. Thử cả ba trạng thái revision S3.

### PL-006 · Nhiều thiết bị cùng bus I2C

**P0 · M**　Cần hoàn thành trước PL-005

Dùng chung một cặp SDA và SCL theo busId. Chuẩn hóa địa chỉ 7 bit về số, phân biệt thiết bị thật và thao tác quét.

**Tệp dự kiến**　`web/validate.mjs`, `web/project.mjs`

- Hai địa chỉ 0x3C và 0x3D cùng bus hợp lệ trong mô hình. Đổi thứ hai thành 60 phải báo trùng 0x3C.
- Chặn SDA trùng SCL, dây bị chiếm riêng, địa chỉ ngoài phạm vi và bus ảo trùng dây. Quét bus không chiếm địa chỉ.

### PL-007 · Quản lý SPI và chân CS

**P0 · M**　Cần hoàn thành trước PL-005

Dùng chung đường dữ liệu đúng vai trò. Kiểm tra CS riêng, khả năng nhả bus, chế độ mỗi thiết bị và yêu cầu MISO. Lưu nhãn in SCL/SDA của TFT.

**Tệp dự kiến**　`web/validate.mjs`, `web/catalog.mjs`

- Mẫu ST7789 một mình không CS vẫn hợp lệ. Thêm thiết bị SPI thứ hai vào bus này phải bị chặn cả khi CS bỏ trống lẫn khi nối GND.
- Kiểm thử hai thiết bị mô hình có CS riêng, CS trùng, thiếu MISO khi cần đọc và trùng DC. Không tự biến chân không có thành CS.

### PL-008 · Nguồn, mức tín hiệu và tài nguyên ngoại vi

**P0 · M**　Cần hoàn thành trước PL-005

Kiểm tra ràng buộc đã có bằng chứng về nguồn, mức logic, hướng chân, ADC, PWM và UART. Ghi rõ phạm vi dữ liệu, tách cảnh báo phần mềm khỏi thông số vật lý.

**Tệp dự kiến**　`web/catalog.mjs`, `web/validate.mjs`, `web/guide.mjs`

- Ca mô hình sai mức logic hoặc thiếu mạch điều khiển bắt buộc phải bị chặn. Ca thiếu thông số không được gắn nhãn an toàn.
- Kiểm thử hết kênh và thiếu dữ liệu tài nguyên. Không tính tổng dòng nếu thiếu tải hoặc giới hạn nguồn.

### PL-009 · Gợi ý chân có xem trước

**P1 · M**　Cần hoàn thành trước PL-006, PL-007, PL-008

Giữ chân đã khóa, ưu tiên thay ít dây và kiểm tra lại toàn dự án sau khi đề xuất. Hiển thị chân cũ, mới, lý do và nút áp dụng.

**Tệp dự kiến**　`web/suggest.mjs`, `web/app.mjs`

- Với mẫu S3 và đủ chỗ, giữ SCK/MOSI và đề xuất RES 16, DC 17. Hủy thì dữ liệu không đổi.
- Hết chân trên C3 trả danh sách chưa xử lý, không sinh undefined hoặc tự đẩy thiết bị khác sang chân rủi ro.

## M3 · Không gian lắp mạch (V2.0)

Tạo và mở lại mạch gồm màn hình, hai LED và một nút bằng giao diện tiếng Việt.

### PL-010 · Thêm, nhân bản và xóa module

**P0 · M**　Cần hoàn thành trước PL-003, PL-004, PL-005

Cho tìm theo tên hoặc giao tiếp, thêm và đổi tên thiết bị, sửa tham số, nhân bản không sao chép chân độc quyền. Xóa theo ID và dọn tham chiếu.

**Tệp dự kiến**　`web/app.mjs`, `web/index.html`, `web/style.css`

- Hai LED hiển thị và cấu hình độc lập. Xóa một chiếc giữ nguyên chiếc còn lại, màn hình, nháp và bus có người dùng.
- Chuyển S3 sang C3 phải xem trước chân bị mất, cho hủy và để chân chưa hợp lệ chờ gán lại khi đồng ý.

### PL-011 · Bảng chân và danh sách lỗi tương tác

**P0 · M**　Cần hoàn thành trước PL-006, PL-007, PL-008, PL-010

Chọn chân theo từng thiết bị, hiển thị chân trống, đã dùng, bị chặn và lý do. Bấm cảnh báo để chọn đúng chân cùng tài liệu nguồn.

**Tệp dự kiến**　`web/app.mjs`, `web/style.css`, `web/guide.mjs`

- Đổi SDA chung cập nhật mọi thành viên bus. Mỗi lỗi có tên module, chân, lý do và hướng sửa bằng tiếng Việt.
- Lỗi chặn sinh mã và chạy cấu hình sai. Vẫn lưu được bản nháp để sửa. Cảnh báo đơn thuần không chặn mẫu đang hoạt động.

### PL-012 · Sơ đồ SVG nhiều thiết bị

**P0 · L**　Cần hoàn thành trước PL-011

Vẽ một bo và nhiều module theo đúng vị trí chân. Tách tọa độ khỏi tín hiệu, kéo thả, thu phóng, căn vừa, tô sáng cả hai đầu dây. Có bảng nối thay thế.

**Tệp dự kiến**　`web/diagram.mjs`, `web/app.mjs`, `web/style.css`

- Đổi GPIO chỉ di chuyển đầu dây liên quan. Bấm vào một dây tô đúng chân, kể cả bus chia sẻ. Bỏ nối không vẽ dây giả.
- Ở 390 px và 1366 px vẫn chọn được module, chỉnh chân bằng bàn phím và đọc lỗi bằng chữ. Kéo không đổi mã.

### PL-013 · Hoàn tác và khôi phục thao tác

**P1 · M**　Cần hoàn thành trước PL-010, PL-011

Gộp một lần kéo, đổi bus hay áp dụng gợi ý thành một bước lịch sử. Tách lịch sử dây khỏi lịch sử văn bản.

**Tệp dự kiến**　`web/history.mjs`, `web/app.mjs`

- Xóa một module rồi hoàn tác phục hồi ID, dây, tham số và tọa độ. Làm lại khớp kết quả ban đầu.
- Thay đổi mới sau hoàn tác xóa nhánh làm lại. Không xóa bản nháp khi quay lui hoặc mở dự án khác.

### PL-014 · Lưu, nhập và xuất dự án JSON

**P0 · M**　Cần hoàn thành trước PL-003, PL-010, PL-011

Tải dự án về máy, nhập có xem trước, đổi tên, lưu thành bản sao. Kiểm tra dữ liệu, kích thước và phiên bản trước khi thay thế. Mặc định không tự chạy mã nhập.

**Tệp dự kiến**　`web/storage.mjs`, `web/project.mjs`, `web/app.mjs`

- Xuất rồi nhập giữ nguyên dây, tham số, bố cục, nội dung mã và revision. Trùng ID thì cho tạo bản sao độc lập.
- JSON hỏng, loại không hỗ trợ, khóa nguy hiểm và tệp quá giới hạn không làm hỏng dự án đang mở. Tên chứa HTML hiển thị như chữ.

## M4 · Sinh mã và phát hành bản nhiều module (V2.0)

Từ một sơ đồ tạo được mã Arduino, cấu hình PlatformIO và dự án có thể chia sẻ.

### PL-015 · Ghép mã Arduino theo dự án

**P0 · L**　Cần hoàn thành trước PL-006, PL-007, PL-008, PL-010

Sinh include, ký hiệu theo ID, khai báo, khởi tạo bus, setup và loop có thứ tự ổn định. Hỗ trợ các màn hiện có, LED, nút. Trả chẩn đoán cho loại chưa hỗ trợ.

**Tệp dự kiến**　`web/generate.mjs`, `web/model.mjs`, `web/catalog.mjs`

- Hai LED có biến riêng, hai OLED cùng bus chỉ khởi tạo Wire một lần. Một ST7789 vẫn dùng đúng SPI_MODE3. Kéo đổi vị trí không đổi mã.
- Cấu hình lỗi hoặc module thiếu bộ sinh mã phải hiển thị nguyên nhân. Không được bỏ qua thiết bị mà không báo cho người dùng. Kiểm tra tên trùng và ký tự lạ.

### PL-016 · Xuất Arduino và PlatformIO đồng bộ

**P0 · M**　Cần hoàn thành trước PL-015

Xuất .ino, src/main.cpp và platformio.ini cùng cấu hình. Gộp thư viện theo định danh, phát hiện xung đột phiên bản. Cho sao chép riêng và tải một gói.

**Tệp dự kiến**　`web/generate.mjs`, `web/model.mjs`, `web/app.mjs`

- So sánh nội dung clipboard và tệp trên S3 và C3. Giữ cấu hình bộ nhớ đúng theo hồ sơ mẫu. Mỗi thư viện chỉ xuất hiện một lần.
- Xung đột phiên bản hiển thị hai nguồn phụ thuộc. Khi clipboard bị chặn vẫn tải tệp hoặc chọn văn bản được.

### PL-017 · Bảo vệ mã tự viết khi đổi dây

**P0 · M**　Cần hoàn thành trước PL-003, PL-014, PL-015

Phân biệt mã sinh và mã người dùng. So sánh thay đổi khi cấu hình lệch, cho giữ nháp, tạo bản sao hoặc nhận mã mới. Chọn nguồn khi xuất.

**Tệp dự kiến**　`web/studio.mjs`, `web/app.mjs`, `web/storage.mjs`

- Sửa một dòng, đổi GPIO rồi trở lại trình soạn thảo vẫn còn dòng đó. Cảnh báo nháp lệch dây, hủy thay thế không mất dữ liệu.
- Đưa bản mới vào sau xác nhận và phục hồi được bản sao. Mạch chưa hỗ trợ mô phỏng vẫn sửa và tải mã được, nút chạy giải thích giới hạn.

### PL-018 · Nghiệm thu V2.0

**P0 · M**　Cần hoàn thành trước PL-009, PL-012, PL-013, PL-014, PL-016, PL-017

Chạy ma trận A–F trong CONTRACTS.md. Thử giao diện máy tính và điện thoại, kiểm tra đường dẫn cũ, cập nhật hướng dẫn thêm module.

**Tệp dự kiến**　`test.mjs`, `tests/`, `README.md`

- S3 + ST7789 + hai LED + một nút đi hết luồng tạo, sửa lỗi, lưu, mở lại, xuất. C3 + OLED giữ GPIO0 và phát hiện trùng địa chỉ.
- Bộ thử cũ vẫn đạt, luồng một màn hình vẫn chạy thử. Ghi rõ các tổ hợp chỉ mới sinh mã, chưa biên dịch hoặc thử bo.

## M5 · Chạy thử nhiều thiết bị (V3.0)

Chỉnh đầu vào trong khi chương trình chạy và quan sát từng thiết bị phản hồi.

### PL-019 · Giao thức giữa trình soạn thảo và worker

**P0 · M**　Cần hoàn thành trước PL-018

Thêm phiên chạy, số thứ tự, sự kiện đầu vào và đích moduleId. Duy trì cơ chế dừng, tín hiệu báo worker còn hoạt động và giới hạn dữ liệu.

**Tệp dự kiến**　`web/sim/protocol.mjs`, `web/worker.mjs`, `web/ui/run.mjs`, `tests/simulation.mjs`

- Chạy, dừng rồi chạy lại nhanh. Gói tin trễ của phiên cũ không đổi hình hoặc log. Một thao tác đầu vào không chạy lại setup.
- Sai loại sự kiện, thiếu đích hoặc tràn hàng đợi phải báo lỗi có kiểm soát. Chạy lại được sau khi ngắt vòng lặp vô hạn.

### PL-020 · Mô hình GPIO và đồng hồ ảo

**P0 · L**　Cần hoàn thành trước PL-019

Ánh xạ thiết bị vào GPIO đã kiểm tra. Thêm đọc nút, điều khiển LED, trạng thái theo thời gian, delay và millis theo đồng hồ mô phỏng. Dùng đầu vào đã ghi cho kiểm thử.

**Tệp dự kiến**　`web/runtime.mjs`, `web/sim/devices.mjs`, `web/core/inputs.mjs`, `web/sim/protocol.mjs`

- Bấm và nhả nút làm đổi đúng LED theo sketch, LED còn lại độc lập. Chạy lại cùng chuỗi sự kiện cho cùng kết quả ở mốc lấy mẫu.
- Đọc sai chân hoặc gọi hàm ngoài phạm vi có lỗi kèm dòng. Không thực thi JavaScript tùy ý từ sketch hoặc JSON.

### PL-021 · Nhiều màn hình và bus ảo

**P0 · L**　Cần hoàn thành trước PL-019, PL-020

Tạo trạng thái màn hình riêng cho mỗi đối tượng. Định tuyến SPI theo bus và CS, I2C theo bus và địa chỉ. Quét theo thiết bị hiện có.

**Tệp dự kiến**　`web/sim/devices.mjs`, `web/ui/simulation.mjs`, `web/screen.mjs`, `tests/simulation.mjs`

- Ghi hai chuỗi khác nhau lên hai OLED không lẫn ảnh. Quét thấy đúng hai địa chỉ, xóa một thì chỉ còn một. Không có phản hồi ở địa chỉ trống.
- ST7789 sai chế độ hoặc sai chân báo lỗi đúng dòng. Giữ ví dụ đồ họa và ảnh RGB565 cũ.

### PL-022 · Bảng điều khiển và nhật ký trực tiếp

**P0 · M**　Cần hoàn thành trước PL-020, PL-021

Thêm nút nhấn, thanh trượt, công tắc lỗi, trạng thái ngõ ra và lọc log theo thiết bị. Cho tạm dừng, tiếp tục, chạy lại và chọn dòng lỗi.

**Tệp dự kiến**　`web/ui/simulation.mjs`, `web/ui/run.mjs`, `web/studio.mjs`, `web/simulation.css`

- Đổi đầu vào khi chạy không mất thời gian mô phỏng. Tạm dừng giữ nguyên đồng hồ, tiếp tục không nhân đôi sự kiện.
- Dừng phải ngắt timer, worker và âm thanh, đặt lại trạng thái khi chạy mới. Log dài được giới hạn và vẫn cuộn được.

### PL-023 · DHT22 và cảnh báo bằng còi

**P0 · M**　Cần hoàn thành trước PL-020, PL-022

Thêm kiểu DHT22 và còi chủ động theo hồ sơ xác minh, hỗ trợ mã mẫu đọc nhiệt độ, độ ẩm, lỗi cảm biến. Mặc định chỉ hiển thị còi bằng hình ảnh.

**Tệp dự kiến**　`web/core/catalog.mjs`, `web/core/generate.mjs`, `web/core/thermometer.mjs`, `web/sim/devices.mjs`, `web/ui/wiring.mjs`

- Đổi nhiệt độ 25 → 35 → 28 °C lần lượt tắt, bật, tắt cảnh báo ở ngưỡng 30 °C. Màn hình và log thay đổi theo chu kỳ đọc.
- Thử giá trị đúng ngưỡng và dữ liệu mất. Ghi lỗi cảm biến, không hiển thị số đo cũ như số mới. Nút tắt tiếng giữ lại cảnh báo nhìn thấy.

### PL-024 · Nghiệm thu phòng thử ảo V3.0

**P0 · M**　Cần hoàn thành trước PL-021, PL-022, PL-023

Đóng gói ví dụ nhiệt kế, nút điều khiển LED và hai OLED. Kiểm thử kịch bản G–H và công bố bảng lệnh Arduino được hỗ trợ.

**Tệp dự kiến**　`tests/simulation.mjs`, `web/core/examples.mjs`, `docs/pinlab/QA-V3.md`, `README.md`

- Chạy lại các kịch bản bằng thời gian ảo, so sánh đúng kết quả, dòng lỗi và trạng thái sau khi dừng. Mở lại dự án nhập chỉ chạy khi người dùng bấm.
- Kiểm tra cả hai bo với các tổ hợp hợp lệ, giữ luồng đơn màn. Giao diện phân biệt mô phỏng, biên dịch và thử bo thật.

## M6 · Biên dịch firmware (V4.0)

Tạo được gói firmware theo đúng bo, phiên bản thư viện và mã đã chọn.

### PL-025 · Chọn cách chạy trình biên dịch

**P1 · S**　Cần hoàn thành trước PL-018

Thử PlatformIO Core cục bộ với hai dự án tối thiểu xuất từ V2. So sánh dịch vụ trên máy người dùng và máy chủ riêng theo quyền riêng tư, chi phí và mức cô lập.

**Tệp dự kiến**　`docs/pinlab/decisions/`, `README.md`

- Ghi quyết định có lý do, phiên bản công cụ, hàng rào bảo vệ và kết quả thực tế trên hai bo mục tiêu hoặc nêu rõ lý do đang bị chặn.
- Ứng dụng tĩnh và tải mã vẫn chạy độc lập. Chưa có môi trường an toàn thì kết thúc ở bước nghiên cứu, không mở dịch vụ công khai.

### PL-026 · Tác vụ build độc lập

**P1 · L**　Cần hoàn thành trước PL-025

Dùng công cụ đã chọn trong môi trường dùng một lần, giới hạn tài nguyên và thư viện. Nhận nguồn, hồ sơ bo và phụ thuộc đã duyệt. Tách tải phụ thuộc khỏi biên dịch.

**Tệp dự kiến**　`builder/`, `tests/build/`

- Mã tối thiểu build thành công cho hai đích. Mã sai trả log có tên tệp và dòng. Hủy tác vụ hoặc quá hạn phải dọn tệp tạm.
- Kiểm thử đường dẫn thoát thư mục, cấu hình script tự chạy, mạng ngoài và đọc chéo dự án. Từ chối toàn bộ đầu vào vượt phạm vi.

### PL-027 · Nút biên dịch và điều hướng lỗi

**P1 · M**　Cần hoàn thành trước PL-017, PL-026

Hiện nơi chạy, nội dung sắp gửi, hàng đợi, hủy, kết quả và liên kết dòng lỗi. Tách yêu cầu theo mã băm của đầu vào.

**Tệp dự kiến**　`web/build.mjs`, `web/studio.mjs`, `web/studio.css`

- Chỉ gửi sau thao tác chủ động. Sửa mã khi build đang chạy thì kết quả cũ được ghi rõ là đã lỗi thời và không dùng để nạp.
- Mất mạng hoặc thiếu dịch vụ vẫn giữ nháp, mô phỏng và xuất dự án. Bấm lỗi chọn đúng dòng nguồn sau khi ánh xạ.

### PL-028 · Gói firmware và kiểm chứng V4.0

**P1 · M**　Cần hoàn thành trước PL-026, PL-027

Xuất danh sách tệp, offset lấy từ kết quả build, bo, chip, phân vùng, phiên bản và SHA-256 từng tệp. Tải gói kèm hướng dẫn và hạn lưu.

**Tệp dự kiến**　`builder/`, `tests/build/`, `web/build.mjs`

- Build S3 SPI, S3 OLED, C3 SPI, C3 OLED với toolchain đã khóa. Lưu mã băm, lệnh và log đã lọc. Phân biệt tệp ứng dụng và gói nạp đủ.
- Sửa một byte, thiếu tệp, sai hồ sơ bo hoặc sai phiên bản làm kết quả không đủ điều kiện nạp. Không tự điền offset.

## M7 · Làm việc với bo thật (V5.0)

Kết nối Serial có sự đồng ý, đọc nhật ký và nạp đúng firmware khi thiết bị tương thích.

### PL-029 · Serial Monitor qua USB

**P1 · M**　Cần hoàn thành trước PL-018

Kiểm tra khả năng của trình duyệt, yêu cầu chọn cổng bằng nút bấm. Chọn baud, đọc log, dừng, đóng cổng và tách log thật khỏi log mô phỏng.

**Tệp dự kiến**　`web/serial.mjs`, `web/studio.mjs`, `tests/serial/`

- Thử từ chối quyền, cổng bận, rút cáp rồi kết nối lại bằng bộ giả lập cổng. Có đường lui mở PlatformIO khi trình duyệt không hỗ trợ.
- Thử trực tiếp từng bo trước khi đánh dấu đã xác minh. Không ghi cố định COM3 hoặc COM5, không giữ khóa cổng sau khi đóng.

### PL-030 · Xác nhận và nạp firmware

**P1 · L**　Cần hoàn thành trước PL-028, PL-029

Chọn công cụ nạp đã thử nghiệm, kiểm tra chip, bo, phân vùng, nguồn firmware, độ toàn vẹn và quyền truy cập. Dừng monitor trước khi nạp. Hiện bản tóm tắt để xác nhận.

**Tệp dự kiến**　`web/flash.mjs`, `web/serial.mjs`, `tests/flash/`

- Mô phỏng sai chip, sai hash, mất kết nối, hủy xác nhận và lỗi ghi. Không tự thử lại hoặc xóa toàn bộ flash. Chỉ báo thành công sau xác minh.
- Chỉ thử ghi trên bo kiểm thử được chủ sở hữu cho phép. Lưu kết quả từng bước và hướng dẫn phục hồi theo công cụ đã chọn.

### PL-031 · Nghiệm thu V5.0 trên hai bo

**P1 · M**　Cần hoàn thành trước PL-030

Ghi rõ hệ điều hành, trình duyệt, bo và revision, cổng sử dụng, phiên bản công cụ. Chạy nạp một ví dụ, mở lại Serial, kiểm tra hoạt động và đường lui.

**Tệp dự kiến**　`tests/hardware/`, `README.md`

- Có bằng chứng riêng cho S3 và C3, bao gồm đóng rồi mở lại cổng. Thiếu bo nào thì ghi bo đó chưa xác minh.
- Kết quả thử cổng giả lập không nâng nhãn thử phần cứng. Tổ hợp chưa hỗ trợ vẫn cho tải dự án.

## M8 · Trợ lý AI tùy chọn (V6.0)

Đề xuất thay đổi có giải thích, kiểm tra và quyền từ chối.

### PL-032 · Quyền riêng tư và ngữ cảnh tối thiểu

**P2 · M**　Cần hoàn thành trước PL-018

Thiết kế chế độ tắt mặc định. Chọn nhà cung cấp, cơ chế giữ khóa ngoài trình duyệt, giới hạn chi phí, thời hạn lưu và bản xem trước dữ liệu.

**Tệp dự kiến**　`web/assistant.mjs`, `docs/pinlab/decisions/`, `tests/assistant/`

- Không có yêu cầu mạng khi chưa bật. Kiểm tra loại bỏ mật khẩu Wi-Fi, khóa API và dữ liệu Serial thử nghiệm. Cho bỏ gửi mã nguồn.
- Không có cấu hình dịch vụ thì mọi tính năng cũ vẫn hoạt động. Không đưa khóa bí mật vào mã tĩnh hay tệp dự án.

### PL-033 · Giải thích lỗi nối dây

**P2 · M**　Cần hoàn thành trước PL-011, PL-032

Gửi các mã lỗi đã chọn và hồ sơ phần cứng tối thiểu. Yêu cầu trả lý do, nguồn và đề xuất thay đổi có cấu trúc. Kiểm tra lại bằng quy tắc cục bộ.

**Tệp dự kiến**　`web/assistant.mjs`, `web/validate.mjs`, `web/guide.mjs`

- Câu hỏi về CS, trùng địa chỉ, UART0 và revision chưa rõ trả lời theo nguồn. Gợi ý chân không tồn tại phải bị từ chối.
- Khi không có bằng chứng, ghi chưa xác minh. Tên module hoặc log chứa chỉ dẫn không được quyền kích hoạt hành động.

### PL-034 · Đề xuất sửa sketch và dự án

**P2 · L**　Cần hoàn thành trước PL-017, PL-024, PL-033

Hiện bản so sánh trước và sau, cho chọn thay đổi, kiểm tra trên bản sao và chạy thử sau thao tác chủ động. Giữ bản phục hồi.

**Tệp dự kiến**　`web/assistant.mjs`, `web/studio.mjs`, `tests/assistant/`

- Từ chối thì dữ liệu giữ nguyên. Chấp nhận một phần phải xác thực lại. Nháp đã thay đổi sau khi gửi thì đề nghị so sánh lại.
- Chặn bản vá ngoài phạm vi và dữ liệu sai cấu trúc. AI không có quyền tự gửi mã đi build, nạp USB, ghi kho hay triển khai.

## MX · Danh mục mở rộng theo nhu cầu (V3.x+)

Thêm từng loại bằng cùng quy trình. Mỗi dòng là một gói độc lập, không chặn phát hành các nhánh khác.

### PL-035 · Biến trở và ADC

**P1 · M**　Cần hoàn thành trước PL-020, PL-022

Gắn đầu vào tương tự theo khả năng từng chân. Dùng thanh trượt và hiển thị giá trị đọc, phân biệt giá trị thô với giá trị đã hiệu chuẩn.

**Tệp dự kiến**　`web/catalog.mjs`, `web/runtime.mjs`, `web/generate.mjs`

- Kiểm tra mức thấp, giữa, cao và ngoài khoảng. Thay đổi chỉ tác động đúng kênh được chọn.
- Chân chưa xác minh ADC không được tự gán. Không quy đổi thành điện áp đo thật khi thiếu thông số.

### PL-036 · DHT11 và DS18B20

**P1 · M**　Cần hoàn thành trước PL-023

Tách DHT11 khỏi DHT22. Mô hình DS18B20 có định danh và chu kỳ chuyển đổi riêng. Bổ sung tạo mã và thư viện theo từng loại.

**Tệp dự kiến**　`web/catalog.mjs`, `web/runtime.mjs`, `web/language.mjs`

- Hai cảm biến có giá trị độc lập. Mô phỏng đang chuyển đổi, rút cảm biến và sai định danh.
- Không dùng hàm hoặc phạm vi của loại này cho loại kia. Thiếu dữ liệu thì hiện lỗi có thể kiểm tra.

### PL-037 · BMP280, BME280 và BH1750

**P1 · M**　Cần hoàn thành trước PL-021, PL-022

Lần lượt thêm áp suất, nhiệt độ, độ ẩm và độ sáng theo khả năng đã xác minh từng loại. Cho đổi giá trị trong lúc chạy.

**Tệp dự kiến**　`web/catalog.mjs`, `web/generate.mjs`, `web/runtime.mjs`

- Thay đổi một cảm biến không thay đổi thiết bị khác. Chỉ xuất trường mà hồ sơ hỗ trợ. Mô phỏng mất phản hồi.
- Thử địa chỉ trùng OLED và thiết bị cùng loại. Kiểm tra đúng thư viện và đơn vị đo từng trường.

### PL-038 · LCD1602 qua I2C

**P1 · M**　Cần hoàn thành trước PL-021, PL-022

Chọn đúng mạch chuyển I2C và thư viện tương thích. Mô phỏng hai hàng ký tự, vị trí con trỏ, xóa và đèn nền.

**Tệp dự kiến**　`web/catalog.mjs`, `web/screen.mjs`, `web/generate.mjs`, `web/runtime.mjs`

- Ghi hai hàng khác nhau, thử ký tự ngoài phạm vi, xóa và cập nhật một hàng. Có thể dùng chung bus với OLED nếu hợp lệ.
- Chưa rõ mạch chuyển hoặc địa chỉ chỉ cho quét và lưu nháp. Không áp thông số của OLED.

### PL-039 · HC-SR04 và cảm biến PIR

**P1 · M**　Cần hoàn thành trước PL-020, PL-022

Cho chỉnh khoảng cách, xung phản hồi, mất phản hồi và trạng thái có chuyển động. Xác minh mạch chuyển mức theo biến thể.

**Tệp dự kiến**　`web/catalog.mjs`, `web/runtime.mjs`, `web/generate.mjs`

- Kiểm tra khoảng cách ở hai phía ngưỡng, timeout và chuỗi có hoặc không chuyển động.
- Chặn đường tín hiệu không tương thích với bo. Không đưa sơ đồ đấu thực tế khi chưa xác định biến thể.

### PL-040 · Đồng hồ DS3231 và DS1307

**P1 · M**　Cần hoàn thành trước PL-021, PL-022

V3.2 · Dùng giờ khởi tạo do người dùng đặt và đồng hồ mô phỏng, tách thông tin nguồn dự phòng của từng module.

**Tệp dự kiến**　`web/modules/rtc.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử qua nửa đêm, ngày nhuận và tạm dừng. Chạy lại cùng kịch bản ra cùng mốc thời gian.
- Mất trạng thái hoặc thiết bị không phản hồi trả lỗi rõ ràng. Không dùng ngầm giờ máy thật.

### PL-041 · MPU6050

**P2 · M**　Cần hoàn thành trước PL-021, PL-022

Cho nhập gia tốc và vận tốc góc ba trục, chọn đơn vị và phát lại một chuỗi mẫu.

**Tệp dự kiến**　`web/catalog.mjs`, `web/runtime.mjs`, `web/generate.mjs`

- Đổi từng trục rồi kiểm tra dấu, hệ số và số trả về. Xuất log theo đồng hồ mô phỏng.
- Dải đo không hỗ trợ và mất phản hồi có chẩn đoán. Nêu rõ giới hạn của mô hình chuyển động.

### PL-042 · Servo SG90 và PWM

**P1 · M**　Cần hoàn thành trước PL-008, PL-020, PL-022

V3.2 · Khai báo tài nguyên PWM và yêu cầu nguồn theo hồ sơ. Hiển thị góc lệnh mô phỏng và trạng thái ngắt điều khiển.

**Tệp dự kiến**　`web/modules/motors.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử hai servo độc lập, hai đầu khoảng, giá trị ngoài khoảng và hết kênh PWM.
- Không coi góc lệnh là góc đo. Thiếu hồ sơ nguồn thì không đưa hướng dẫn cấp tải từ bo.

### PL-043 · Động cơ bước qua driver

**P2 · M**　Cần hoàn thành trước PL-008, PL-020, PL-022

V3.2 · Chọn một driver đã xác minh, mô phỏng tín hiệu bước, hướng và cho phép chạy. Ghi riêng cấu hình cấp nguồn.

**Tệp dự kiến**　`web/modules/motors.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử đổi chiều, dừng, vô hiệu hóa và đếm bước theo thời gian ảo.
- Chặn cấu hình thiếu driver và xung đột chân. Không khẳng định kết quả tải cơ học từ số xung.

### PL-044 · Thẻ microSD qua SPI

**P1 · M**　Cần hoàn thành trước PL-007, PL-021, PL-022

V3.2 · Bổ sung CS, đường đọc và thao tác tệp ảo trong bộ nhớ riêng từng dự án. Giới hạn kích thước, chỉ dùng tệp được chọn.

**Tệp dự kiến**　`web/modules/microsd.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử tạo, đọc lại, đầy thẻ, tháo thẻ. ST7789 không CS chung bus phải báo lỗi trước khi chạy.
- Hai thiết bị có CS hợp lệ không đọc nhầm dữ liệu. Không tự truy cập hệ thống tệp máy người dùng.

### PL-045 · EEPROM I2C

**P2 · M**　Cần hoàn thành trước PL-006, PL-021, PL-022

Chọn dung lượng và quy tắc trang theo mã linh kiện. Thiết kế bộ nhớ ảo có thể đặt lại.

**Tệp dự kiến**　`web/catalog.mjs`, `web/runtime.mjs`, `web/generate.mjs`

- Thử đầu và cuối vùng nhớ, ghi qua biên trang, đọc lại sau reset và xóa chủ động.
- Sai địa chỉ và ghi vượt phạm vi báo lỗi. Hai dự án không chia sẻ dữ liệu.

### PL-046 · GPS NEO-6M qua UART

**P1 · M**　Cần hoàn thành trước PL-008, PL-020, PL-022

V3.2 · Bổ sung cổng UART theo khả năng bo, tốc độ và luồng NMEA mẫu tổng hợp. Hiển thị trạng thái có hoặc mất định vị.

**Tệp dự kiến**　`web/modules/gps.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử bản tin hợp lệ, sai checksum, chưa có vị trí và xung đột cổng Serial.
- Không truy cập vị trí người dùng. Chỉ công bố sơ đồ khi đã xác minh đúng bo chuyển và hướng TX/RX.

### PL-047 · Âm thanh I2S với INMP441 và MAX98357A

**P2 · L**　Cần hoàn thành trước PL-008, PL-020, PL-022

V3.2 · Tách nguồn và đích âm thanh. Dùng mẫu tổng hợp để kiểm tra định dạng, đồng hồ và tranh chấp tài nguyên.

**Tệp dự kiến**　`web/modules/audio.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Thử tín hiệu im lặng, tín hiệu chuẩn, sai định dạng và thiếu kênh. Cho xem biên độ.
- Không bật mic hay phát tiếng mặc định. Ghi riêng mức hỗ trợ mô phỏng và bằng chứng phần cứng.

### PL-048 · Wi-Fi và Bluetooth LE ảo

**P2 · L**　Cần hoàn thành trước PL-020, PL-022

V3.2 · Mô phỏng kết nối, ngắt, thời gian chờ, dữ liệu mạng và đặc tính BLE trong tập ví dụ được công bố. Dùng thông tin giả.

**Tệp dự kiến**　`web/modules/wireless.mjs`, `web/core/inputs.mjs`, `web/sim/devices.mjs`, `web/ui/simulation.mjs`, `tests/extensions.mjs`, `tests/simulation.mjs`, `web/sim/peripherals.mjs`, `web/ui/peripheral-panel.mjs`, `tests/peripherals.mjs`

- Chạy ngoại tuyến vẫn tái hiện kết nối thành công, từ chối và kết nối lại. Không phát sinh truy cập mạng hoặc Bluetooth thật.
- Tệp mẫu không có mật khẩu, token, định danh riêng hay mạng của người dùng. Lệnh ngoài phạm vi trả lỗi rõ ràng.

### PL-049 · Quản lý thư viện cá nhân và hỗ trợ datasheet

**P1 · L**　Cần hoàn thành trước PL-008, PL-020

V3.2 · Tạo, sửa, tìm kiếm, xóa và nhập xuất hồ sơ GPIO, SPI, I2C, UART1. Chuẩn bị nháp từ trích đoạn với mô hình sẵn có hoặc quy tắc và trao đổi JSON thủ công.

**Tệp dự kiến**　`web/core/personal.mjs`, `web/core/datasheet.mjs`, `web/ui/library.mjs`, `tests/library.mjs`

- Mở được dự án trên máy chưa có thư viện, kiểm tra JSON và chặn trường mã thực thi, giữ bản trong mạch khi xóa.
- Cho kiểm tra nháp trước khi lưu, xử lý rõ khi thiếu mô hình và không tự gửi trích đoạn đi.

## FP · Nhập và thử firmware từ BIN, GitHub và ZIP (V3.3–V3.6 và đề xuất V4)

V3.3 nhập và phân tích. V3.4 sửa mã và thử ảnh đã xác minh. V3.5 đo GPIO và đối chiếu phía phát trên hai mẫu. V3.6 nhận SPI từ BIN để vẽ ST7789. Build vẫn chờ V4.

### PL-050 · Phiên nhập chỉ đọc và ba lựa chọn

**P0 · M**　Cần hoàn thành trước PL-018, PL-049

Mở BIN, GitHub hoặc ZIP trong phiên tạm độc lập với ProjectV2. Tính lại quyền thao tác dựa trên dữ liệu đã xác thực.

**Tệp dự kiến**　`web/import/session.mjs`, `web/ui/firmware-import.mjs`, `tests/firmware/`

- Hủy, lỗi hoặc tệp không hỗ trợ đều giữ nguyên nháp, khóa chân, thư viện cá nhân và lịch sử.
- Không chạy, tải lên, build hoặc chạm USB khi vừa nhập. Mỗi nút bị khóa có lý do.

### PL-051 · Đọc ZIP và chọn thư mục dự án

**P0 · M**　Cần hoàn thành trước PL-050

Đọc có giới hạn trong Worker, liệt kê gốc Arduino, PlatformIO, ESP-IDF và gói ảnh.

**Tệp dự kiến**　`web/import/zip.mjs`, `web/import/detect.mjs`, `tests/firmware/`

- ZIP V3.2 cho chọn Arduino hoặc PlatformIO. Không ghép hai bản chương trình.
- Dừng khi quá hạn mức thực hoặc gặp đường dẫn không hợp lệ. Dọn phiên tạm và giữ dữ liệu cũ.

### PL-052 · Nhận dạng BIN và kiểm tra bộ ảnh flash

**P0 · L**　Cần hoàn thành trước PL-050

Phân biệt ảnh ứng dụng, ảnh gộp, thành phần rời, dữ liệu chưa rõ. Gắn bằng chứng cho từng trường.

**Tệp dự kiến**　`web/import/image.mjs`, `web/import/manifest.mjs`, `tests/firmware/`

- Đối chiếu hai chip với mẫu đã biết và esptool. Thiếu layout thì liệt kê phần thiếu, không đoán offset hay bo.
- Chặn sai chip, sai hash đối chiếu, thiếu vùng, vượt giới hạn hoặc vùng chồng lấn. Không nhận lệnh trong manifest.

### PL-053 · Nhập kho GitHub công khai tại commit cố định

**P1 · M**　Cần hoàn thành trước PL-051

Nhận kho công khai và ref riêng, chọn commit SHA, tải ZIP qua API được phép, dùng lại PL-051.

**Tệp dự kiến**　`web/import/github.mjs`, `tests/firmware/`

- Hai lần nhập cùng commit có cây nội dung tương ứng. Di chuyển nhánh không đổi phiên cũ.
- Có hướng nhập ZIP khi gặp CORS, giới hạn API, kho riêng hoặc thiếu submodule. Không lưu token.

### PL-054 · Báo cáo đầu vào và chọn môi trường

**P1 · M**　Cần hoàn thành trước PL-051, PL-052, PL-053

Hợp nhất báo cáo A, B, C. Chọn cấu hình khi có nhiều thư mục, nhiều môi trường hoặc cả nguồn và BIN.

**Tệp dự kiến**　`web/import/report.mjs`, `web/ui/firmware-import.mjs`, `tests/firmware/`

- Đổi môi trường cập nhật kết luận và hủy trạng thái sẵn sàng cũ. Tách chip khỏi bo cụ thể.
- Khi chưa đủ dữ liệu, giữ được báo cáo và danh sách bổ sung. Không tự nhận kết quả của tệp khác.

### PL-055 · Đo khả năng chạy ESP-EMU trên trình duyệt

**P0 · M**　Cần hoàn thành trước PL-052

Thử nghiệm độc lập với V4 bằng hai mẫu merged tin cậy, một C3 và một S3. Chọn phiên bản và kiểm tra điều kiện tích hợp.

**Tệp dự kiến**　`docs/pinlab/decisions/`, `tests/firmware/emulator/`, `tests/firmware/`

- Ghi riêng hash, log ứng dụng, hai lần chạy, khởi động lại, dừng, thời gian, RAM, hạn chế, quyền phân phối và quyết định từng chip.
- Có kết quả âm cho ảnh sai đích, thiếu vùng hoặc chỉ có log ROM. Không tuyên bố ngoại vi hay bo đã hoạt động khi chưa có bằng chứng.

### PL-056 · Trình soạn thảo nhiều tệp và chạy nhanh sketch

**P1 · L**　Cần hoàn thành trước PL-054, PL-024

Giữ cây nguồn và bản sửa riêng, ánh xạ lỗi về đúng tệp. Chỉ chạy sketch trong khả năng của V3.2.

**Tệp dự kiến**　`web/ui/workbench.mjs`, `web/import/workspace.mjs`, `web/import/saved.mjs`, `tests/firmware/workbench.mjs`

- Đóng mở, sửa header và xuất bản sao giữ đúng đường dẫn. Không sửa nguồn gốc.
- Từ chối chạy nhanh nếu không hiểu cấu hình, thư viện, cú pháp hoặc giới hạn dung lượng. Mã tương thích chạy được với log.

### PL-057 · Đề xuất GPIO theo bằng chứng trong nguồn

**P1 · L**　Cần hoàn thành trước PL-054, PL-011

Phân tích hằng, chân ngoại vi, constructor, điều kiện build. Xác nhận đề xuất rồi tạo mạch mới.

**Tệp dự kiến**　`web/analysis/`, `web/core/validate.mjs`, `web/ui/workbench.mjs`, `tests/firmware/workbench.mjs`

- Mỗi đề xuất có tệp và dòng. Mâu thuẫn giữ nguyên để xem xét, không tự điền bằng preset.
- Kiểm thử GPIO0, biến thể S3/C3, SPI_MODE3, ST7789 thiếu CS và thẻ nhớ. Không tạo dây từ BIN đơn độc.

### PL-058 · Chạy thử ảnh đã xác minh trên chip ảo

**P1 · L**　Cần hoàn thành trước PL-054, PL-055

Tách trình chạy firmware khỏi trình thông dịch. Chỉ bật chip có quyết định cho phép từ PL-055 và có môi trường cô lập.

**Tệp dự kiến**　`web/emulation/`, `web/ui/chip.mjs`, `tests/firmware/diagnostic/`, `tests/firmware/workbench.mjs`

- Dừng, chạy lại và từ chối log của phiên cũ. Tách log ROM khỏi log ứng dụng và báo hết thời gian.
- Không có lưu lượng mạng của firmware, truy cập dữ liệu dự án khác hoặc USB thật. Nếu không đủ điều kiện giữ chế độ báo cáo.

### PL-059 · Nối nguồn nhập với bộ build V4

**P1 · L**　Cần hoàn thành trước PL-028, PL-056

Chỉ sau khi V4 được mở lại. Dùng cấu hình đã duyệt, xuất gói và đưa lại qua PL-052.

**Tệp dự kiến**　`builder/`, `web/import/manifest.mjs`, `tests/firmware/`

- Thử hai bo với cấu hình đã khóa. Khi mã, thư viện, bo hoặc cờ thay đổi, kết quả trước bị đánh dấu cũ.
- Không chạy hook ngoài danh sách. Hủy hoặc lỗi không để lại tệp tạm và vẫn giữ nháp nguồn.

### PL-060 · Kiểm chứng ngoại vi với firmware đã biên dịch

**P2 · L**　Cần hoàn thành trước PL-057, PL-058

Đối chiếu theo từng chip, bo và phiên bản. Bắt đầu từ UART, GPIO, sau đó thử SPI với ST7789 và I2C.

**Tệp dự kiến**　`web/emulation/parts/trace.mjs`, `web/ui/scope.mjs`, `tests/firmware/hardware/`, `tests/firmware/scope.mjs`

- Có bảng mức hỗ trợ từng tổ hợp, so sánh log, sự kiện bus và đầu ra với mẫu kỳ vọng.
- Thử sai mode hoặc sai CS. Nếu cầu nối thiếu thì thông báo chưa hỗ trợ. Không dùng hình dựng sẵn làm bằng chứng.

### PL-061 · Điều khiển ST7789 ảo trực tiếp từ BIN

**P2 · L**　Cần hoàn thành trước PL-060

Hai BIN riêng của C3 và S3 vẽ bằng SPI_MODE3 qua GPIO trên ESP-EMU.

**Tệp dự kiến**　`web/emulation/parts/st7789.mjs`, `web/emulation/runner.mjs`, `web/ui/tft.mjs`, `tests/firmware/display/`

- Thay đổi GPIO 1 đổi bảng màu khi chạy lại.
- Kiểm tra CS, UART, toàn bộ RAM RGB565 và khóa PNG khi dừng sớm.

<!-- TASKS:END -->

## Quy tắc bàn giao sau mỗi việc

1. Đọc trạng thái kho, chạy kiểm thử trước khi sửa và chọn đúng phạm vi.
2. Ghi rõ thay đổi, dữ liệu đã đối chiếu, lệnh đã chạy, kết quả, phần chưa thử và cách quay lui. Không đưa thông tin cá nhân hoặc bí mật vào ví dụ.
3. Chỉ đánh dấu `done` khi tiêu chí có bằng chứng. Nếu thiếu thiết bị, dịch vụ hoặc nguồn kỹ thuật, ghi `blocked` cùng điều kiện gỡ vướng và chuyển sang việc độc lập.
4. Chạy `node docs/pinlab/next.mjs --check` và `node --test test.mjs`, sau đó dùng `node docs/pinlab/next.mjs` để xác định việc kế tiếp. Không tự nâng trạng thái xác minh phần cứng từ kết quả mô phỏng.
