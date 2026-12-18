# PinLab 3.5.1 · Kiến trúc Node.js và API v1

## Khởi động

Từ thư mục chứa `package.json`, dùng Node.js 22 trở lên. Đã kiểm thử trên Node.js 24.24.0. Khởi động bằng `npm start` hoặc `node server.js`. Máy chủ dùng thư viện chuẩn của Node.js và các module ES của dự án. Không cần cơ sở dữ liệu. Mặc định mở [PinLab](http://127.0.0.1:3000/) và [trạng thái API](http://127.0.0.1:3000/api/v1/health).

| Thao tác | Lệnh |
|---|---|
| Chạy ở cổng 8000 để giữ cùng địa chỉ của bản cũ | `npm start -- --port 8000` |
| Chạy khi phát triển, theo dõi thay đổi | `npm run dev` |
| Cài công cụ phát triển theo tệp khóa | `npm ci` |
| Kiểm thử ứng dụng và HTTP Node | `npm test` |
| Đóng gói riêng cho Worker | `npm run build` |
| Kiểm tra lộ trình, chạy test, đóng gói và kiểm tra Worker | `npm run check` |

Trình duyệt phân tách dữ liệu theo giao thức, tên máy và cổng. Muốn xem nháp từ máy chủ Python cũ, mở đúng địa chỉ cũ hoặc xuất JSON tại đó rồi nhập ở địa chỉ mới. Mã lưu trữ ProjectV2, thư viện và IndexedDB firmware vẫn giữ nguyên.

## Bố cục

| Vị trí | Trách nhiệm |
|---|---|
| `server.js` | Đọc `HOST`, `PORT` hoặc tham số dòng lệnh, mở cổng và đóng khi nhận tín hiệu |
| `server/node.mjs` | Chuyển HTTP Node sang Request và Response. Đọc tệp web lúc khởi động, cập nhật trong chế độ phát triển |
| `server/assets.mjs` | Lập danh sách tệp công khai trong `web/` cùng kiểu nội dung và ETag. Bỏ qua tệp ẩn và symlink |
| `server/app.mjs` | Định tuyến HTTP chung, trả tệp hoặc chuyển vào API |
| `server/api.mjs` | Kiểm tra phương thức, đường dẫn, kiểu nội dung, giới hạn kích thước |
| `server/projects.mjs` | Đọc ProjectV2, gọi kiểm tra chân, gợi ý, sinh mã và ZIP |
| `web/core/` và `web/modules/` | Quy tắc bo mạch và module dùng chung cho trình duyệt và máy chủ |
| `web/ui/` | Hiển thị và tương tác. `api.mjs` tải mẫu công khai, tạo ID mới, dùng bản cục bộ nếu API mất kết nối |
| `web/sim/`, `web/import/`, `web/emulation/` | Mô phỏng, phân tích firmware và chạy chip ảo trong trình duyệt |
| `server/worker.mjs`, `scripts/build.mjs` | Đóng gói bằng esbuild để hosting hiện tại gọi hàm fetch. Đầu ra `dist/server/index.js` được tạo lại khi build |

Máy chủ Node phục vụ trực tiếp từ `web/`. Tên tệp `web/app.mjs` trên đĩa ánh xạ thành `/app.mjs` trên HTTP. Code server, bài kiểm thử, tài liệu và tệp cấu hình nằm ngoài thư mục phục vụ. Từ phiên bản này, chỉ sửa mã nguồn trong Git, không sửa tay bản đóng gói trong `dist/`.

## API

Các đường dẫn dưới đây dùng tiền tố `/api/v1`. Phương thức GET cũng hỗ trợ HEAD. API không tạo phiên đăng nhập hay lưu dự án.

| Phương thức | Đường dẫn | Kết quả |
|---|---|---|
| GET | `/health` | `status`, `runtime` là `node` hoặc `worker`, `apiVersion` |
| GET | `/catalog` | Hồ sơ hai bo và danh sách module tích hợp |
| GET | `/templates` | 13 mẫu với ID, tên, biểu tượng và mô tả |
| GET | `/templates/st7789-s3` | ProjectV2 mới. Thay `st7789-s3` bằng ID bất kỳ trong danh sách |
| POST | `/projects/validate` | `valid` và `issues`. Cảnh báo chưa chắc chặn xuất mã |
| POST | `/projects/suggest` | `project` đã gợi ý, `changes`, `unresolved` và `issues`. Trả cả bản nháp nếu đã gửi kèm |
| POST | `/projects/generate` | `ino`, `cpp`, `ini`, `baseHash` và `issues` theo sơ đồ |
| POST | `/projects/archive` | ZIP chứa Arduino và PlatformIO theo sơ đồ |

POST nhận trực tiếp đối tượng ProjectV2, UTF-8, `Content-Type: application/json`, tối đa 1 MiB. Gửi `code` là `{"source":"generated","text":null,"baseHash":null}` nếu chỉ cần sơ đồ. API sinh mã theo mạch, không thực thi nội dung nháp, không chạy trình biên dịch và không nhận BIN. Giao diện chỉ gọi GET mẫu từ API này. Nếu gọi POST thủ công, dữ liệu sẽ được gửi đến máy chủ đã chọn. Hãy dùng máy chủ riêng khi xử lý dự án chứa thông tin nhạy cảm.

| HTTP | Ý nghĩa |
|---|---|
| 400 | Sai định dạng JSON, UTF-8 hoặc cấu trúc ProjectV2 |
| 404 / 405 | Không có đường dẫn, mẫu hoặc phương thức phù hợp |
| 413 / 415 | Quá dung lượng hoặc sai kiểu nội dung |
| 422 | Có lỗi nối dây chặn sinh mã hoặc xuất ZIP. Xem `issues` |

### Ví dụ với PowerShell

Khởi động máy chủ trước. Mở cửa sổ PowerShell thứ hai trong thư mục làm việc.

```powershell
$api = 'http://127.0.0.1:3000/api/v1'
$project = Invoke-RestMethod "$api/templates/st7789-s3"
$json = $project | ConvertTo-Json -Depth 32
$body = [System.Text.Encoding]::UTF8.GetBytes($json)
Invoke-RestMethod "$api/projects/validate" -Method Post -ContentType 'application/json' -Body $body
$code = Invoke-RestMethod "$api/projects/generate" -Method Post -ContentType 'application/json' -Body $body
$code.ino
$code.ini
Invoke-WebRequest "$api/projects/archive" -Method Post -ContentType 'application/json' -Body $body -OutFile 'PinLab.zip'
```

## Triển khai và bảo trì

- Máy chủ Node dùng `server.js` làm tệp khởi động, thư mục gốc chứa `package.json`. Nếu dịch vụ cấp cổng, để ứng dụng đọc `PORT` và cấu hình `HOST` theo hạ tầng. Có thể chạy sau reverse proxy HTTPS ở gốc tên miền. Chỉ bind ra ngoài khi đã cấu hình phạm vi truy cập phù hợp.
- Bản công khai hiện chạy Worker với cùng hàm `createApp` và dữ liệu web. Dùng `/api/v1/health` để phân biệt môi trường. Web Worker thực hiện mô phỏng trong trình duyệt là thành phần độc lập với Worker của hosting.
- Khi thêm module, theo [ADD-MODULE.md](ADD-MODULE.md). Khi thêm API, bổ sung ca cho cả hai môi trường trong `tests/api-contract.mjs`. Muốn thêm mẫu, sửa `web/core/templates.mjs` và cập nhật số mẫu trong kiểm thử.
- Mọi thao tác với danh mục module cá nhân trong `withProjectCatalog` phải đồng bộ. Đọc nội dung yêu cầu trước khi vào khối này. Danh mục cũ được trả lại trong `finally`, kể cả khi hồ sơ sai. Chưa có dịch vụ lưu dữ liệu đa người dùng.
- Giữ V4 ở trạng thái tạm dừng. Không nhận lệnh shell, hook build hoặc mã máy qua các endpoint dự án.
