import {thermometer,dualOled,buttonDemo,fieldKit,audioKit,radioKit,kit} from './examples.mjs'
import {preset,suggest} from '../model.mjs'
import {fromLegacy} from './project.mjs'

const entries=[
  ['gps-sd-rtc','gps','GPS + microSD + RTC','S3 · UART1, SPI và I2C · Mô phỏng',()=>fieldKit()],
  ['audio','mic','Micro và loa I2S','S3 · INMP441 và MAX98357A · Mô phỏng',()=>audioKit()],
  ['wifi-ble','wifi','Wi-Fi + BLE','C3 · Kết nối tích hợp · Mô phỏng',()=>radioKit()],
  ['motors','motor','Servo và động cơ bước','S3 · SG90 và A4988 · Mô phỏng',()=>kit('s3','Động cơ',['sg90','a4988'])],
  ['dht22-s3','thermometer','Nhiệt kế DHT22 · S3','ST7789 · Còi và nút tắt tiếng · Ngưỡng 30 °C',()=>thermometer()],
  ['dht22-c3','thermometer','Nhiệt kế DHT22 · C3','OLED SSD1306 · Còi và nút tắt tiếng',()=>thermometer('c3')],
  ['led-button','layers','ST7789 + 2 LED + nút nhấn','S3 · Nhấn nút để bật hai LED',()=>buttonDemo()],
  ['dual-oled','layers','Hai màn hình OLED','C3 · GPIO0 và GPIO1 · địa chỉ 0x3C và 0x3D',()=>dualOled()],
  ['st7789-s3','display','Mẫu ST7789 · SPI_MODE3','S3 · SCK 42 · MOSI 41 · RES 44 · DC 43 · CS −1',()=>fromLegacy(preset('s3','spi'))],
  ['st7789-s3-alt','display','ST7789 tránh UART0','S3 · SCK 42 · MOSI 41 · RES 16 · DC 17',()=>fromLegacy(suggest(preset()))],
  ['st7789-c3','display','ESP32-C3 Super Mini · ST7789','SCK 6 · MOSI 7 · RES 3 · DC 1',()=>fromLegacy(preset('c3','spi'))],
  ['i2c-s3','display','ESP32-S3 · Quét I2C','SDA 8 · SCL 9',()=>fromLegacy(preset('s3','i2c'))],
  ['i2c-c3','display','ESP32-C3 · Quét I2C','SDA 0 · SCL 1',()=>fromLegacy(preset('c3','i2c'))],
]

export const templates=entries.map(([id,icon,title,description])=>({id,icon,title,description}))

export function createTemplate(id){
  const entry=entries.find(row=>row[0]===id)
  if(!entry)return null
  const project=entry[4]()
  project.name=entry[2]
  return project
}
