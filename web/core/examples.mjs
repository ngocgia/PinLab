import {preset,suggest} from '../model.mjs'
import {fromLegacy,addModule,removeModule} from './project.mjs'

// A preset describes wiring only. Its behavior comes from editable Arduino source.
export function thermometer(board='s3'){
  const cfg=board==='s3'?suggest(preset()):preset('c3','i2c')
  if(board==='c3')cfg.driver='oled64'
  const p=fromLegacy(cfg)
  for(const t of ['dht22','buzzer','button'])addModule(p,t)
  p.name='Nhiệt kế DHT22 · '+board.toUpperCase()
  return p
}
export function buttonDemo(board='s3'){
  const p=fromLegacy(board==='s3'?suggest(preset()):preset('c3','spi'))
  for(const t of ['led','led','button'])addModule(p,t)
  p.name='ST7789 + 2 LED + nút nhấn'
  return p
}
export function dualOled(board='c3'){
  const cfg=preset(board,'i2c')
  cfg.driver='oled64'
  const p=fromLegacy(cfg)
  addModule(p,'ssd1306')
  p.name='Hai màn hình OLED'
  return p
}

// Begin a separate project without retaining a hidden display or its bus.
export function kit(board,name,types){
  const p=fromLegacy(preset(board,'spi'))
  removeModule(p,p.modules[0].id)
  p.name=name
  for(const type of types)addModule(p,type)
  return p
}
export const fieldKit=(board='s3')=>kit(board,'GPS + microSD + RTC',['gps','microsd','ds3231'])
export const audioKit=(board='s3')=>kit(board,'Micro và loa I2S',['inmp441','max98357a'])
export const radioKit=(board='c3')=>kit(board,'Wi-Fi + BLE',['wifi','ble'])
