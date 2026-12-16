import test from 'node:test'
import assert from 'node:assert/strict'
import {generate} from '../dist/core/generate.mjs'
import {channel,createEngine} from '../dist/sim/protocol.mjs'
import {thermometer,dualOled,buttonDemo} from '../dist/core/examples.mjs'
import {addModule,removeModule,fromLegacy,readProject} from '../dist/core/project.mjs'
import {defaultInputs,applyInput} from '../dist/core/inputs.mjs'
import {isSimulatable,hasSingleDisplay} from '../dist/core/catalog.mjs'
import {validate} from '../dist/core/validate.mjs'
import {simulateProject} from '../dist/runtime.mjs'
import {preset} from '../dist/model.mjs'
import {wiring,layout} from '../dist/ui/wiring.mjs'

// Deterministic virtual timers exercise the same generator, engine and transport as worker.mjs.
function lab(project,text=generate(project).ino,initial=[]){
  let time=0,task
  const frames=[]
  const scheduler={
    set(fn,ms){assert(!task,'Không được có hai hẹn giờ');task={fn,at:time+ms};return task},
    clear(t){if(task===t)task=null}
  }
  const engine=createEngine(f=>frames.push(f),scheduler)
  const pipe=channel('test',m=>engine.receive(m))
  const all=()=>frames.flatMap(f=>f.list)
  const sim={
    engine,pipe,frames,all,
    next(){assert(task,'Không còn lượt chạy');const {fn,at}=task;task=null;time=at;fn()},
    until(ms){
      for(let i=0;task&&task.at<=ms;i++){
        if(i>10000)throw Error('Quá nhiều lượt hẹn giờ')
        this.next()
      }
    },
    input(moduleId,values,atMs){pipe.post('input',{moduleId,values,atMs})},
    get last(){return frames.at(-1)},
    get pending(){return !!task},
    events(kind,id){return all().filter(e=>e[0]===kind&&(id==null||e[1]===id))},
    prints(id){return this.events('draw',id).filter(e=>e[2]==='print').map(e=>e[3])},
    level(id){return this.events('pin',id).at(-1)?.[3]}
  }
  pipe.post('start',{project,text,initial})
  return sim
}
function code(project,source){
  return lab(project,'void setup(){'+source+'} void loop(){}')
}
for(const board of ['s3','c3']){
  test(board+' · Kịch bản H · cảm biến, ngưỡng, còi, tắt tiếng và phục hồi',()=>{
    const p=thermometer(board),m=p.modules[0],sensor=p.modules[1],buzz=p.modules[2],button=p.modules[3]
    assert(isSimulatable(p))
    assert(!hasSingleDisplay(p))
    assert.deepEqual(validate(p),[])
    const g=generate(p)
    assert.match(g.ini,/adafruit\/DHT sensor library/)
    assert.match(g.ini,/Adafruit Unified Sensor/)
    assert.equal(g.ino.match(/Serial.begin/g).length,1)
    assert.deepEqual(readProject(JSON.stringify(p)),p)
    const sim=lab(p)
    assert.equal(sim.level(buzz.id),0)
    assert.equal(sim.prints(m.id).at(-1),'OK')
    sim.input(sensor.id,{temperatureC:35,humidity:71})
    sim.until(1999)
    assert.equal(sim.level(buzz.id),0)
    sim.until(2000)
    assert.equal(sim.level(buzz.id),1)
    assert.equal(sim.prints(m.id).at(-1),'HOT')
    assert.deepEqual(sim.events('sample').at(-1).slice(2),[35,71])
    sim.input(button.id,{pressed:true})
    sim.until(2070)
    assert.equal(sim.level(buzz.id),0)
    assert.equal(sim.prints(m.id).at(-1),'HOT / MUTE')
    sim.input(button.id,{pressed:false})
    sim.input(sensor.id,{temperatureC:28})
    sim.until(4000)
    assert.equal(sim.level(buzz.id),0)
    assert.equal(sim.prints(m.id).at(-1),'OK')
    sim.input(sensor.id,{temperatureC:30})
    sim.until(6000)
    assert.equal(sim.level(buzz.id),1)
    sim.input(sensor.id,{offline:true})
    sim.until(8000)
    assert.equal(sim.level(buzz.id),0)
    assert.equal(sim.prints(m.id).at(-1),'DHT ERROR')
    assert.match(sim.events('serial').at(-1)[2],/ERROR/)
    assert.deepEqual(sim.events('sample').at(-1).slice(2),[null,null])
    sim.input(sensor.id,{offline:false,temperatureC:23})
    sim.until(10000)
    assert.equal(sim.prints(m.id).at(-1),'OK')
    assert.equal(sim.events('baud').length,1)
    assert.equal(sim.last.error,undefined)
  })
  test(board+' · Đổi ngưỡng trong mã thực sự thay đổi đầu ra',()=>{
    const p=thermometer(board),id=p.modules[2].id
    const {ino}=generate(p)
    assert.equal(lab(p,ino.replace('LIMIT_C = 30.0','LIMIT_C = 23.0')).level(id),1)
    assert.equal(lab(p,ino).level(id),0)
  })
  test(board+' · Nút bấm không khởi động lại setup, LED độc lập',()=>{
    const p=buttonDemo(board),s=lab(p)
    const [display,a,b,button]=p.modules
    s.input(button.id,{pressed:true})
    s.until(30)
    assert.equal(s.level(a.id),1)
    assert.equal(s.level(b.id),1)
    s.input(button.id,{pressed:false})
    s.until(56)
    assert.equal(s.level(a.id),0)
    assert.equal(s.prints(display.id).length,1)
    const independent=lab(p,generate(p).ino.replace('digitalWrite(pl_led2_OUT, pl_button1_IN_pressed ? HIGH : LOW);','digitalWrite(pl_led2_OUT, HIGH);'))
    assert.equal(independent.level(a.id),0)
    assert.equal(independent.level(b.id),1)
  })
  test(board+' · Kịch bản G · hai OLED tách ảnh, quét lại sau khi xóa',()=>{
    const p=dualOled(board)
    const [a,b]=p.modules
    addModule(p,'i2c-scan')
    const both=lab(p)
    assert.deepEqual(both.prints(a.id),['0x3C'])
    assert.deepEqual(both.prints(b.id),['0x3D'])
    assert.deepEqual(both.events('serial').map(c=>c[2]),['I2C 0x3C\n','I2C 0x3D\n'])
    assert.equal(both.last.state,'done')
    removeModule(p,a.id)
    assert.deepEqual(lab(p).events('serial').map(c=>c[2]),['I2C 0x3D\n'])
    removeModule(p,b.id)
    const scan=lab(p)
    scan.until(1100)
    assert.match(scan.events('serial').at(-1)[2],/Khong co thiet bi/)
  })
}
test('SPI · chọn đúng CS cho hai TFT và chặn lỗi mode, DC ở đúng dòng',()=>{
  const p=fromLegacy(preset()),second=addModule(p,'st7789')
  p.modules[0].pins.CS=5
  second.pins.CS=6
  second.params.mode=0
  const {ino}=generate(p)
  const sim=lab(p,ino.replace('print("PinLab")','print("A")'))
  assert.deepEqual(sim.prints('tft1'),['A'])
  assert.deepEqual(sim.prints(second.id),['PinLab'])
  for(const [a,b,re] of [['SPI_MODE3','SPI_MODE0',/SPI_MODE/],['pl_tft1_DC = 43','pl_tft1_DC = 22',/DC/]]){
    const {error}=lab(p,ino.replace(a,b)).last
    assert.match(error.message,re)
    assert.equal(error.line,ino.split('\n').findIndex(s=>s.includes('pl_tft1.init'))+1)
  }
})
test('DHT22 · hai cảm biến có bộ nhớ và giá trị riêng',()=>{
  const p=thermometer()
  const other=addModule(p,'dht22')
  const sim=lab(p,undefined,[[other.id,{temperatureC:14,humidity:57}]])
  assert.deepEqual(sim.events('sample',other.id)[0].slice(2),[14,57])
  assert.equal(sim.events('sample',p.modules[1].id)[0][2],25)
  assert.equal(sim.events('sample').length,2)
  const bad=lab(p,'DHT d(98,DHT22);\nvoid setup(){d.begin();} void loop(){}')
  assert.equal(bad.last.error.line,2)
  assert.match(bad.last.error.message,/DHT22/)
})
test('Tạm dừng đóng băng thời gian, thứ tự sự kiện được giữ',()=>{
  const p=buttonDemo(),button=p.modules[3],led=p.modules[1]
  const s=lab(p)
  s.until(120)
  s.pipe.post('pause')
  const time=s.last.ms
  s.input(button.id,{pressed:true})
  s.input(button.id,{pressed:false})
  s.input(button.id,{pressed:true})
  s.engine.heartbeat()
  assert.equal(s.last.ms,time)
  assert(!s.pending)
  s.pipe.post('resume')
  s.until(152)
  assert.equal(s.level(led.id),1)
  s.pipe.post('stop')
  assert.equal(s.last.state,'stopped')
  assert(!s.pending)
})
test('Phiên cũ, gói trùng hoặc đến sai thứ tự không thể thay trạng thái',()=>{
  const p=buttonDemo(),s=lab(p)
  const change={op:'input',moduleId:p.modules[3].id,values:{pressed:true}}
  s.engine.receive({...change,runId:'older',seq:100})
  s.engine.receive({...change,runId:'test',seq:1})
  s.until(20)
  assert.equal(s.level(p.modules[1].id),0)
  s.pipe.post('stop')
  const fresh=channel('r2',m=>s.engine.receive(m))
  fresh.post('start',{text:generate(p).ino,project:p})
  assert.equal(fresh.accept(s.frames[0]),false)
  assert.equal(fresh.accept(s.last),true)
  assert.equal(fresh.accept(s.last),false)
  s.pipe.post('stop')
  assert(s.pending)
})
test('Chặn sai đích, sai loại, tràn hàng đợi và giới hạn khung, chạy lại sau lỗi',()=>{
  const p=buttonDemo()
  for(const [id,v] of [['missing',{pressed:true}],['led1',{pressed:true}],['button1',{pressed:1}],['button1',{unknown:true}]]){
    const s=lab(p);s.input(id,v);assert.equal(s.last.state,'error');assert(!s.pending)
  }
  const s=lab(p)
  s.pipe.post('pause')
  for(let i=0;i<513;i++)s.input('button1',{pressed:true})
  assert.match(s.last.error.message,/Quá nhiều sự kiện/)
  const overflow=code(p,'for(int i=0;i<9000;i++){Serial.println(i);}')
  assert.match(overflow.last.error.message,/Quá nhiều dữ liệu/)
  const bad=code(p,'while(true){}')
  assert.match(bad.last.error.message,/Quá nhiều lệnh/)
  const next=channel('back',e=>bad.engine.receive(e))
  next.post('start',{text:'void setup(){Serial.println(1);}void loop(){}',project:p})
  assert.equal(bad.last.state,'done')
})
test('Đồng hồ và thứ tự mẫu tái hiện chính xác sau khi chạy lại',()=>{
  function replay(){
    const p=thermometer(),s=lab(p)
    s.input(p.modules[1].id,{temperatureC:28},4200)
    s.input(p.modules[1].id,{temperatureC:35},1500)
    s.until(6300)
    return s.frames
  }
  const frames=replay()
  assert.deepEqual(frames,replay())
  assert.deepEqual(frames.flatMap(f=>f.list.filter(e=>e[0]==='sample').map(e=>[f.ms,e[2]])),[[0,25],[2000,35],[4000,35],[6000,28]])
})
test('Không nhận giá trị ngoài khoảng, tín hiệu sai hoặc dự án xung đột',()=>{
  const p=thermometer(),inputs=defaultInputs(p),id=p.modules[1].id
  for(const values of [{temperatureC:81},{temperatureC:NaN},{humidity:-1},{offline:7},{}]){
    assert.throws(()=>applyInput(inputs,id,values))
  }
  p.modules[1].pins.DATA=p.modules[2].pins.SIG
  assert.throws(()=>simulateProject('',p,()=>{}).next(),/Trùng GPIO/)
  assert.equal(generate(p).ino,'')
})
test('Sơ đồ DHT22 và còi có DATA, SIG, không tự suy diễn chân LED',()=>{
  const p=thermometer()
  layout(p)
  const svg=wiring(p,p.modules[1].id,[])
  assert.match(svg,/DHT22 · DATA · GPIO 12/)
  assert.match(svg,/Còi chủ động · SIG · GPIO 11/)
  assert.match(svg,/Nút nhấn · IN · GPIO 10/)
})

