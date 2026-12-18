import {addThermometer} from './thermometer.mjs'
import {sketch, ini, boards} from '../model.mjs'
import {asLegacy} from './project.mjs'
import {hasSingleDisplay,addrHex,catalog} from './catalog.mjs'
import {validate,blocking} from './validate.mjs'

export function mergeLibraries(entries){
  const deps=new Map()
  for(const entry of entries){
    const [name,version='']=entry.split('@')
    const prev=deps.get(name)
    if(prev&&version&&prev!==version)throw Error('Xung đột thư viện '+name+' · '+prev+' / '+version)
    deps.set(name,prev||version)
  }
  return [...deps].map(([name,v])=>name+(v?'@'+v:''))
}
function platform(p){
  const base=ini({board:p.board.id,screen:'i2c',driver:'wire'})
  const libs=[]
  let header=base
  if(p.modules.some(m=>catalog[m.type].emit)){
    header=base.replace('platform = espressif32','platform = espressif32@6.10.0')
    if(p.board.id==='c3'&&p.modules.some(m=>m.type==='ble'))header+='; 4 MB, application 3 MB, no OTA\nboard_build.partitions = huge_app.csv\n'
  }
  for(const m of p.modules){
    libs.push(...(catalog[m.type].libraries||[]))
    if(m.type==='dht22')libs.push('adafruit/DHT sensor library','adafruit/Adafruit Unified Sensor')
    if(['st7789','ssd1306'].includes(m.type)){
      libs.push('adafruit/Adafruit GFX Library','adafruit/Adafruit BusIO',
        m.type==='st7789'?'adafruit/Adafruit ST7735 and ST7789 Library':'adafruit/Adafruit SSD1306')
    }
  }
  return header+(libs.length?'\nlib_deps =\n    '+mergeLibraries(libs).join('\n    ')+'\n':'')
}
export function signature(text){
  let hash=2166136261
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)
  return (hash>>>0).toString(16)
}
export function generate(p,art=''){
  const issues=validate(p)
  if(blocking(issues))return {issues,ino:'',cpp:'',ini:'',baseHash:null}
  const cfg=asLegacy(p)
  const ino=hasSingleDisplay(p)?sketch(cfg,p.board.revision,art):combined(p,issues)
  const config=hasSingleDisplay(p)?ini(cfg):platform(p)
  return {issues,ino,cpp:ino,ini:config,baseHash:signature(ino+'\n'+config)}
}

