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
export const colors={GND:'#acb7c7',VCC:'#ff626e',SCL:'#ffc34e',SDA:'#37d9a2',RES:'#5ca5ff',DC:'#b18aff',BLK:'#f68dcc',CS:'#fe955e'}
export const signals={GND:'Mass chung',VCC:'Nguồn 3,3 V',SCL:'Xung nhịp',SDA:'Dữ liệu',RES:'Đặt lại màn hình',DC:'Dữ liệu / lệnh',BLK:'Điều khiển đèn nền',CS:'Chọn thiết bị'}
export const names={spi:'ST7789 SPI · 240×240',i2c:'Màn hình I2C · 4 chân'}
export function preset(board='s3',screen='spi') {
  return {board,screen,pins:{GND:'GND',VCC:'3V3',...boards[board][screen]},mode:3,driver:'wire',address:'0x3C',polarity:'HIGH'}
}
export const gpio = b => boards[b].headers.flat().filter(Number.isInteger).sort((a,b)=>a-b)
export const label = v => Number.isInteger(v)?'GPIO '+v:({omit:'Không nối',gnd:'GND',logic:'3V3',none:'Chưa gán'})[v]||v
export function pinInfo(id,p,revision='unknown'){
  const b=boards[id], s=id==='s3'
  if(!gpio(id).includes(p)) return ['error','absent','Không có trên hàng chân của bo tham chiếu.']
  if(s && [35,36,37].includes(p))return ['error','ram','N16R8 dùng các chân này cho PSRAM Octal. Không nối màn hình.']
  if(s && [19,20].includes(p))return ['error','usb','Chân USB D−/D+ của S3. PinLab giữ hai chân này cho USB tích hợp.']
  if(b.strap.includes(p))return [s && p===45?'error':'warn','strap',
    s && p===45?'GPIO45 có thể chọn điện áp VDD_SPI khi khởi động. Hãy chọn chân khác.':
    'Mức điện áp khi đặt lại có thể ảnh hưởng đến khởi động.'+(!s && p===8?' GPIO8 thường nối LED.':'')+((s&&p===0)||(!s&&p===9)?' Dùng chung nút BOOT.':'')]
  if(b.uart.includes(p))return ['warn','uart',s?'Dùng chung với cầu USB–UART. Đổi chân để tránh tranh chấp tín hiệu khi nạp hoặc ghi log.':'Tránh dùng đồng thời với bộ chuyển USB–UART ngoài hoặc Serial0.']
  if(s && [38,48].includes(p) && (revision==='unknown'||p===(revision==='v11'?38:48)))return ['warn','rgb','LED RGB dùng GPIO38 trên v1.1 và GPIO48 trên bản đầu. Kiểm tra phiên bản bo.']
  if(b.jtag.includes(p))return ['note','jtag','Chỉ dùng khi không gỡ lỗi qua các chân JTAG ngoài.']
  return ['ok','','']
}
export function check(cfg,revision='unknown'){
  const list=[], used=new Map(), group=new Map()
  const titles={uart:'Dùng chung UART0',ram:'Chân dành cho bộ nhớ',absent:'Chân chưa xác minh',usb:'Chân USB tích hợp',strap:'Chân khởi động',rgb:'Chân LED RGB'}
  for(const [key,p] of Object.entries(cfg.pins)) {
    if(!Number.isInteger(p)){
      if(!({GND:['GND'],VCC:['3V3'],BLK:['omit','logic'],CS:['omit','gnd']}[key]||[]).includes(p))
        list.push({level:'error',keys:[key],title:'Thiếu chân '+key,message:'Chọn GPIO cho '+key+' trước khi xuất mã.'})
      continue
    }
    if(!used.has(p))used.set(p,[])
    used.get(p).push(key)
    let [level,type,message]=pinInfo(cfg.board,p,revision)
    if(type==='uart' && cfg.screen==='i2c' && cfg.board==='s3'){
      level='error'
      message='Mã I2C dùng Serial qua UART0 trên S3. Chọn chân khác cho bus để không xung đột với cổng này.'
    }
    if(level==='ok'||level==='note') continue
    if(!group.has(message))group.set(message,{level,type,keys:[],title:titles[type],message,nums:[]})
    const issue=group.get(message)
    issue.keys.push(key)
    if(!issue.nums.includes(p))issue.nums.push(p)
  }
  for(const [p,keys] of used)if(keys.length>1)list.push({level:'error',keys,title:'Trùng GPIO '+p,message:keys.join(' và ')+' đang dùng cùng một chân. Mỗi tín hiệu cần một GPIO riêng.'})
  for(const issue of group.values()){
    const pins=issue.nums.sort((a,b)=>a-b).map(n=>'GPIO '+n).join(' và ')
    issue.title=issue.type==='uart'?pins+' dùng chung UART0':issue.title+' · '+pins
    list.push(issue)
  }
  return list.sort((a,b)=>(a.level==='warn')-(b.level==='warn'))
}
export function suggest(cfg,rev='unknown'){
  const b=boards[cfg.board], pins={...cfg.pins}, keep=new Set(), change=[]
  for(const [k,p] of Object.entries(pins)){
    if(!Number.isInteger(p)&&p!=='none') continue
    if(keep.has(p)||!['ok','note'].includes(pinInfo(cfg.board,p,rev)[0]))change.push(k)
    else keep.add(p)
  }
  for(const k of change){
    const p=({SCL:0,SDA:1,RES:2,DC:3,CS:4,BLK:5})[k]
    const preferred=b[cfg.screen][k]
    pins[k]=[preferred,b.pool[p],...b.pool].find(n=>Number.isInteger(n)&&!keep.has(n)&&pinInfo(cfg.board,n,rev)[0]==='ok')
    keep.add(pins[k])
  }
  return {...cfg,pins}
}
export const activeWires=cfg=>Object.entries(cfg.pins).filter(([,p])=>p!=='omit' && p!=='none')
export function ini(cfg) {
  const s3=cfg.board==='s3'
  const dep=cfg.screen==='spi'?'Adafruit ST7735 and ST7789 Library':cfg.driver!=='wire'?'Adafruit SSD1306':''
  return `[env:${s3?'esp32s3-n16r8':'esp32c3-supermini'}]
platform = espressif32
framework = arduino
board = ${s3?'esp32-s3-devkitc-1':'esp32-c3-devkitm-1'}
monitor_speed = 115200
${s3?`
; ESP32-S3-WROOM-1-N16R8
board_upload.flash_size = 16MB
board_build.flash_mode = qio
board_build.arduino.memory_type = qio_opi
board_build.partitions = default_16MB.csv
build_flags =
    -DBOARD_HAS_PSRAM`:`
; Super Mini 4 MB, USB-C tích hợp
board_upload.flash_size = 4MB
build_flags =
    -DARDUINO_USB_MODE=1
    -DARDUINO_USB_CDC_ON_BOOT=1`}${dep?`

lib_deps =
    adafruit/Adafruit GFX Library
    adafruit/Adafruit BusIO
    adafruit/${dep}`:''}
`
}
export function sketch(cfg,rev='unknown',art='') {
  const issues=check(cfg,rev)
  if(issues.some(i=>i.level==='error'))return ''
  const p=cfg.pins
  const head='// '+boards[cfg.board].name+' | '+names[cfg.screen]+'\n'+
    issues.map(i=>'// Lưu ý: '+i.title+'. '+i.message+'\n').join('')+
    '#include <Arduino.h>\n'
  if(cfg.screen==='spi'){
    const dim=Number.isInteger(p.BLK)
    const cs=Number.isInteger(p.CS)
    return head+`#include <SPI.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7789.h>

constexpr int TFT_SCK  = ${p.SCL};  // SCL trên màn SPI
constexpr int TFT_MOSI = ${p.SDA};  // SDA trên màn SPI
constexpr int TFT_RST  = ${p.RES};
constexpr int TFT_DC   = ${p.DC};
constexpr int TFT_CS   = ${cs?p.CS:-1};${cs?'':p.CS==='gnd'?'  // CS nối GND, bus riêng':'  // Mô-đun không đưa CS ra chân'}
${dim?'constexpr int TFT_BL = '+p.BLK+';  // Chỉ chân logic, không cấp dòng LED':p.BLK==='logic'?'// BLK nối 3V3 nếu mô-đun hỗ trợ.':'// Chưa gán BLK. Kiểm tra mạch đèn nền của mô-đun.'}

Adafruit_ST7789 tft(&SPI, TFT_CS, TFT_DC, TFT_RST);
${art?'void vePhongCanh();\n':''}
void setup() {
  SPI.begin(TFT_SCK, -1, TFT_MOSI, TFT_CS);
  tft.init(240, 240, SPI_MODE${cfg.mode});
  tft.setRotation(0);
${dim?'  pinMode(TFT_BL, OUTPUT);\n  digitalWrite(TFT_BL, '+cfg.polarity+');\n':''}${art?'  vePhongCanh();':`  tft.fillScreen(ST77XX_BLACK);
  tft.setTextColor(ST77XX_CYAN);
  tft.setTextSize(3);
  tft.setCursor(66, 107);
  tft.print("PinLab");`}
}

void loop() {}
${art}`
  }
  const oled=cfg.driver!=='wire'
  return head+`#include <Wire.h>
${oled?'#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>\n':''}
constexpr int PIN_SDA = ${p.SDA};
constexpr int PIN_SCL = ${p.SCL};
${oled?`constexpr uint8_t OLED_ADDR = ${cfg.address};
Adafruit_SSD1306 oled(128, ${cfg.driver==='oled64'?64:32}, &Wire, -1, 100000UL, 100000UL);
`:''}
void setup() {
  Serial.begin(115200);
  delay(1000);
  if (!Wire.begin(PIN_SDA, PIN_SCL, 100000)) {
    Serial.println("Loi khoi tao I2C");
    return;
  }
${oled?`  Wire.beginTransmission(OLED_ADDR);
  if (Wire.endTransmission() != 0) {
    Serial.println("Kiem tra dia chi I2C va day noi");
    return;
  }
  // Wire đã dùng chân tùy chọn, không khởi tạo lại bus.
  if (!oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR, false, false)) {
    Serial.println("Loi khoi tao SSD1306");
    return;
  }
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(2);
  oled.setCursor(28, ${cfg.driver==='oled64'?24:8});
  oled.print("PinLab");
  oled.display();`:`  // Quét bus, không suy luận loại IC từ địa chỉ.
  int found = 0;
  for (int addr = 0x08; addr <= 0x77; ++addr) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.printf("I2C: 0x%02X\\n", addr);
      ++found;
    }
  }
  if (!found) Serial.println("Khong co thiet bi phan hoi");`}
}

void loop() {}
`
}
