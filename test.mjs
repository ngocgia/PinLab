import {test} from 'node:test'
import assert from 'node:assert/strict'
import {boards,check,suggest,preset,ini,sketch,gpio,pinInfo,activeWires} from './web/model.mjs'
import {circuit} from './web/diagram.mjs'
import {landscape,patternCode} from './web/pattern.mjs'

test('Mẫu SPI_MODE3 và cấu hình tránh UART0',()=>{
  const a=preset(),b=suggest(a)
  assert.deepEqual(a.pins,{GND:'GND',VCC:'3V3',SCL:42,SDA:41,RES:44,DC:43,BLK:'omit',CS:'omit'})
  assert.match(sketch(a),/tft.init\(240, 240, SPI_MODE3\);/)
  assert.match(sketch(a),/TFT_CS\s+= -1;/)
  assert.equal(activeWires(a).length,6)
  assert.deepEqual(check(a).map(i=>i.type),['uart'])
  assert.deepEqual(b.pins,{...a.pins,RES:16,DC:17})
  assert.equal(check(b).length,0)
  assert.match(ini(a),/flash_size = 16MB[\s\S]+qio_opi[\s\S]+BOARD_HAS_PSRAM/)
  assert.match(ini(a),/adafruit\/Adafruit ST7735 and ST7789 Library/)
  a.pins.SDA=42
  assert.match(check(a)[0].title,/Trùng GPIO 42/)
  assert.equal(sketch(a),'')
})
test('Sơ đồ tham chiếu, USB, bộ nhớ và các bản LED',()=>{
  assert.deepEqual(boards.s3.headers.map(g=>g.length),[22,22])
  assert.deepEqual(boards.c3.headers.map(g=>g.length),[8,8])
  assert.deepEqual(gpio('c3'),[0,1,2,3,4,5,6,7,8,9,10,20,21])
  for(const pin of [19,20,35,36,37,45])assert.equal(pinInfo('s3',pin)[0],'error')
  for(const pin of [0,3,38,43,44,46,48])assert.equal(pinInfo('s3',pin)[0],'warn')
  for(const pin of [2,8,9,20,21])assert.equal(pinInfo('c3',pin)[0],'warn')
  for(const pin of [11,12,17,18,19,42])assert.equal(pinInfo('c3',pin)[0],'error')
  for(const [v,p,q] of [['v11',38,48],['v10',48,38]]){
    assert.equal(pinInfo('s3',p,v)[0],'warn')
    assert.equal(pinInfo('s3',q,v)[0],'ok')
  }
})
for(const b of Object.keys(boards))for(const type of ['spi','i2c']){
  test('Kiểm tra từng chân và sửa xung đột '+b+' '+type,()=>{
    const p=preset(b,type)
    for(const key of Object.keys(p.pins).slice(2)) for(const pin of [...gpio(b),99,'none']){
      const c={...p,pins:{...p.pins,[key]:pin}}
      const flags=check(c)
      if(flags.some(i=>i.level==='error'))assert.equal(sketch(c),'')
      const result=suggest(c)
      assert.deepEqual(check(result),[])
      assert.ok(sketch(result))
      const numbers=Object.values(result.pins).filter(Number.isInteger)
      assert.equal(new Set(numbers).size,numbers.length)
      for(const n of numbers)assert.ok(gpio(b).includes(n))
      if(pin===99)assert.ok(flags.some(i=>i.type==='absent'))
    }
    for(const compact of [false,true]){
      const svg=circuit(p,'',check(p),compact)
      assert.doesNotMatch(svg,/NaN|undefined/)
      assert.equal((svg.match(/data-line=/g)||[]).length,type==='spi'?7:4)
    }
    if(type==='i2c'){
      assert.match(sketch(p),/Wire.begin\(PIN_SDA, PIN_SCL, 100000\)/)
      assert.doesNotMatch(ini(p),/Adafruit/)
      if(b==='c3'){
        assert.match(sketch(p),/PIN_SDA = 0;/)
        assert.match(ini(p),/esp32-c3-devkitm-1/)
      }else{
        const q=preset(b,type);q.pins.SCL=43
        assert.equal(sketch(q),'')
      }
      for(const h of [32,64]) for(const address of ['0x3C','0x3D']){
        const q={...p,driver:'oled'+h,address}
        assert.ok(sketch(q).includes('oled(128, '+h))
        assert.ok(sketch(q).includes('OLED_ADDR = '+address))
        assert.match(ini(q),/adafruit\/Adafruit SSD1306/)
      }
    }else{
      const q={...p,pins:{...p.pins,BLK:4,CS:10},polarity:'LOW',mode:0}
      assert.equal(activeWires(q).length,8)
      assert.match(sketch(q),/TFT_CS\s+= 10;[\s\S]*SPI_MODE0[\s\S]*digitalWrite\(TFT_BL, LOW\)/)
      q.pins.CS='gnd'
      assert.match(sketch(q),/TFT_CS\s+= -1;/)
    }
  })
}
test('Giải nén từng điểm ảnh trong hình RGB565 xuất cho Arduino',()=>{
  const image=landscape(),data=patternCode(image)
  let at=0
  for(const m of data.matchAll(/(\d+),0x([a-f0-9]{4})/g)){
    const n=Number(m[1])
    assert.ok(at%240+n<=240)
    for(let i=0;i<n;i++)assert.equal(image[at++],parseInt(m[2],16))
  }
  assert.equal(at,240*240)
})

