import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {definition,parseLibrary,encodeLibrary,localShelf,typeKey} from '../dist/core/personal.mjs'
import {extract,readDraft,onDevice,requestFor} from '../dist/core/datasheet.mjs'
import {registerPersonal,terminal,isSimulatable} from '../dist/core/catalog.mjs'
import {generate} from '../dist/core/generate.mjs'
import {addModule,exportJSON,readProject,setPin,removeModule} from '../dist/core/project.mjs'
import {kit} from '../dist/core/examples.mjs'
import {wiring,layout} from '../dist/ui/wiring.mjs'
import {validate} from '../dist/core/validate.mjs'
const spec={name:'Tiếp điểm',bus:'gpio',address:null,baud:null,miso:false,power:'passive',signals:[{label:'IN',mode:'pullup'}],source:'Nguồn mẫu',note:''}
const defs=[spec,{...spec,name:'SPI thử',bus:'spi',power:'external',miso:true,signals:[{label:'IRQ',mode:'in'}]},
  {...spec,name:'I2C thử',bus:'i2c',power:'3V3',address:104,signals:[]},
  {...spec,name:'UART thử',bus:'uart',power:'external',baud:9600,signals:[]}]
for(const d of defs)test('Khởi tạo và phục hồi hồ sơ '+d.bus,()=>{
  for(const board of ['s3','c3']){
    const type=registerPersonal(d),p=kit(board,'Hồ sơ',[type])
    layout(p)
    assert.equal(type,typeKey(d))
    assert.equal(isSimulatable(p),false)
    assert.deepEqual(readProject(exportJSON(p)),p)
    const {ino,ini,issues}=generate(p)
    assert(!issues.some(i=>i.level==='error'))
    assert.match(ino,({gpio:/pinMode\(pl_custom1_IN, INPUT_PULLUP\)/,i2c:/_ADDR = 0x68;/,spi:/_CS, HIGH\)/,uart:/Serial1.begin\(9600, SERIAL_8N1/})[d.bus])
    assert.match(ini,/framework = arduino/)
    assert.doesNotMatch(wiring(p,p.modules[0].id,issues),/NaN|undefined/)
    if(d.signals.length)assert.equal(terminal(p.modules[0],'P0'),d.signals[0].label)
  }
})
test('JSON dự án tự mở được trên máy chưa có thư viện',()=>{
  const p=kit('s3','Test',defs.map(d=>registerPersonal(d)))
  const other=spawnSync(process.execPath,['--input-type=module','-e',
    'import {readProject} from "./dist/core/project.mjs";import {generate} from "./dist/core/generate.mjs";import {readFileSync} from "node:fs";process.stdout.write(generate(readProject(readFileSync(0,"utf8"))).ino)'],
  {input:exportJSON(p),encoding:'utf8',cwd:new URL('../',import.meta.url)})
  assert.equal(other.status,0,other.stderr)
  assert(other.stdout.includes('INPUT_PULLUP'));assert.equal(other.stdout,generate(p).ino)
})
test('Chặn chèn mã, sửa trường, tên trùng, bus mơ hồ và sai địa chỉ',()=>{
  assert.deepEqual(parseLibrary(encodeLibrary(defs)),defs)
  for(const bad of [{emit:"evil()"},{name:'<script>'},{power:'5V'},{signals:[]},{bus:'unknown'},{signals:[{label:'GND',mode:'out'}]},
    {signals:[{label:'OUT',mode:'x'}]},{signals:[{label:'IN);',mode:'in'}]},{signals:[...spec.signals,...spec.signals]},
    {address:100},{bus:'i2c',address:120},{bus:'i2c',address:7},{bus:'uart',baud:0},{miso:true},{source:''}]){
    assert.throws(()=>definition({...spec,...bad}))
  }
  assert.throws(()=>encodeLibrary([spec,spec]))
  assert.throws(()=>parseLibrary(encodeLibrary(defs).replace('"version": 1','"version": 99')))
  assert.throws(()=>parseLibrary(' '.repeat(300000)))
  assert.throws(()=>parseLibrary(encodeLibrary(defs).replace('"signals":','"__proto__":')))
  assert.throws(()=>encodeLibrary(Array(65).fill(spec)))
  const p=kit('c3','Test',[registerPersonal(spec)])
  p.modules[0].spec.signals[0].mode='out'
  assert.throws(()=>exportJSON(p))
  delete p.modules[0].spec
  assert.throws(()=>exportJSON(p))
  const q=kit('s3','Test',['gps'])
  q.modules[0].spec=spec
  assert.throws(()=>exportJSON(q))
})
test('Xóa, sửa trên máy không tác động bản đã lắp. Chặn ghi đè từ thẻ khác',()=>{
  let value=null
  const memory={getItem(){return value},setItem(_,v){value=v}}
  const a=localShelf(memory),b=localShelf(memory)
  a.write([spec])
  const p=kit('c3','QA',[registerPersonal(a.read()[0])])
  assert.throws(()=>b.write([]),/thẻ khác/)
  a.write([{...spec,name:'Bản khác'}]);a.write([])
  assert.deepEqual(a.read(),[])
  assert.deepEqual(readProject(exportJSON(p)).modules[0].spec,spec)
  assert.match(generate(p).ino,/INPUT_PULLUP/)
})
test('Hồ sơ cá nhân kiểm tra địa chỉ, UART, GPIO và vòng đời MISO',()=>{
  for(const [index,other,error] of [[2,'ds3231','I2C_ADDRESS_CONFLICT'],[3,'gps','RESOURCE_EXHAUSTED'],[1,'st7789','SPI_EXCLUSIVE']]){
    const p=kit('s3','Test',[other,registerPersonal(defs[index])])
    assert(validate(p).some(x=>x.code===error))
    assert.equal(generate(p).ino,'')
    if(index===1){
      assert(Number.isInteger(p.buses[0].lines.MISO));removeModule(p,p.modules[1].id)
      assert.equal(p.buses[0].lines.MISO,undefined)
    }
  }
  const p=kit('s3','Test',['led'])
  const m=addModule(p,registerPersonal(spec))
  setPin(p,m,'P0',p.modules[0].pins.OUT)
  assert(validate(p).some(x=>x.code==='PIN_CONFLICT'))
})
test('Tách trích đoạn chưa rõ không gán nguồn, tín hiệu hoặc địa chỉ tùy ý',()=>{
  assert.throws(()=>requestFor(' '))
  assert.throws(()=>requestFor('a'.repeat(6001)))
  const d=extract('Model: TEST-ABC\nI2C address 0x4A')
  assert.equal(d.name,'TEST-ABC');assert.equal(d.address,74)
  assert.equal(d.power,'');assert.deepEqual(d.signals,[])
  assert.equal(extract('I2C address 0x4a or 0x4b').address,null)
  assert.equal(extract('UART or SPI').bus,'')
  assert.equal(extract('UART 9600 baud').baud,9600)
  assert.throws(()=>readDraft('{"missing":"voltage"}'),/voltage/)
  assert.throws(()=>readDraft(JSON.stringify({...spec,code:'unsafe'})))
})
test('AI trên máy · giả lập API sẵn sàng, từ chối, phản hồi sai và giải phóng phiên',async()=>{
  let destroyed=0,response=JSON.stringify(spec)
  const api={availability:async()=> 'available',create:async()=>({prompt:async s=>{assert(s.endsWith('ABC'));return response},destroy:()=>destroyed++})}
  assert.deepEqual(await onDevice('ABC',api),spec)
  response='{}'
  await assert.rejects(onDevice('ABC',api))
  assert.equal(destroyed,2)
  await assert.rejects(onDevice('ABC',{availability:async()=> 'downloadable'}),/chưa sẵn sàng/)
})
