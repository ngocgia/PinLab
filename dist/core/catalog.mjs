// Only reviewed definitions live here. Project files reference these by type and version.
const power = {GND:'GND', VCC:'3V3'}
const display = {pins:power, voltage:3.3, simulation:true}
const gpioDocs = 'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html'
export const catalog = {
  st7789: {...display, title:'ST7789', subtitle:'SPI · 240 × 240', bus:'spi',
    pins:{...power,RES:'none',DC:'none',BLK:'omit',CS:'omit'},
    params:{width:240,height:240,mode:3,polarity:'HIGH'},
    docs:'https://github.com/adafruit/Adafruit-ST7735-Library',
    note:'CS riêng nếu dùng chung SPI. Chỉ gán BLK khi đã xác nhận ngõ logic 3,3 V.'},
  ssd1306: {...display,title:'OLED SSD1306',subtitle:'I2C · 128 × 64 hoặc 128 × 32',bus:'i2c',
    params:{width:128,height:64,address:60},docs:'https://github.com/adafruit/Adafruit_SSD1306',
    note:'Kiểm tra địa chỉ và điện trở kéo lên 3,3 V trên bus.'},
  'i2c-scan': {...display,title:'Quét I2C',subtitle:'I2C · Chưa xác định IC',bus:'i2c',params:{},
    docs:'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/i2c.html',
    note:'Quét địa chỉ qua Serial 115200. Không suy ra loại IC từ địa chỉ.'},
  led:{title:'LED',subtitle:'GPIO · LED có điện trở nối tiếp',bus:null,voltage:3.3,simulation:false,
    pins:{GND:'GND',OUT:'none'},params:{},docs:'https://docs.arduino.cc/built-in-examples/basics/Blink/',
    note:'Chỉ dùng LED báo có điện trở hạn dòng nối tiếp phù hợp 3,3 V. OUT là ngõ ra GPIO, cực âm về GND.'},
  button:{title:'Nút nhấn',subtitle:'GPIO · INPUT_PULLUP',bus:null,voltage:3.3,simulation:false,
    pins:{GND:'GND',IN:'none'},params:{},docs:gpioDocs,
    note:'Tiếp điểm thường hở giữa IN và GND. INPUT_PULLUP, nhấn đọc LOW.'}
}
export const MAX_MODULES = 16
export const typeOf = cfg => cfg.screen==='spi' ? 'st7789' : cfg.driver==='wire' ? 'i2c-scan' : 'ssd1306'
export const moduleName = m => m.name || catalog[m.type].title
export const isSimulatable = p => p.modules.length===1 && catalog[p.modules[0].type].simulation
export const busLabels = {spi:{SCK:'SCL',MOSI:'SDA'},i2c:{SCL:'SCL',SDA:'SDA'}}
export function titleOf(p,m){
  const name=moduleName(m), peers=p.modules.filter(x=>moduleName(x)===name)
  return name+(peers.length>1?' #'+(peers.indexOf(m)+1):'')
}
export const addrHex = a => '0x'+a.toString(16).toUpperCase()
