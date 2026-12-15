# Bắt đầu tại đây · Bàn giao PinLab cho AI và lập trình viên

**Mục tiêu gần nhất**　Một bo có nhiều module. Bắt đầu với màn hình, hai LED và một nút. Giữ nguyên đường chạy của ứng dụng hiện tại trong khi chuyển đổi.

| Cần biết | Mở tệp |
|---|---|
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
node --test test.mjs
```

Mở chi tiết một việc bằng `node docs/pinlab/next.mjs PL-001`. Nếu có việc `doing` thì xem bản ghi bàn giao trước khi tiếp tục. Nếu chỉ có `todo` thì ưu tiên việc sẵn sàng đầu tiên. Kiểm tra mã thật vì phiên bản trong kho có thể đã tiến xa hơn tài liệu.

Chạy thử giao diện bằng một lệnh phù hợp với máy.

```powershell
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Mở [trang nối dây](http://127.0.0.1:8000/) và [trình soạn thảo](http://127.0.0.1:8000/#code). Bản đối chiếu dùng JavaScript thuần. Không cần cài npm để chạy hoặc kiểm tra. `dist/` chứa **mã nguồn đang dùng trực tiếp**. Giữ thư mục này khi dọn tệp build.

## 2. Phiên bàn giao ban đầu · 15/12/2026

- **Mốc đối chiếu**　[`a5d7577`](https://github.com/ngocgia/PinLab/commit/a5d75777698bee8fe139a62ea7421e0fb0dd805c). Bộ kế hoạch được bổ sung sau mốc này. Các số V2–V6 là tên lộ trình đề xuất.
- **Đã kiểm tra**　Node.js 24.24.0 chạy `node --test test.mjs` đạt 12/12. Đã có kiểm thử preset, gợi ý GPIO, đồ họa RGB565, ví dụ Arduino, vòng lặp, lỗi dòng, I2C và giới hạn thực thi.
- **Giới hạn hiện tại**　Một cấu hình `cfg`, một màn hình, một địa chỉ ảo. Trình mô phỏng chỉ hiểu một phần Arduino C++. Bản đối chiếu chưa có trình biên dịch firmware, dịch vụ build hay nạp USB.
- **Việc kế tiếp lúc lập kế hoạch**　PL-001. Chưa có thay đổi nào của V2–V6 trong bản bàn giao này. Trạng thái hiện hành luôn xem trong `tasks.json`.
- **Phạm vi công khai**　Kho GitHub dùng để lưu mã và tài liệu. Việc đưa tài liệu lên kho độc lập với triển khai trang web. Không đưa khóa, nháp thật, nhật ký cổng thật hay thông tin truy cập riêng vào kho.

## 3. Đề bài có thể sao chép cho AI đầu tiên

> Hãy thực hiện riêng PL-001 trong kho ngocgia/PinLab. Đọc docs/pinlab/HANDOFF.md, CONTRACTS.md và mục PL-001 của tasks.json. Xem git status và chạy node --test test.mjs trước khi sửa. Tạo phép thử hồi quy cho hai bo nhân bốn chế độ bằng dữ liệu cố định đã đối chiếu. Giữ các bài hiện có, chạy bài mới bằng cùng lệnh, không chỉnh logic trong dist/. Chứng minh một kỳ vọng sai làm bài thử thất bại rồi phục hồi. Cập nhật tasks.json và ghi kết quả vào HANDOFF.md, chạy node docs/pinlab/next.mjs --check và node docs/pinlab/next.mjs. Báo tệp thay đổi, số test thật, điểm chưa thử và việc tiếp theo. Dừng trước PL-002.

**Phạm vi chính xác của PL-001**

| Bo | SPI | I2C quét | I2C OLED 32 | I2C OLED 64 |
|---|---|---|---|---|
| `s3` | `preset('s3','spi')` | `preset('s3','i2c')` với `wire` | `driver='oled32'` | `driver='oled64'` |
| `c3` | `preset('c3','spi')` | `preset('c3','i2c')` với `wire` | `driver='oled32'` | `driver='oled64'` |

1. Với mỗi tổ hợp, lưu dữ liệu kỳ vọng riêng của `preset` sau khi chọn driver, `activeWires`, chẩn đoán `check`, `sketch` và `ini`. Dùng revision `unknown` làm chuẩn. Thử thêm `v10` và `v11` ở phần chân RGB. Tách trường hợp màn I2C chưa xác định khỏi OLED thật.
2. So sánh đầu ra ổn định và các giá trị quan trọng. Không tính lại giá trị kỳ vọng bằng chính hàm đang kiểm tra trong mỗi lần chạy. Không lấy nguyên mã nháp từ người dùng để làm mẫu.
3. Kiểm tra khóa cũ theo [legacy-s3.json](fixtures/legacy-s3.json). Vì khóa nằm trong `enterStudio`, nếu chưa có kiểm thử trình duyệt thì ghi rõ phần nào chỉ được đối chiếu theo mã nguồn. Thử lưu và mở lại thật khi thực hiện PL-003.
4. Giữ `test.mjs` là điểm chạy. Nếu tách bài mới ra tệp khác, import từ điểm này hoặc cập nhật rõ lệnh kiểm thử. Lần chạy cuối phải không lỗi, `git diff -- dist` không phát sinh thay đổi từ PL-001.

## 4. Bản đồ mã nguồn ở mốc đối chiếu

| Tệp | Điểm vào | Việc cần lưu ý |
|---|---|---|
| `dist/index.html`, `dist/style.css`, `dist/icons.mjs` | Khung giao diện và biểu tượng | Giữ tiếng Việt, điều hướng bàn phím và khả năng đọc trên màn nhỏ |
| `dist/app.mjs` | `loadPreset`, `paintPins`, `physical`, `render`, `drawCircuit`, `codeModal`, `openEditor` | Đang giữ `cfg` và `revision` riêng. Chuyển từng bước qua bộ chuyển đổi |
| `dist/model.mjs` | `boards`, `preset`, `gpio`, `pinInfo`, `check`, `suggest`, `sketch`, `ini` | Hiện kiểm tra trùng số GPIO theo bảng đơn. Không bỏ toàn bộ kiểm tra trùng khi thêm bus |
| `dist/diagram.mjs`, `dist/guide.mjs` | `circuit` và `guide` | Đổi cách vẽ khi có nhiều thiết bị. Giữ nhãn in trên module và nguồn theo bo |
| `dist/studio.mjs`, `dist/studio.css` | `enterStudio`, `leaveStudio`, `examples` | Bản nháp khóa theo cfg và revision. Đường `#code` và thao tác chạy, dừng phải tiếp tục hoạt động |
| `dist/language.mjs` | `parse` và tập kiểu, hàm đã hỗ trợ | Mỗi API mới cần kiểm tra bộ phân tích, hàm khởi tạo và thực thi |
| `dist/runtime.mjs` | `hardware`, `simulate` | Trạng thái một màn và một địa chỉ. Tách theo từng thiết bị trước khi thêm cảm biến |
| `dist/worker.mjs` | `self.onmessage`, hàng đợi và thời gian | Mỗi thông điệp hiện tạo lượt mới. Phải tách lệnh khởi động với sự kiện đầu vào |
| `dist/screen.mjs`, `dist/pattern.mjs` | `makeDisplay`, `landscape`, `patternCode` | Giữ đầu ra Canvas và ảnh RGB565. Một vùng vẽ cho mỗi màn |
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

Chưa bắt đầu việc phát triển nào trong danh sách mới tại thời điểm tạo tài liệu. Thêm bản ghi mới ngay dưới dòng này.
