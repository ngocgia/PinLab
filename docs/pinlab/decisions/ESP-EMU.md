# PL-055 · Khả năng chạy thử ESP-EMU trong trình duyệt

17/12/2026 · [Mã chương trình và công cụ đo](../../../tests/firmware/emulator/) · [Kết quả nhập firmware](../QA-V3.3.md)

**Quyết định** · Tiếp tục nghiên cứu tích hợp ở PL-058 cho cả hai chip, trước tiên giới hạn ở ảnh do nhóm tự dựng có hash xác định. V3.3 chỉ triển khai bộ đọc. Không đưa engine, ROM hay ảnh dựng vào website hoặc kho mã. Việc phân phối, cách ly và hỗ trợ ngoại vi còn phải đánh giá trước khi nhận BIN từ bên thứ ba.

## Phép thử

- Dùng [bản WebAssembly v1.6.0 của Espressif](https://github.com/espressif/esp-emulator/releases/tag/v1.6.0), tệp esp-emu-1.6.0-wasm.tar.gz, SHA-256 `781d255ed43d25341c14ee420b4c8ee2d0d80e7c4a7a2287e4abdbd0567e568b`. Đối chiếu với digest công bố trong metadata phát hành. Trong gói, www/pkg/package.json ghi Apache-2.0 kèm LICENSE. Cần rà soát riêng ROM và thành phần đi kèm, thông báo giấy phép, điều kiện phân phối và phạm vi mạng trước khi đóng gói vào PinLab.
- Mẫu tự viết khởi tạo UART0 115200, ghi tên chip, flash và PSRAM rồi in bộ đếm mỗi 500 ms theo đồng hồ mô phỏng. S3 còn thử cấp phát 4.096 byte PSRAM. Dùng PlatformIO Core 6.2.0, espressif32 6.10.0, Arduino ESP32 2.0.17 và esptool 5.7.0 ghép ảnh. Địa chỉ lấy từ công cụ build và bảng phân vùng của đúng hai mẫu.
- Mở trang thử riêng trong Chrome. Worker mới cho mỗi lượt, nạp WASM cục bộ và ROM mặc định, không mở relay, plugin thiết bị hoặc USB. Chạy 50.000 bước mỗi đợt. Đo từ khi tạo Worker đến kết quả, gồm chi phí nạp Worker và engine. Dừng sau tick 1 ở lượt giữa rồi tạo Worker mới để chạy lại. Một lượt hết 15 giây bị hủy. Bộ nhớ là kích thước vùng tuyến tính của WASM khi hoàn tất, chưa đo đỉnh RAM tiến trình. Thời gian này không phải đồng hồ thật của chip.

| Mẫu | Lượt đầu | Dừng sau tick 1 | Chạy lại | Bộ nhớ WASM | Quyết định |
|---|---:|---:|---:|---:|---|
| ESP32-C3 | 657 ms | 585 ms | 549 ms | 19.398.656 byte | Đạt mẫu UART. Chưa kiểm pinout Super Mini |
| ESP32-S3 | 939 ms | 639 ms | 426 ms | 66.060.288 byte | Đạt UART và cấp phát 4 KiB. Chưa xác minh bo N16R8 thực |

Hai lượt hoàn chỉnh ứng với mỗi chip đều có log sau.

```text
PINLAB_SETUP chip=ESP32-C3 flash=4194304 psram=0
PINLAB_TICK 1
PINLAB_TICK 2
PINLAB_TICK 3

PINLAB_SETUP chip=ESP32-S3 flash=16777216 psram=8386279
PINLAB_PSRAM_4K=1
PINLAB_TICK 1
PINLAB_TICK 2
PINLAB_TICK 3
```

| Ảnh | Byte | SHA-256 toàn ảnh | esptool image-info của ảnh đầu |
|---|---:|---|---|
| c3.bin | 324784 | `a319541390ece83c7d33c04fc7528137c4e8027428266fcbf63153f3355396dd` | chip 5, 3 đoạn, XOR 0xca, digest hợp lệ |
| s3.bin | 334208 | `1bc7e74dc5d233c27b8009d896c8200f0359a949b8bc3ded1a3da3e10cc34f9a` | chip 9, 3 đoạn, XOR 0x1b, digest hợp lệ |

**Ca âm** · Kiểm tra trước khi chạy cho thấy đổi đích hoặc cắt tệp tại vị trí app đều không đạt. Không đưa ảnh sai đích vào máy ảo. Kiểm thử verdict.mjs dùng log tổng hợp để loại log ROM, reset lặp, sai chip và thiếu lần đếm. Chưa tái tạo lỗi reset bằng bo hoặc ảnh bị hỏng. Chưa đo SPI, ST7789, microSD, I2C, RF, Wi-Fi và BLE. Kết quả chưa chứng minh độ chính xác thời gian hoặc sự tương thích của firmware bất kỳ.

## Tái lập ngoài bản phát hành

Chạy từ tests/firmware/emulator trong môi trường phát triển có PlatformIO, esptool và các phiên bản nêu trên. Tạo thư mục thử tạm ngoài dist. Đặt biến ESP_EMU_WWW trỏ tới thư mục www của gói đã xác minh. Chỉ dùng các địa chỉ dưới đây với đúng build mẫu này. Khi thay bo hoặc cấu hình, đọc lại FLASH_EXTRA_IMAGES, ESP32_APP_OFFSET và partitions.bin. Mỗi lần biên dịch có thể làm đổi hash.

```sh
pio run -e c3 -e s3
probe=$(mktemp -d)
cp probe.html probe-worker.mjs verdict.mjs ../../../dist/import/{session,image}.mjs "$probe/"
mkdir "$probe/pkg"
cp "$ESP_EMU_WWW"/pkg/{esp_emu.js,esp_emu_bg.wasm} "$probe/pkg/"
for target in c3 s3; do
  build=".pio/build/$target"
  python3 -m esptool --chip "esp32$target" merge-bin -o "$probe/$target.bin" \
    0x0000 "$build/bootloader.bin" 0x8000 "$build/partitions.bin" \
    0xe000 "$HOME/.platformio/packages/framework-arduinoespressif32/tools/partitions/boot_app0.bin" \
    0x10000 "$build/firmware.bin"
  python3 -m esptool image-info "$probe/$target.bin"
  sha256sum "$probe/$target.bin"
done
```

Phục vụ thư mục tạm trên localhost, mở probe.html và chọn **Chạy kiểm tra**. Chỉ dùng ảnh mẫu do mình biên dịch. Không đưa thư mục tạm lên máy chủ công khai. Xem [hướng dẫn trình duyệt](https://github.com/espressif/esp-emulator/blob/main/docs/guides/BROWSER.md) và [phạm vi hỗ trợ](https://github.com/espressif/esp-emulator/blob/main/docs/guides/FEATURES.md).
