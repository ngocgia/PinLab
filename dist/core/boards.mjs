export const boards = {
  s3: {
    name:'ESP32-S3 N16R8', model:'DevKitC-1 · WROOM-1', usb:'hai cổng USB phía dưới',
    headers:[['3V3','3V3','EN',4,5,6,7,15,16,17,18,8,3,46,9,10,11,12,13,14,'5V','GND'],
             ['GND',43,44,1,2,42,41,40,39,38,37,36,35,0,45,48,47,21,20,19,'GND','GND']],
    strap:[0,3,45,46], uart:[43,44], jtag:[39,40,41,42],
    pool:[12,11,16,17,10,13,14,8,9,4,5,6,7,15,18,21,1,2,47],
    spi:{SCL:42,SDA:41,RES:44,DC:43,BLK:'omit',CS:'omit'},
    i2c:{SCL:9,SDA:8}
  },
  c3: {
    name:'ESP32-C3 Super Mini', model:'Super Mini · V1601', usb:'cổng USB-C phía trên',
    headers:[['5V','GND','3V3',4,3,2,1,0],[5,6,7,8,9,10,20,21]],
    strap:[2,8,9], uart:[20,21], jtag:[4,5,6,7],
    pool:[6,7,3,1,10,0,4,5],
    spi:{SCL:6,SDA:7,RES:3,DC:1,BLK:'omit',CS:'omit'},
    i2c:{SCL:1,SDA:0}
  }
}
export const colors={TXD:'#62daff',RXD:'#ffb368',MISO:'#bda4ff',PWM:'#ffa082',STEP:'#65cdfa',DIR:'#ffa367',EN:'#de9bff',BCLK:'#ffbf50',WS:'#59d6ac',DOUT:'#c594ff',DIN:'#77bffd',LR:'#a3b2c7',DATA:'#53dfbd',SIG:'#ffbd6a',IN:'#74cafc',OUT:'#ff91ac',GND:'#acb7c7',VCC:'#ff626e',SCL:'#ffc34e',SDA:'#37d9a2',RES:'#5ca5ff',DC:'#b18aff',BLK:'#f68dcc',CS:'#fe955e'}
export const signals={TXD:'TXD → ESP32 RX1',RXD:'RXD ← ESP32 TX1',MISO:'Dữ liệu SPI → ESP32',PWM:'Xung điều khiển servo',STEP:'Xung bước',DIR:'Chiều quay',EN:'Cho phép mức thấp',BCLK:'Xung bit I2S',WS:'Chọn kênh I2S',DOUT:'SD của mic → ESP32',DIN:'ESP32 → DIN của bộ khuếch đại',LR:'L/R chọn kênh trái',DATA:'Dữ liệu DHT22',SIG:'Điều khiển còi qua tầng đệm',IN:'Ngõ vào kéo lên',OUT:'Ngõ ra cho LED',GND:'Mass chung',VCC:'Nguồn 3,3 V',SCL:'Xung nhịp',SDA:'Dữ liệu',RES:'Đặt lại màn hình',DC:'Dữ liệu / lệnh',BLK:'Điều khiển đèn nền',CS:'Chọn thiết bị'}
export const names={spi:'ST7789 SPI · 240×240',i2c:'Màn hình I2C · 4 chân'}
export function preset(board='s3',screen='spi') {
  return {board,screen,pins:{GND:'GND',VCC:'3V3',...boards[board][screen]},mode:3,driver:'wire',address:'0x3C',polarity:'HIGH'}
}
export const gpio = b => boards[b].headers.flat().filter(Number.isInteger).sort((a,b)=>a-b)
export const label = v => Number.isInteger(v)?'GPIO '+v:({omit:'Không nối',gnd:'GND',logic:'3V3',none:'Chưa gán'})[v]||v
export function pinInfo(id,p,revision='unknown'){
  const b=boards[id], s=id==='s3'
  if(!gpio(id).includes(p)) return ['error','absent','Không có trên hàng chân của bo tham chiếu.']
  if(s && [35,36,37].includes(p))return ['error','ram','N16R8 dùng các chân này cho PSRAM Octal. Không dùng cho module ngoài.']
  if(s && [19,20].includes(p))return ['error','usb','Chân USB D−/D+ của S3. PinLab giữ hai chân này cho USB tích hợp.']
  if(b.strap.includes(p))return [s && p===45?'error':'warn','strap',
    s && p===45?'GPIO45 có thể chọn điện áp VDD_SPI khi khởi động. Hãy chọn chân khác.':
    'Mức điện áp khi đặt lại có thể ảnh hưởng đến khởi động.'+(!s && p===8?' GPIO8 thường nối LED.':'')+((s&&p===0)||(!s&&p===9)?' Dùng chung nút BOOT.':'')]
  if(b.uart.includes(p))return ['warn','uart',s?'Dùng chung với cầu USB–UART. Đổi chân để tránh tranh chấp tín hiệu khi nạp hoặc ghi log.':'Tránh dùng đồng thời với bộ chuyển USB–UART ngoài hoặc Serial0.']
  if(s && [38,48].includes(p) && (revision==='unknown'||p===(revision==='v11'?38:48)))return ['warn','rgb','LED RGB dùng GPIO38 trên v1.1 và GPIO48 trên bản đầu. Kiểm tra phiên bản bo.']
  if(b.jtag.includes(p))return ['note','jtag','Chỉ dùng khi không gỡ lỗi qua các chân JTAG ngoài.']
  return ['ok','','']
}

for(let i=0;i<6;i++){
  colors['P'+i]=['#69d5ff','#efb964','#beacff','#7fdf9d','#ff8ba6','#79e6d6'][i]
  signals['P'+i]='Tín hiệu riêng · Xem hướng ở ghi chú module'
}
