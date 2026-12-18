# Bắt đầu tại đây · Bàn giao PinLab cho AI và lập trình viên

**Hiện trạng**　[V3.6](QA-V3.6.md) thêm màn hình ST7789 cho hai BIN riêng. [V3.5.1](NODEJS.md) chuyển sang Node.js và API v1. [V3.5](QA-V3.5.md) thêm bàn đo GPIO và đối chiếu SPI, I2C cho hai BIN mẫu. [V3.4](QA-V3.4.md) có Xưởng mã, kiểm tra GPIO theo tệp và dòng, chạy nhanh sketch và thử bốn ảnh trên chip ảo. Đọc [V3.3](QA-V3.3.md) về nhập firmware và [V3.2](QA-V3.2.md) về thư viện cá nhân. Mục 2 và 4 ghi mốc lịch sử V1.

| Cần biết | Mở tệp |
|---|---|
| Hướng phát triển với BIN, GitHub và ZIP | [FIRMWARE-PLAYGROUND.md](FIRMWARE-PLAYGROUND.md) |
| Phạm vi sản phẩm và các mốc V2–V6 | [PinLab-ROADMAP.md](PinLab-ROADMAP.md) |
| Việc nào đang làm, phụ thuộc và bằng chứng nghiệm thu | [tasks.json](tasks.json) |
| Cấu trúc dự án, giao tiếp worker, cách thêm module và ma trận A–K | [CONTRACTS.md](CONTRACTS.md) |
| Dữ liệu minh họa dùng để viết test | [fixtures/](fixtures/) |
| Công cụ chọn việc, kiểm tra và đồng bộ tài liệu | [next.mjs](next.mjs) |
| Cách khởi động ứng dụng | [README.md của kho](https://github.com/ngocgia/PinLab/blob/main/README.md) |

## 1. Bắt đầu trong một phiên mới

Nếu nhận bộ ZIP, giải nén tại thư mục gốc của bản sao [ngocgia/PinLab](https://github.com/ngocgia/PinLab) để có `docs/pinlab/`. Nếu đã có bộ tài liệu trên nhánh hiện tại, ưu tiên bản trong kho để tránh ghi đè tiến độ mới hơn. Bộ ZIP chỉ chứa tài liệu và công cụ bàn giao.

Đọc hướng dẫn của kho, kiểm tra thay đổi đang có và chạy từ thư mục gốc bằng Node.js 22 trở lên.

```sh
git status --short --branch
git log -1 --oneline
node --version
node docs/pinlab/next.mjs --check
node docs/pinlab/next.mjs
npm ci
npm run check
```

Mở chi tiết một việc bằng `node docs/pinlab/next.mjs PL-001`. Nếu có việc `doing` thì xem bản ghi bàn giao trước khi tiếp tục. Nếu chỉ có `todo` thì ưu tiên việc sẵn sàng đầu tiên. Kiểm tra mã thật vì phiên bản trong kho có thể đã tiến xa hơn tài liệu.

Dùng `npm start` rồi mở [trang nối dây](http://127.0.0.1:3000/) hoặc [trình soạn thảo](http://127.0.0.1:3000/#code). Mã web đã chuyển từ `dist/` sang `web/`. Tệp trong `dist/` hiện do công cụ build Worker sinh ra. Xem [kiến trúc Node.js](NODEJS.md) trước khi sửa API hoặc quy trình đóng gói.

## 2. Phiên bàn giao ban đầu · 15/12/2026

- **Mốc đối chiếu**　[`a5d7577`](https://github.com/ngocgia/PinLab/commit/a5d75777698bee8fe139a62ea7421e0fb0dd805c). Bộ kế hoạch được bổ sung sau mốc này. Các số V2–V6 là tên lộ trình đề xuất.
- **Đã kiểm tra**　Node.js 24.24.0 chạy `node --test test.mjs` đạt 12/12. Đã có kiểm thử preset, gợi ý GPIO, đồ họa RGB565, ví dụ Arduino, vòng lặp, lỗi dòng, I2C và giới hạn thực thi.
- **Giới hạn hiện tại**　Một cấu hình `cfg`, một màn hình, một địa chỉ ảo. Trình mô phỏng chỉ hiểu một phần Arduino C++. Bản đối chiếu chưa có trình biên dịch firmware, dịch vụ build hay nạp USB.
- **Việc kế tiếp lúc lập kế hoạch**　PL-001. Chưa có thay đổi nào của V2–V6 trong bản bàn giao này. Trạng thái hiện hành luôn xem trong `tasks.json`.
- **Phạm vi công khai**　Kho GitHub dùng để lưu mã và tài liệu. Việc đưa tài liệu lên kho độc lập với triển khai trang web. Không đưa khóa, nháp thật, nhật ký cổng thật hay thông tin truy cập riêng vào kho.

## 3. Giao việc tiếp theo

**Nhánh firmware** · PL-050–058 và PL-060 đã có bằng chứng. Đọc [phạm vi](FIRMWARE-PLAYGROUND.md), [nghiệm thu](QA-V3.4.md) và [quyết định ESP-EMU](decisions/ESP-EMU.md). Giữ V4 tạm dừng. PL-059 cần PL-028 trước khi build nguồn nhập. PL-060 có dữ liệu kiểm thử cho hai chip và FP-18. Đọc QA-V3.6.md trước khi thêm mô hình nhận hoặc ảnh mới.


> Đọc QA-V3.2.md, ADD-MODULE.md và CONTRACTS.md. Chạy node --test test.mjs và node docs/pinlab/next.mjs --check. PL-040, PL-042 đến 044 và PL-046 đến 049 đã có kiểm thử. V4 vẫn tạm dừng. Nếu tiếp tục nhánh MX, ưu tiên yêu cầu mới của người dùng. PL-041 và PL-045 vẫn là đề xuất. Chưa xác minh kết quả Prompt API với mô hình thật hoặc kiểm thử trên bo vật lý.

**Điểm nối sau refactor**　`web/app.mjs` giữ dự án. Các quy tắc nằm trong `web/core/`. Bộ sinh mã `generate.mjs` và `archive.mjs` cung cấp đầu vào cho thử nghiệm biên dịch. `web/studio.mjs` gọi `ui/run.mjs` để điều khiển worker qua `sim/protocol.mjs`. Tách phần cứng mô phỏng trong `sim/devices.mjs` khỏi giao diện `ui/simulation.mjs`. Giữ API cũ của `web/model.mjs` và `simulate` khi sửa.

## 4. Bản đồ mã nguồn ở mốc đối chiếu

| Tệp | Điểm vào | Việc cần lưu ý |
|---|---|---|
| `web/index.html`, `web/style.css`, `web/icons.mjs` | Khung giao diện và biểu tượng | Giữ tiếng Việt, điều hướng bàn phím và khả năng đọc trên màn nhỏ |
| `web/app.mjs` | `loadPreset`, `paintPins`, `physical`, `render`, `drawCircuit`, `codeModal`, `openEditor` | Đang giữ `cfg` và `revision` riêng. Chuyển từng bước qua bộ chuyển đổi |
| `web/model.mjs` | `boards`, `preset`, `gpio`, `pinInfo`, `check`, `suggest`, `sketch`, `ini` | Hiện kiểm tra trùng số GPIO theo bảng đơn. Không bỏ toàn bộ kiểm tra trùng khi thêm bus |
| `web/diagram.mjs`, `web/guide.mjs` | `circuit` và `guide` | Đổi cách vẽ khi có nhiều thiết bị. Giữ nhãn in trên module và nguồn theo bo |
| `web/studio.mjs`, `web/studio.css` | `enterStudio`, `leaveStudio`, `examples` | Bản nháp khóa theo cfg và revision. Đường `#code` và thao tác chạy, dừng phải tiếp tục hoạt động |
| `web/language.mjs` | `parse` và tập kiểu, hàm đã hỗ trợ | Mỗi API mới cần kiểm tra bộ phân tích, hàm khởi tạo và thực thi |
| `web/runtime.mjs` | `hardware`, `simulate` | Trạng thái một màn và một địa chỉ. Tách theo từng thiết bị trước khi thêm cảm biến |
| `web/worker.mjs` | `self.onmessage`, hàng đợi và thời gian | Mỗi thông điệp hiện tạo lượt mới. Phải tách lệnh khởi động với sự kiện đầu vào |
| `web/screen.mjs`, `web/pattern.mjs` | `makeDisplay`, `landscape`, `patternCode` | Giữ đầu ra Canvas và ảnh RGB565. Một vùng vẽ cho mỗi màn |
| `test.mjs` | `node:test` | Thêm ca hồi quy, kiểm tra dữ liệu và chạy lại ví dụ hiện có |

Các tệp `project.mjs`, `catalog.mjs`, `storage.mjs`, `validate.mjs`, `generate.mjs`, `protocol.mjs` cùng các đường dẫn mới trong lộ trình là **đề xuất**. Chỉ tạo phần cần cho việc hiện tại. Chưa có yêu cầu chuyển framework, thay trình soạn thảo hay đưa backend vào V2.

## 5. Cập nhật tiến độ để AI khác tiếp tục

`tasks.json` là nguồn dữ liệu chính. `next.mjs` đọc cục bộ, không cài gói, không gọi mạng và không tự đổi trạng thái. Mặc định công cụ ưu tiên việc đang làm rồi đến việc sẵn sàng có ưu tiên cao nhất và mã nhỏ nhất.

| Trạng thái | Ý nghĩa |
|---|---|
| `proposed` | Đề xuất mở rộng. Khi chọn nhánh này, chuyển việc liên quan sang `todo` và kiểm tra cả các việc phụ thuộc |
| `todo` | Nằm trong kế hoạch. Chỉ sẵn sàng nếu mọi `dependsOn` đã `done` |
| `doing` | Đang thực hiện, các phụ thuộc đã xong. Ghi phần dở trong nhật ký |
| `blocked` | Có trở ngại cụ thể. Điền `blocker` cùng điều kiện để tiếp tục |
| `done` | Đạt đủ tiêu chí. Điền `evidence` bằng danh sách chuỗi ghi lệnh, kết quả, đường dẫn test, bằng chứng hoặc commit liên quan |

- Sửa phạm vi, phụ thuộc, tiêu đề hay tiêu chí trong `tasks.json` rồi chạy `node docs/pinlab/next.mjs --render`. Lệnh chỉ thay khối công việc được đánh dấu trong `PinLab-ROADMAP.md`. Nếu đổi thứ tự mốc hoặc phạm vi phiên bản, cũng sửa bảng tóm tắt thủ công.
- Thay đổi trạng thái không yêu cầu tạo lại Markdown. Dùng `node docs/pinlab/next.mjs --check` để phát hiện ID trùng, thiếu phụ thuộc, chu trình, việc xong thiếu bằng chứng và nội dung lộ trình lệch với dữ liệu.
- Công cụ kiểm tra tính nhất quán của tài liệu. Người thực hiện vẫn phải chạy kiểm thử ứng dụng, xét tiêu chí và xác nhận nội dung bằng chứng. Nếu nhận thấy một phần đã được làm ngoài kế hoạch, xác minh rồi cập nhật lại hồ sơ, tránh viết lại chức năng.
- Với việc lớn, chia thành các thay đổi nhỏ, chạy test sau mỗi bước và duy trì đường quay về hành vi cũ. Không ghi đè tệp đang có thay đổi của người khác.

## 6. Mẫu kết thúc mỗi phiên

Thêm một bản ghi bên dưới, dùng ngày thực hiện và kết quả thật. Nêu rõ mục bị chặn, không tự đánh dấu xong.

```md
### YYYY-MM-DD · PL-xxx · trạng thái
- Mốc mã nguồn và mục tiêu của phiên
- Tệp đã sửa và quyết định đã chọn
- Tiêu chí đã đạt cùng lệnh, số bài đạt hoặc lỗi, đường dẫn bằng chứng
- Kiểm tra trình duyệt, biên dịch, phần cứng đã thực hiện và phần còn thiếu
- Tương thích dữ liệu, cách khôi phục và rủi ro còn lại
- Trở ngại, điều kiện gỡ vướng, việc tiếp theo và điểm bắt đầu trong mã
```

## Nhật ký triển khai

### 2026-12-16 · PL-001 đến PL-018 · done

- Hoàn thành refactor và V2.0 trên nền GitHub `ce9630b`. Có 8 mẫu đối chiếu cố định và bộ thử dự án nhiều module.
- Đạt 42/42 bài bằng `node --test test.mjs`. Xem kết quả trình duyệt và giới hạn còn lại ở [QA-V2.md](QA-V2.md).
- Tệp dữ liệu gốc vẫn giữ nguyên khóa cũ. Nếu cần dùng lại bản V1, tải JSON và nháp trước, sau đó chạy bản gốc trên bản sao kho. Bản V1 không mở được JSON V2.
- Bắt đầu V3 với PL-019. Các nhánh tùy chọn giữ trạng thái proposed.


### 2026-12-16 · PL-019 đến PL-024 · done

- Mốc trước V3 là `a1add0e`. Có phiên chạy độc lập, thời gian ảo, nhiều màn hình, DHT22, còi, nút và LED. [QA-V3.md](QA-V3.md) ghi bằng chứng G–H, 61/61 bài Node.js, thao tác trình duyệt, lỗi bộ hẹn giờ đã sửa và giới hạn kiểm chứng.
- Giữ `schemaVersion: 2` và khóa lưu cũ. V2 chưa biết DHT22 và còi. Khi cần quay về V2, giữ bản JSON đầy đủ và nháp, tạo bản sao bỏ hai loại mới trước khi chuyển. Không ghi đè dữ liệu gốc.
- V4 và danh mục mở rộng là đề xuất. Chưa có máy chủ biên dịch, firmware, kết nối USB hoặc kiểm chứng phần cứng thật.

### 2026-12-16 · V3.1 · Phần cấu hình và sinh mã của MX

- 10 hồ sơ trong `web/modules/`. Đã kiểm tra 79/79 bài và liên kết 30/30 dự án C++ cho hai bo. Xem [QA-V3.1.md](QA-V3.1.md) để biết môi trường, giới hạn và thao tác trên Chrome.
- Giữ schemaVersion 2, thêm một bus I2S và MISO có điều kiện trên SPI. Giữ bản sao JSON trước khi quay về V3.0 vì phiên bản cũ chưa biết các kiểu mới.
- Bảy việc MX chuyển sang todo để thực hiện phần mô phỏng sau. Việc PL-025 chưa bắt đầu. Việc kiểm tra trình biên dịch cục bộ phục vụ nghiệm thu mã mẫu V3.1.

### 2026-12-16 · V3.2 · Thư viện cá nhân và mô phỏng

- Dữ liệu khai báo nằm ở `core/personal.mjs`, trích đoạn ở `core/datasheet.mjs`, giao diện ở `ui/library.mjs`. Không cho tệp JSON đăng ký mã thực thi.
- Kiểm tra mô phỏng bằng `tests/lab.mjs` với thời gian ảo. Phân biệt khối setup đã nhận dạng trong adapter với các lệnh của trình thông dịch. Giữ tương thích các mạch và nháp cũ.
- Xem [QA-V3.2](QA-V3.2.md) để thử lại 101 bài, kiểm tra giới hạn và tái lập bốn kịch bản trên trình duyệt.

### 2026-12-17 · V3.3 · Nhập firmware

- `web/ui/firmware-import.mjs` mở từ thanh dự án và #firmware. `web/import/session.mjs` quản lý vòng đời Worker. `report.mjs` tổng hợp kết quả và lý do chặn. Mỗi lần đổi gốc hoặc env phải tính lại.
- `zip.mjs`, `github.mjs`, `detect.mjs` quản lý nguồn. `image.mjs` và `manifest.mjs` kiểm tra ảnh và vùng. Chưa có đường từ tệp nhập vào bộ thực thi.
- 119 bài đạt. PL-055 có mã thử trong `tests/firmware/emulator/`. Không đóng gói WASM, ROM, .pio hoặc ảnh dựng vào website. Xem [quyết định](decisions/ESP-EMU.md) trước PL-058.

### 2026-12-18 · V3.4 · Xưởng mã và thử chip ảo

- PL-056 dùng `import/workspace.mjs` và `ui/workbench.mjs`. Bản sao lưu riêng tại IndexedDB PinLabFirmware, không tự ghi vào ProjectV2. Mạch xác nhận mới nhận mã đã ghép.
- PL-057 dùng `analysis/worker.mjs`, `review.mjs` và `pins.mjs`. Giữ ánh xạ tệp và dòng trong lúc ghép, không đưa chân mặc định vào kết quả thiếu căn cứ.
- PL-058 dùng `emulation/policy.mjs`, `engine.mjs`, `runner.mjs` và `ui/chip.mjs`. Không nhận hash mới qua biểu mẫu. Nếu bộ giả lập trên máy chủ thay đổi, dùng gói đúng phiên bản và kiểm chứng lại trước khi nâng.
- [135 bài đạt và kịch bản trình duyệt](QA-V3.4.md). Khi thay đổi giao thức, thử lại việc dừng, chuyển chip và bỏ qua phản hồi của phiên cũ.

### 2026-12-18 · V3.5 · Bàn đo tín hiệu

- `web/emulation/runner.mjs` chỉ bật lấy mẫu cho hash có cờ probe. `parts/trace.mjs` xử lý tín hiệu và `web/ui/scope.mjs` vẽ đồ thị từ dữ liệu phiên hiện tại.
- [QA-V3.5](QA-V3.5.md) có ma trận, cách dựng và lệnh chạy lại bằng WASM. Hai tệp JSON trong `tests/firmware/hardware/` chỉ để so sánh khi kiểm thử. Mẫu dùng GPIO phát bằng phần mềm, chưa có mô hình nhận.

### 2026-12-18 · V3.5.1 · Node.js

- Điểm vào Node là `server.js`. Dùng chung `server/app.mjs` với bản Worker. Thư mục `web/` vẫn được phục vụ tại gốc URL. Các đường dẫn mã nguồn trong tài liệu được cập nhật theo vị trí hiện hành.
- `npm run check` gồm 146 ca cũ, 8 ca HTTP và ứng dụng Node, 7 ca Worker. Đã chạy giao diện qua Node.js 24.24.0, chọn mẫu ST7789 SPI_MODE3 và kiểm tra xuất mã.
- Không đổi schema hay khóa lưu. API không tự đồng bộ nháp. Giữ nguyên phạm vi firmware và 42/60 đầu việc chức năng. V4 vẫn tạm dừng.

### 2026-12-18 · V3.6 · ST7789

PL-061 hoàn tất, 43/61 nhiệm vụ. Chạy thêm phép thử WASM trong [QA-V3.6](QA-V3.6.md) khi đổi bộ đọc SPI. Giữ riêng cấu hình GPIO mô phỏng và preset bo thật.
