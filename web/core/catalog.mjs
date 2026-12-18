import {makeProfile,typeKey} from './personal.mjs'
import {extensions} from '../modules/index.mjs'
// Enumerated entries are reviewed profiles. Personal entries have validated, embedded specs.
const power = {GND:'GND', VCC:'3V3'}
const display = {pins:power, voltage:3.3, simulation:true}
const gpioDocs = 'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html'
export let catalog = {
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
  dht22:{title:'DHT22',subtitle:'Nhiệt độ và độ ẩm · DATA',bus:null,voltage:3.3,simulation:true,
    pins:{...power,DATA:'none'},params:{},docs:'https://learn.adafruit.com/dht/connecting-to-a-dhtxx-sensor',
    note:'Dùng cảm biến hỗ trợ 3,3 V. Kiểm tra điện trở kéo DATA lên 3V3 (10 kΩ nếu chưa có). Đối chiếu nhãn chân trên module. Chu kỳ đọc từ 2 giây.'},
  buzzer:{title:'Còi chủ động',subtitle:'GPIO · Qua mạch đệm, kích HIGH',bus:null,voltage:3.3,simulation:true,
    pins:{...power,SIG:'none'},params:{},requiresDriver:true,hasDriver:true,
    docs:'https://docs.sunfounder.com/projects/fusion-hat/en/latest/project/active_buzzer.html',
    note:'Mô hình cụm còi 3,3 V có tầng đệm, SIG kích HIGH. Chỉ nối chân logic vào GPIO, không cấp tải còi trực tiếp. Xác minh nguồn và mạch đệm thực tế.'},
  led:{title:'LED',subtitle:'GPIO · LED có điện trở nối tiếp',bus:null,voltage:3.3,simulation:true,
    pins:{GND:'GND',OUT:'none'},params:{},docs:'https://docs.arduino.cc/built-in-examples/basics/Blink/',
    note:'Chỉ dùng LED báo có điện trở hạn dòng nối tiếp phù hợp 3,3 V. OUT là ngõ ra GPIO, cực âm về GND.'},
  button:{title:'Nút nhấn',subtitle:'GPIO · INPUT_PULLUP',bus:null,voltage:3.3,simulation:true,
    pins:{GND:'GND',IN:'none'},params:{},docs:gpioDocs,
    note:'Tiếp điểm thường hở giữa IN và GND. INPUT_PULLUP, nhấn đọc LOW.'},
  ...extensions
}
export const MAX_MODULES = 16
export const typeOf = cfg => cfg.screen==='spi' ? 'st7789' : cfg.driver==='wire' ? 'i2c-scan' : 'ssd1306'
export const moduleName = m => m.name || catalog[m.type].title
export const hasSingleDisplay = p => p.modules.length===1 && ['st7789','i2c-scan','ssd1306'].includes(p.modules[0].type)
export const isSimulatable = p => p.modules.every(m=>catalog[m.type]?.simulation)
export const busLabels = {spi:{SCK:'SCL',MOSI:'SDA'},i2c:{SCL:'SCL',SDA:'SDA'},i2s:{BCLK:'BCLK',WS:'WS'}}
export function titleOf(p,m){
  const name=moduleName(m), peers=p.modules.filter(x=>moduleName(x)===name)
  return name+(peers.length>1?' #'+(peers.indexOf(m)+1):'')
}
export const addrHex = a => '0x'+a.toString(16).toUpperCase()

// Keep canonical storage keys stable while matching labels on each breakout.
export const terminal=(m,key)=>catalog[m.type]?.labels?.[key]??key

export function registerPersonal(spec,expected){
  const type=typeKey(spec)
  if(expected!==undefined&&expected!==type)throw Error('Hồ sơ cá nhân không khớp mã module.')
  const profile=makeProfile(spec)
  if(!Object.hasOwn(catalog,type))Object.defineProperty(catalog,type,{value:profile,enumerable:false})
  else if(JSON.stringify(catalog[type].spec)!==JSON.stringify(profile.spec))throw Error('Trùng mã hồ sơ cá nhân.')
  return type
}

// A synchronous API operation may register embedded module specs. Start with
// only enumerable built-ins and discard personal entries, even on exceptions.
export function withProjectCatalog(operation){
  const previous=catalog
  catalog={...previous}
  try{return operation()}finally{catalog=previous}
}
