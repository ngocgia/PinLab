// Only reviewed source files may supply firmware code. JSON carries data, never templates.
import {expansionInputs} from '../core/inputs.mjs'
import {gps} from './gps.mjs'
import {microsd} from './microsd.mjs'
import {ds3231,ds1307} from './rtc.mjs'
import {sg90,a4988} from './motors.mjs'
import {inmp441,max98357a} from './audio.mjs'
import {wifi,ble} from './wireless.mjs'

const profiles={gps,microsd,ds3231,ds1307,sg90,a4988,inmp441,max98357a,wifi,ble}
export const extensions=Object.fromEntries(Object.entries(profiles).map(([id,profile])=>{
  if(!profile.title||!profile.docs?.startsWith('https://')||typeof profile.emit!=='function')
    throw Error('Hồ sơ chưa đủ dữ liệu · '+id)
  return [id,{simulation:Object.hasOwn(expansionInputs,id),bus:null,params:{},options:{},...profile}]
}))
export const validParameters=(def,params)=>Object.keys(def.params).every(key=>{
  const choices=def.options[key]?.choices
  return choices?choices.some(([value])=>value===params[key]):params[key]===def.params[key]
})
export const isFixedPin=(m,key)=>['GND','VCC'].includes(key)||!!extensions[m.type]?.fixed?.includes(key)