test('Timer mặc định giữ đúng ngữ cảnh của Web Worker khi chạy, tạm dừng và dừng',t=>{
  let scheduled,cleared=0
  t.mock.method(globalThis,'setTimeout',function(callback,ms){
    assert.equal(this===globalThis,true)
    scheduled=callback
    return 1
  })
  t.mock.method(globalThis,'clearTimeout',function(id){
    assert.equal(this===globalThis,true)
    assert.equal(id,1)
    scheduled=null
    cleared++
  })
  const frames=[],project=thermometer()
  const engine=createEngine(f=>frames.push(f))
  const pipe=channel('worker',m=>engine.receive(m))
  pipe.post('start',{text:generate(project).ino,project})
  assert.equal(frames.at(-1).state,'run')
  for(let i=0;i<12;i++)scheduled()
  assert(frames.at(-1).ms>0)
  pipe.post('pause')
  assert.equal(scheduled,null)
  pipe.post('resume')
  assert.equal(typeof scheduled,'function')
  pipe.post('stop')
  assert.equal(scheduled,null)
  assert.equal(cleared,2)
})

test('Mẫu C3 vẫn báo nhiệt khi Wire hoặc OLED không khởi tạo được',()=>{
  const p=thermometer('c3'),[oled,sensor,buzzer]=p.modules
  const {ino}=generate(p)
  const ok=lab(p)
  assert(ok.prints(oled.id).includes('25.0'))
  for(const failed of [ino.replace(/!Wire.begin\([^)]+\)/,'true'),ino.replace(/pl_oled1.begin\([^)]+\)/,'false')]){
    const s=lab(p,failed)
    s.input(sensor.id,{temperatureC:35})
    s.until(2000)
    assert.equal(s.last.error,undefined)
    assert.deepEqual(s.prints(oled.id),[])
    assert.equal(s.level(buzzer.id),1)
    assert.match(s.events('serial')[0][2],/error/)
  }
})

test('Mở lại JSON có mã người dùng chỉ hiển thị nháp đến khi bấm chạy',async()=>{
  const {onEditorOpen}=await import('../dist/studio.mjs')
  assert.equal(onEditorOpen(fromLegacy(preset())),'preview')
  for(const p of [fromLegacy(preset()),thermometer(),dualOled()]){
    p.code={source:'user',text:'void setup(){while(true){}}void loop(){}',baseHash:generate(p).baseHash}
    const reopened=readProject(JSON.stringify(p))
    assert.equal(onEditorOpen(reopened),'idle')
    assert.equal(onEditorOpen(reopened,true),'run')
  }
})
