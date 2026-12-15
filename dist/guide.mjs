const link=(href,label)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+label+'</a>'
const esp='https://docs.espressif.com/projects/'
const guideS3=`
<h3>ESP32-S3 N16R8</h3>
<p>PinLab dùng hàng chân J1 và J3 của <b>ESP32-S3-DevKitC-1</b>. Mã N16R8 trên WROOM-1 cho biết flash Quad 16 MB và PSRAM Octal 8 MB. Mã này không xác định kiểu bo mang mô-đun. Nếu dùng bo khác, hãy đối chiếu từng nhãn chân.</p>
<ul>
<li>GPIO35–37 nối với bộ nhớ Octal. GPIO26–34 không có trên hai hàng chân tham chiếu. PinLab cũng giữ GPIO19/20 cho USB D−/D+.</li>
<li>GPIO0, 3, 45, 46 được đọc khi khởi động. Tránh làm thay đổi mức của các chân này. PinLab chặn GPIO45 vì liên quan đến điện áp VDD_SPI.</li>
<li>LED RGB dùng GPIO48 ở bản đầu và GPIO38 ở v1.1. Chọn phiên bản trong <b>Vị trí chân</b> để thu hẹp cảnh báo.</li>
<li>Mẫu SPI_MODE3 giữ SCL 42, SDA 41, RES 44, DC 43. GPIO43/44 nối UART0 (TX/RX). Đặc biệt, chân 44 có thể bị cầu USB–UART điều khiển. Với DevKitC-1, ưu tiên mẫu dùng RES 16 và DC 17 rồi đổi dây tương ứng. Tránh GPIO39–42 khi gỡ lỗi qua JTAG ngoài.</li>
</ul>
<p class="note">${link(esp+'esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html','Espressif · J1, J3 và phiên bản bo')} · ${link('https://dl.espressif.com/dl/schematics/SCH_ESP32-S3-DevKitC-1_V1.1_20220413.pdf','Sơ đồ nguyên lý v1.1')} · ${link('https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf','WROOM-1')} · ${link(esp+'esp-idf/en/stable/esp32s3/api-reference/peripherals/gpio.html','GPIO S3')} · ${link(esp+'esp-idf/en/stable/esp32s3/api-guides/jtag-debugging/tips-and-quirks.html','JTAG')}</p>`
const guideC3=`
<h3>ESP32-C3 Super Mini</h3>
<p>Tham chiếu <b>Tenstar Robot V1601</b>, 16 chân. Có GPIO0–10 và 20–21. GPIO18/19 nối USB-C, không đưa ra hai hàng chân. Nhà sản xuất khác có thể đổi nhãn, LED hoặc dung lượng flash. Mẫu PlatformIO giả định flash 4 MB và dùng esp32-c3-devkitm-1 làm cấu hình nền.</p>
<p>GPIO2, 8, 9 ảnh hưởng khởi động. GPIO8 thường nối LED và GPIO9 nối BOOT. GPIO20/21 là RX/TX của UART0. Tránh GPIO4–7 nếu dùng JTAG ngoài. Mẫu SPI gán SCK 6, MOSI 7, RES 3 và DC 1. Mẫu I2C gán SDA 0 và SCL 1 qua phần mềm. Đây là cách đi dây đề xuất, không phải các chân cố định của bus.</p>
<p class="note">${link('https://nuttx.apache.org/docs/latest/platforms/risc-v/esp32c3/boards/esp32c3-supermini/index.html','Apache NuttX · Super Mini V1601')} · ${link('https://www.makerguides.com/wp-content/uploads/2025/04/ESP32-C3-SuperMini-Manual.pdf#page=2','Sơ đồ Super Mini, trang 2')} · ${link(esp+'esp-idf/en/stable/esp32c3/api-reference/peripherals/gpio.html','Espressif · GPIO C3')}</p>`
export function guide(board){
  return `<p><b>Ngắt nguồn trước khi đổi dây.</b> Sơ đồ nối dây minh họa tín hiệu theo tên. Thẻ <b>Vị trí chân</b> cho biết thứ tự trên bo tham chiếu. Nhấn vào dây để làm nổi hai đầu, dùng nút + để phóng to và kéo để di chuyển.</p>
  <p>Chỉ dùng mẫu nguồn 3V3 với mô-đun xác nhận tương thích nguồn và logic 3,3 V. Kiểm tra giới hạn dòng và đúng thứ tự VCC, GND trên mô-đun. Không đưa 5 V vào GPIO.</p>
  ${board==='s3'?guideS3+guideC3:guideC3+guideS3}
  <h3>ST7789 SPI · 240×240</h3>
  <p>SCL là SCK, SDA là MOSI. Màn ghi một chiều không cần MISO. RES còn có tên RST. <code>SPI_MODE3</code> là cấu hình đã dùng trên màn của bạn. Có thể đổi sang MODE0 nếu tài liệu màn yêu cầu.</p>
  <p>Ở mô-đun 7 chân không có CS, dùng <code>CS = -1</code> và không thêm dây. Nếu có chân CS, gán GPIO riêng hoặc chỉ chọn GND khi tài liệu cho phép giữ CS ở mức thấp trên bus riêng. BLK chưa được xác minh nên không gán sẵn. Chỉ chọn GPIO khi BLK là ngõ điều khiển logic, có mạch lái phù hợp. Với đèn LED rời, cần kiểm tra mạch hạn dòng và mạch lái.</p>
  <h3>Màn hình I2C</h3>
  <p>Kiểm tra điện trở kéo lên 3,3 V trên SDA và SCL. Nếu chưa biết IC, dùng mã quét bus. Địa chỉ không đủ để xác định IC. Chỉ chọn SSD1306 và 0x3C hoặc 0x3D sau khi xác nhận trên mô-đun. Chế độ này dùng màn 4 chân, không có chân reset riêng.</p>
  <p class="note">${link(esp+'arduino-esp32/en/latest/api/i2c.html','Arduino-ESP32 · I2C')} · ${link(esp+'arduino-esp32/en/latest/libraries/spi.html','SPI')} · ${link('https://github.com/adafruit/Adafruit-ST7735-Library/blob/master/Adafruit_ST7789.h','Adafruit ST7789')} · ${link('https://github.com/adafruit/Adafruit_SSD1306/blob/master/Adafruit_SSD1306.cpp','SSD1306')} · ${link('https://learn.adafruit.com/i2c-addresses/the-list','Địa chỉ I2C')} · ${link('https://docs.platformio.org/en/latest/boards/espressif32/esp32-s3-devkitc-1.html','PlatformIO S3')} · ${link('https://docs.platformio.org/en/latest/boards/espressif32/esp32-c3-devkitm-1.html','PlatformIO C3')}</p>`
}