export const symbol=m=>'pl_'+m.id.replaceAll('_','_u').replaceAll('-','_h')
function combined(p,issues){
  const includes=new Set(['Arduino']),globals=[],init=[],start=[],loop=[],buttons=[],leds=[]
  const sensors=[],outputs=[],displays=[]
  const thermal=p.modules.some(m=>m.type==='dht22')
  const extended=p.modules.some(m=>catalog[m.type].emit)
  const sharedSD=p.modules.some(m=>m.type==='microsd')
  const afterSPI=[],busSetup=[]
  const context={project:p,includes,globals,init,start,afterSPI,loop,once:new Set(),symbol,
    indexOfType:m=>p.modules.filter(o=>o.type===m.type).indexOf(m)}
  if(thermal||extended||p.buses.some(b=>b.kind==='i2c'))busSetup.push('Serial.begin(115200);')
  const lines=['// '+boards[p.board.id].name+' | PinLab',
    ...issues.map(i=>'// '+i.title+'. '+i.message)]
  for(const b of p.buses){
    if(b.kind==='spi'){
      includes.add('SPI')
      busSetup.push(`SPI.begin(${b.lines.SCK}, ${b.lines.MISO??-1}, ${b.lines.MOSI}, -1);`)
    }else if(b.kind==='i2c'){
      includes.add('Wire')
      const begin=`Wire.begin(${b.lines.SDA}, ${b.lines.SCL}, 100000)`
      if(extended)busSetup.push(`const bool pinlab_wireOK = ${begin};`,'if (!pinlab_wireOK) Serial.println("I2C error");')
      else busSetup.push(`if (!${begin}) { Serial.println("I2C error"); return; }`)
    }
  }
  // User-supplied display names never enter the generated program.
  let scan=false
  for(const m of p.modules){
    const name=symbol(m)
    const {params:a,pins:g}=m
    const constant=(key,n)=>globals.push(`constexpr int ${name}_${key} = ${n};`)
    const profile=catalog[m.type]
    if(profile.emit){
      for(const [key,pin] of Object.entries(g))if(Number.isInteger(pin))constant(profile.spec?profile.labels[key]??key:key,pin)
      profile.emit(context,m,name)
      continue
    }
    switch(m.type){
      case 'dht22':
        includes.add('DHT')
        constant('DATA',g.DATA)
        globals.push(`DHT ${name}(${name}_DATA, DHT22);`)
        init.push(`${name}.begin();`)
        sensors.push(name)
        break
      case 'buzzer':
        constant('SIG',g.SIG)
        init.push(`pinMode(${name}_SIG, OUTPUT);`,`digitalWrite(${name}_SIG, LOW);`)
        outputs.push(name+'_SIG')
        break
      case 'led':
        constant('OUT',g.OUT)
        init.push(`pinMode(${name}_OUT, OUTPUT);`,`digitalWrite(${name}_OUT, LOW);`)
        leds.push(name+'_OUT')
        break
      case 'button':
        constant('IN',g.IN)
        init.push(`pinMode(${name}_IN, INPUT_PULLUP);`)
        buttons.push(name+'_IN')
        break
      case 'st7789':
        displays.push({name,oled:false})
        includes.add('Adafruit_GFX');includes.add('Adafruit_ST7789')
        for(const k of ['DC','RES','CS'])constant(k,Number.isInteger(g[k])?g[k]:-1)
        globals.push(`Adafruit_ST7789 ${name}(&SPI, ${name}_CS, ${name}_DC, ${name}_RES);`)
        if(Number.isInteger(g.CS))init.push(`pinMode(${name}_CS, OUTPUT);`,`digitalWrite(${name}_CS, HIGH);`)
        if(sharedSD)start.push('if (pinlab_sdOK) {')
        start.push(`${name}.init(240, 240, SPI_MODE${a.mode});`,`${name}.setRotation(0);`)
        if(Number.isInteger(g.BLK)){
          constant('BLK',g.BLK)
          start.push(`pinMode(${name}_BLK, OUTPUT);`,`digitalWrite(${name}_BLK, ${a.polarity});`)
        }
        start.push(`${name}.fillScreen(ST77XX_BLACK);`,`${name}.setTextColor(ST77XX_CYAN);`,
          `${name}.setTextSize(3);`,`${name}.setCursor(66, 107);`,`${name}.print("PinLab");`)
        if(thermal)start.push(`${name}_ready = true;`)
        if(sharedSD)start.push('}')
        break
      case 'ssd1306':
        displays.push({name,oled:true,height:a.height})
        includes.add('Adafruit_GFX'); includes.add('Adafruit_SSD1306')
        globals.push(`Adafruit_SSD1306 ${name}(128, ${a.height}, &Wire, -1, 100000UL, 100000UL);`)
        start.push(`if (${extended?'pinlab_wireOK && ':''}${name}.begin(SSD1306_SWITCHCAPVCC, ${addrHex(a.address)}, false, false)) {`,
          ...(thermal?[`  ${name}_ready = true;`]:[]),
          `  ${name}.clearDisplay();`,`  ${name}.setTextColor(SSD1306_WHITE);`,`  ${name}.setTextSize(2);`,
          `  ${name}.setCursor(28, ${a.height===32?8:24});`,`  ${name}.print("${p.modules.filter(d=>d.type==='ssd1306').length>1?addrHex(a.address):'PinLab'}");`,`  ${name}.display();`,
          `} else Serial.println("OLED ${addrHex(a.address)} error");`)
        break
      case 'i2c-scan': scan=true; break
      default:throw Error('Chưa hỗ trợ sinh mã cho module này')
    }
  }
  if(scan)start.push((extended?'if (pinlab_wireOK) ':'')+'for (int a=8; a<=119; ++a) {','  Wire.beginTransmission(a);',
    '  if (Wire.endTransmission()==0) Serial.printf("I2C 0x%02X\\n", a);','}')
  for(const name of buttons)loop.push(`const bool ${name}_pressed = digitalRead(${name}) == LOW;`)
  for(const [index,name] of leds.entries()){
    const value=buttons.length?buttons[index%buttons.length]+'_pressed':'(millis() / 500UL) % 2'
    loop.push(`digitalWrite(${name}, ${value} ? HIGH : LOW);`)
  }
  if(thermal)addThermometer({globals,loop,sensors,outputs,buttons,displays})
  else if(outputs.length){
    const on=buttons.length?buttons.map(n=>n+'_pressed').join(' || '):'false'
    for(const name of outputs)loop.push(`digitalWrite(${name}, ${on} ? HIGH : LOW);`)
    loop.push('delay(20);')
  }
  return [...lines,...[...includes].map(lib=>'#include <'+lib+'.h>'),'',...globals,'',
    'void setup() {',...[...init,...busSetup,...afterSPI,...start].map(s=>'  '+s),'}','','void loop() {',...loop.map(s=>'  '+s),'}',''].join('\n')
}
