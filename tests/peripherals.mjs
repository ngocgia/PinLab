import {test} from 'node:test'
import assert from 'node:assert/strict'
import {kit,fieldKit,radioKit,audioKit} from '../dist/core/examples.mjs'
import {generate} from '../dist/core/generate.mjs'
import {lab} from './lab.mjs'
import {decodeRMC,sentence} from '../dist/sim/nmea.mjs'
import {extensions} from '../dist/modules/index.mjs'
import {catalog} from '../dist/core/catalog.mjs'
import {extraSamples} from '../dist/ui/peripheral-panel.mjs'

const make=(...types)=>kit('s3','Test',types)
const events=(s,m)=>s.events('device',m.id).map(e=>e[2])
const status=(s,m)=>events(s,m).at(-1)
const serial=s=>s.events('serial').map(e=>e[2]).join('')
const ok=s=>assert(!s.last.error,s.last.error?.message)
const initial=(p,i,v)=>[[p.modules[i].id,v]]
const example=(p,name)=>{const samples=new Map();extraSamples(p,generate(p).ino,samples);return samples.get(name)[1]()}
for(const board of ['s3','c3']){
  test(board+' · GPS + microSD + DS3231, chỉnh mã và tạm dừng qua ngày nhuận',()=>{
    const p=fieldKit(board),[gps,sd,rtc]=p.modules
    const code=generate(p).ino.replace('GPS %.6f','TEST %.6f')
    const s=lab(p,code)
    s.until(1010);ok(s)
    assert.match(serial(s),/TEST 10.750000, 106.700000/)
    assert.match(status(s,sd),/4096 KiB/)
    assert.match(serial(s),/RTC 2028-02-28 23:59:59/)
    s.pipe.post('pause')
    const at=s.last.ms
    s.until(6000);assert.equal(s.last.ms,at)
    s.input(gps.id,{fix:false});s.pipe.post('resume');s.until(2100)
    assert.match(status(s,gps),/Chưa định vị/)
    assert.equal(status(s,rtc),'2028-02-29 00:00:00')
    s.input(gps.id,{fix:true,corrupt:true});s.until(3100)
    assert.match(status(s,gps),/checksum/)
    s.input(gps.id,{corrupt:false,longitude:-120,latitude:-34});s.until(4100)
    assert.match(serial(s),/TEST -34.000000, -120.000000/)
    s.input(sd.id,{removed:true});s.until(4150)
    assert.match(status(s,sd),/Đã tháo/)
    assert.match(lab(p,code.replace('9600, SERIAL','4800, SERIAL')).last.error.message,/Baud/)
  })
  test(board+' · mỗi thẻ ảo cô lập, ghi, đọc, tháo thẻ, đầy bộ nhớ và giới hạn đường dẫn',()=>{
    const p=kit(board,'Thẻ',['microsd']),m=p.modules[0]
    const code=example(p,'log'),s=lab(p,code)
    ok(s);assert.match(serial(s),/PinLab\r\n/);assert.match(status(s,m),/8 B/)
    const again=lab(p)
    assert.match(status(again,m),/0 tệp/)
    assert.match(lab(p,code,initial(p,0,{removed:true})).last.error.message,/Thẻ/)
    const large=code.replace('outFile.println("PinLab")','outFile.println("'+'a'.repeat(1024)+'")')
    assert.match(lab(p,large,initial(p,0,{capacity:1})).last.error.message,/đầy/)
    assert.match(lab(p,code.replaceAll('/pinlab-demo.txt','../bad')).last.error.message,/đường dẫn/)
    assert.match(lab(p,code.replace('SD.begin(pl_microsd1_CS','SD.begin(99')).last.error.message,/CS thẻ/)
    const q=kit(board,'SPI',['st7789','microsd'])
    assert.match(lab(q).last.error.message,/CS riêng/)
    q.modules[0].pins.CS=board==='s3'?15:5
    const shared=lab(q,example(q,'log'));ok(shared)
    assert.match(serial(shared),/PinLab/);assert(shared.events('draw',q.modules[0].id).length)
  })
}
test('NMEA RMC · kiểm tra ví dụ độc lập, bán cầu và checksum',()=>{
  const known=decodeRMC('$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A')
  assert(Math.abs(known.latitude-48.1173)<.00001)
  assert(Math.abs(known.longitude-11.516667)<.00001)
  const fix={latitude:-90,longitude:-180,fix:true}
  assert.deepEqual(decodeRMC(sentence(fix,0)),{latitude:-90,longitude:-180})
  assert.match(decodeRMC(sentence({...fix,corrupt:true},0)).error,/checksum/)
})
for(const type of ['ds3231','ds1307'])test(type+' · mất nguồn, I2C không phản hồi, chạy lại cùng mốc',()=>{
  const p=make(type)
  assert.match(serial(lab(p,undefined,initial(p,0,{lost:true}))),/invalid/)
  assert.match(serial(lab(p,undefined,initial(p,0,{offline:true}))),/missing/)
  const replay=()=>{const sim=lab(p,undefined,initial(p,0,{epoch:Date.UTC(2025,11,31,23,59,59)}));sim.until(1000);return serial(sim)}
  assert.equal(replay(),replay());assert.match(replay(),/2026-01-01 00:00:00/)
  const sim=lab(p);sim.input(p.modules[0].id,{offline:true});sim.until(1100)
  assert.match(sim.last.error.message,/không phản hồi/)
})
test('SG90 · hai servo, hai đầu khoảng, ngắt và ngoài khoảng',()=>{
  const p=make('sg90','sg90'),[a,b]=p.modules
  b.params.pulse=1500
  const s=lab(p)
  ok(s);assert.match(status(s,a),/ngắt/);assert.match(status(s,b),/90°/)
  s.input(a.id,{angle:180});s.input(b.id,{angle:0});s.until(100)
  assert.equal(status(s,a),'Lệnh thử · 180°');assert.equal(status(s,b),'Lệnh thử · 0°')
  s.input(b.id,{angle:181});assert.match(s.last.error.message,/ngoài khoảng/)
  const code=generate(p).ino.replace('1500;','2500;')
  assert.match(lab(p,code).last.error.message,/Xung ngoài/)
})
test('A4988 · đếm cạnh lên STEP theo DIR, khóa EN và xung thử theo thời gian ảo',()=>{
  const p=make('a4988'),m=p.modules[0]
  const code=generate(p).ino.replace('void loop() {','void loop() {\n'+
    '  digitalWrite(pl_a49881_EN, LOW); digitalWrite(pl_a49881_DIR,HIGH); pl_a49881_pulse();\n'+
    '  if(millis()>50) { digitalWrite(pl_a49881_DIR,LOW); pl_a49881_pulse(); }\n'+
    '  digitalWrite(pl_a49881_EN,HIGH); pl_a49881_pulse();')
  const s=lab(p,code);s.until(100);ok(s)
  const locked=()=>events(s,m).filter(v=>v.startsWith('Đã khóa EN'))
  const steps=locked().at(-1);assert.match(steps,/khóa EN · [1-9]\d* bước/)
  const count=locked().length
  s.until(200)
  assert(locked().length>count)
  assert(locked().slice(count).every(v=>v===steps))
  assert(events(s,m).some(v=>v.startsWith('DIR 0')))
  const v=lab(p,undefined,initial(p,0,{stepRate:10}))
  v.until(1000);assert.match(status(v,m),/10 bước/)
  v.input(m.id,{reverse:true});v.until(2050);assert.match(status(v,m),/0 bước/)
  v.input(m.id,{stepRate:0});v.until(3050);assert.match(status(v,m),/khóa EN/)
})
test('I2S · tắt, im lặng, hai nguồn thử độc lập, định dạng sai và thiếu kênh',()=>{
  const p=audioKit(),[mic,amp]=p.modules,code=generate(p).ino
  const s=lab(p,code.replace('void loop() {','void loop() { i2s_start(I2S_NUM_0);'))
  ok(s);assert.match(status(s,mic),/Im lặng/)
  s.input(mic.id,{tone:true,level:80});s.until(90);assert.match(status(s,mic),/80%/);assert.match(status(s,amp),/Im lặng/)
  s.input(amp.id,{tone:true,level:25});s.until(200);assert.match(status(s,amp),/25%/)
  assert.match(lab(p,code.replace('32BIT','16BIT')).last.error.message,/khác mẫu/)
  assert.match(lab(make('inmp441','inmp441')).last.error.message,/I2S_RX/)
  assert.match(lab(make('max98357a')).events('device')[0][2],/I2S dừng/)
})
test('Wi-Fi + BLE · quảng bá, đọc, từ chối, timeout và nối lại',()=>{
  const p=radioKit(),[wifi,ble]=p.modules,code=example(p,'station')
  const s=lab(p,code)
  s.until(600);ok(s);assert.match(serial(s),/Wi-Fi OK/)
  assert.match(status(s,wifi),/192.0.2.1/)
  assert.equal(status(s,ble),'Ngừng quảng bá')
  s.input(ble.id,{advertise:true,client:true});s.input(wifi.id,{offline:true});s.until(750)
  assert.match(status(s,ble),/GATT · PinLab/);assert.match(status(s,wifi),/mất mạng/)
  s.input(wifi.id,{offline:false});s.until(1500);assert.match(status(s,wifi),/Gói mẫu/)
  const denied=lab(p,code,initial(p,0,{denied:true}))
  assert.equal(status(denied,wifi),'Bị từ chối')
  denied.until(15200);assert.match(serial(denied),/Wi-Fi timeout/)
  assert.match(lab(p,code.replace('WiFi.persistent','WiFi.forbidden')).last.error.message,/chưa.*hỗ trợ/)
})

test('Mọi cặp có module mở rộng trên cả hai bo · chạy 1,1 s hoặc chặn trước khi chạy',()=>{
  let runs=0,blocked=0
  for(const board of ['s3','c3'])for(const a of Object.keys(extensions))for(const b of Object.keys(catalog)){
    if(!catalog[a].simulation||!catalog[b].simulation)continue
    const p=kit(board,'QA',[a,b]),{ino,issues}=generate(p)
    if(!ino){
      assert(issues.some(i=>i.level==='error'))
      blocked++;continue
    }
    const sim=lab(p,ino)
    sim.until(1100)
    assert(!sim.last.error,[board,a,b,sim.last.error?.message].join(' '))
    runs++
  }
  assert(runs>=318&&blocked>=22)
})