import {simulate} from './web/runtime.mjs'
import {examples} from './web/studio.mjs'
function run(code,cfg=preset(),limit=12,address=Number(cfg.address)){
  const out=[]
  let time=0
  const iterator=simulate(code,cfg,(...event)=>out.push(event),()=>time,address)
  for(let i=0;i<limit;i++){
    const result=iterator.next()
    if(result.done)break
    time+=Math.max(0,result.value)
  }
  return out
}
test('Mọi ví dụ trên cả hai bo đều có thể chạy',()=>{
  for(const board of ['s3','c3'])for(const scenario of ['spi','wire','oled32','oled64']){
    const cfg=preset(board,scenario==='spi'?'spi':'i2c')
    if(scenario!=='spi')cfg.driver=scenario
    for(const [name,[,source]] of examples(cfg)){
      const events=run(source(),cfg)
      if(name==='picture'){
        const rows=events.filter(x=>x[1]==='drawRGBBitmap')
        assert.equal(rows.length,240)
        assert.deepEqual(rows.flatMap(row=>row[4]),[...landscape()])
      }
      if(name==='ball')assert.ok(events.filter(x=>x[1]==='fillCircle').length>=9)
      if(name==='oled')assert.ok(events.some(x=>x[1]==='display'))
      if(name==='bars')assert.equal(events.filter(x=>x[1]==='fillRect').length,8)
      if(name==='gpio')assert.deepEqual(events.filter(x=>x[0]==='pin').slice(0,4).map(x=>x[2]),[0,1,0,1])
    }
  }
})
test('Chương trình người dùng, hàm tự tạo, millis, biến và vòng lặp',()=>{
  const out=run('#define N 10\nint sum(int n){ int s=0; for(int i=0;i<=n;i++) s+=i;return s;}\nvoid setup(){Serial.println(sum(N));} void loop(){delay(20); Serial.println(millis());}',preset(),5)
  assert.deepEqual(out,[['serial','55\n'],['serial','20\n'],['serial','40\n']])
  assert.deepEqual(run('void setup(){int n=0;while(n<5){n++;if(n==3)continue;Serial.print(n);}}void loop(){}').map(x=>x[1]),['1','2','4','5'])
})
test('Dữ liệu màn hình thay đổi theo mã và GPIO phải khớp sơ đồ',()=>{
  const text=sketch(preset()).replace('ST77XX_CYAN','ST77XX_RED').replace('print("PinLab")','print("Xin chao")')
  const events=run(text)
  assert.ok(events.some(x=>x[1]==='setTextColor'&&x[2]===0xf800))
  assert.ok(events.some(x=>x[1]==='print'&&x[2]==='Xin chao'))
  assert.throws(()=>run(text.replace('= 42;','= 5;')),/SCL/)
})
test('Quét bus ảo có thiết bị và bus trống',()=>{
  const cfg=preset('c3','i2c')
  assert.equal(run(sketch(cfg),cfg,5,0x27).at(-1)[1],'I2C: 0x27\n')
  assert.match(run(sketch(cfg),cfg,5,-1).at(-1)[1],/Khong co thiet bi/)
})
test('Giới hạn thực thi, kiểm tra dòng lỗi và hàm ngoài phạm vi',()=>{
  assert.throws(()=>run('void setup(){\nSerial.println(12)\n}\nvoid loop(){}'),e=>e.line===2&&e.message.includes(';'))
  assert.throws(()=>run('void setup(){int n[2]; n[2]=2;}void loop(){}'),/mảng/)
  assert.throws(()=>run('void setup(){digitalWrite(35,HIGH);}void loop(){}'),/PSRAM/)
  assert.throws(()=>run('void setup(){fetch("test");}void loop(){}'),/chưa hỗ trợ/)
  assert.throws(()=>run('void setup(){while(1){}}void loop(){}'),/Quá nhiều lệnh/)
})

import './tests/legacy.mjs'
import './tests/project.mjs'
import './tests/simulation.mjs'
import './tests/extensions.mjs'

import './tests/library.mjs'
import './tests/peripherals.mjs'
import './tests/firmware/session.mjs'
import './tests/firmware/import.mjs'
import './tests/firmware/workbench.mjs'

import './tests/firmware/scope.mjs'
import './tests/firmware/display.mjs'
