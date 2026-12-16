import {preset,suggest} from '../model.mjs'
import {fromLegacy,addModule} from './project.mjs'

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
