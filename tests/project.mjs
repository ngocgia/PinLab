import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preset,ini,sketch} from '../dist/model.mjs'
import {asLegacy,fromLegacy,readProject,addModule,removeModule,changeBoard,assertProject,
  modulePins,setPin,endpoints,legacyKey,importFile,exportJSON} from '../dist/core/project.mjs'
import {isSimulatable,titleOf} from '../dist/core/catalog.mjs'
import {validate,resourceIssues,spiReadIssues,suggestPins,blocking} from '../dist/core/validate.mjs'
import {historyFor} from '../dist/core/history.mjs'
import {fork,projectStore,projectKey} from '../dist/core/storage.mjs'
import {generate,mergeLibraries} from '../dist/core/generate.mjs'
import {archive} from '../dist/core/archive.mjs'
import {wiring,layout} from '../dist/ui/wiring.mjs'

const fixture=name=>JSON.parse(readFileSync(new URL('../docs/pinlab/fixtures/'+name+'.json',import.meta.url),'utf8'))
const codes=p=>validate(p).map(i=>i.code)
const sample=()=>fromLegacy(preset())
const dual=()=>fixture('c3-two-oled')
function demo(){
  const p=sample()
  for(const t of ['led','led','button'])addModule(p,t)
  return p
}
test('Di chuyển nháp SPI theo dữ liệu đối chiếu, không sửa đầu vào',()=>{
  const old=fixture('legacy-s3'),original=structuredClone(old)
  const next=fromLegacy(old.cfg,old.revision,old.localStorage.value,()=> 'demo-s3')
  assert.deepEqual(next,fixture('s3-st7789'))
  assert.deepEqual(old,original)
  assert.deepEqual(codes(next),['UART'])
  assert.equal(generate(next).ino,sketch(old.cfg))
})
test('8 mẫu V1 qua V2 giữ mã Arduino, INI và GPIO0',()=>{
  for(const board of ['s3','c3'])for(const driver of ['spi','wire','oled64','oled32']){
    const c=preset(board,driver==='spi'?'spi':'i2c')
    if(driver!=='spi')c.driver=driver
    const p=fromLegacy(c)
    assert.deepEqual(asLegacy(p),c)
    assert.equal(generate(p).ino,sketch(c))
    assert.equal(generate(p).ini,ini(c))
    assert(isSimulatable(p))
  }
})
test('Giữ cực tính BLK, CS nối GND và địa chỉ dạng chuỗi',()=>{
  const c=preset()
  Object.assign(c.pins,{CS:'gnd',BLK:7})
  Object.assign(c,{mode:0,polarity:'LOW'})
  const next=fromLegacy(c,'v11')
  assert.deepEqual(asLegacy(next),c)
  assert.equal(next.board.revision,'v11')
  const oled={...preset('c3','i2c'),driver:'oled32',address:'61'}
  assert.equal(fromLegacy(oled).modules[0].params.address,61)
  assert.throws(()=>fromLegacy({...oled,address:'60oops'}))
})
test('Kiểm tra cấu trúc, tên, thứ tự tệp và giới hạn nhập',()=>{
  const valid=dual(),original=JSON.stringify(valid)
  for(const change of [
    p=>p.schemaVersion=3,p=>p.projectId='__proto__',p=>p.modules[1].id='oled1',p=>p.modules[0].busId='missing',
    p=>p.modules[0].params.address=128,p=>p.modules[1].type='toString',p=>p.modules[0].pins.GND=5,
    p=>p.modules[0].position.x=-9,p=>p.buses.push({...p.buses[0],id:'bus2'}),
    p=>p.modules[0].pins.VCC='5V',p=>p.modules[0].exec='unsafe',p=>p.code.text='surprise'
  ]){
    const bad=structuredClone(valid)
    change(bad)
    assert.throws(()=>readProject(JSON.stringify(bad)))
  }
  assert.throws(()=>readProject('{"__proto__":1}'))
  assert.throws(()=>readProject('{'))
  assert.throws(()=>readProject('a'.repeat(1048577)),/1 MB/)
  assert.deepEqual(readProject(original),valid)
})
test('Hai OLED dùng chung bus và đổi SDA cùng lúc',()=>{
  const p=dual()
  assert.deepEqual(codes(p),[])
  assert.equal(endpoints(p).length,2)
  setPin(p,p.modules[1],'SDA',3)
  assert.equal(modulePins(p,p.modules[0]).SDA,3)
  const {ino,ini}=generate(p)
  assert.equal(ino.match(/Wire\.begin\(/g).length,1)
  assert.equal(ini.match(/Adafruit SSD1306/g).length,1)
  assert.match(ino,/0x3C/)
  assert.match(ino,/0x3D/)
  setPin(p,p.modules[0],'SCL',3)
  assert.deepEqual(codes(p),['PIN_CONFLICT'])
})
test('Trùng địa chỉ I2C chặn xuất. Quét không giữ địa chỉ',()=>{
  const p=fixture('c3-address-conflict')
  assert.deepEqual(codes(p),['I2C_ADDRESS_CONFLICT'])
  assert.deepEqual(validate(p)[0].targets.map(t=>t.id),['oled1','oled2'])
  assert.equal(generate(p).ino,'')
  p.modules[1].params.address=61
  addModule(p,'i2c-scan')
  assert.deepEqual(codes(p),[])
  assert.match(generate(p).ino,/Wire.beginTransmission/)
})
test('SPI chỉ được chia sẻ khi từng CS được điều khiển riêng',()=>{
  const p=sample(),m=addModule(p,'st7789')
  for(const cs of ['gnd','omit']){
    p.modules[0].pins.CS=cs
    assert(codes(p).includes('SPI_EXCLUSIVE'))
  }
  m.pins.CS=5
  p.modules[0].pins.CS=5
  assert(codes(p).includes('PIN_CONFLICT'))
  m.pins.CS=6
  assert(!blocking(validate(p)))
  const {ino}=generate(p)
  assert.equal(ino.match(/SPI.begin\(/g).length,1)
  assert.equal(ino.match(/\.init\(240, 240, SPI_MODE3\)/g).length,2)
  m.pins.DC=p.modules[0].pins.DC
  assert(codes(p).includes('PIN_CONFLICT'))
  assert.equal(spiReadIssues(p.buses[0],[{type:'reader',id:'r'}],{reader:{requiresMiso:true}})[0].code,'SPI_MISO_REQUIRED')
})
test('UART của S3, USB, bộ nhớ, phiên bản và GPIO ngoài header',()=>{
  const p=sample()
  addModule(p,'ssd1306')
  assert(codes(p).includes('UART_BUSY'))
  for(const [n,expected] of [[20,'USB'],[35,'RAM'],[45,'STRAP'],[34,'ABSENT'],[38,'RGB']]){
    p.modules[0].pins.DC=n
    assert(codes(p).includes(expected))
  }
  p.board.revision='v10'
  assert(!codes(p).includes('RGB'))
  p.board.revision='v11'
  assert(codes(p).includes('RGB'))
  const lost=changeBoard(p,'c3')
  assert.equal(lost.length,4)
  assert.equal(p.board.revision,'unknown')
  assert(codes(p).includes('PIN_MISSING'))
})
test('Gợi ý chân là bản xem trước và tôn trọng khóa',()=>{
  const p=sample(),r=suggestPins(p)
  assert.equal(p.modules[0].pins.RES,44)
  assert.equal(r.project.modules[0].pins.RES,16)
  assert.equal(r.project.modules[0].pins.DC,17)
  assert.deepEqual(r.issues,[])
  p.locked=['tft1.RES']
  assert.equal(suggestPins(p).project.modules[0].pins.RES,44)
})
test('Hết GPIO an toàn của C3 không trả undefined',()=>{
  const p=dual()
  for(let n=0;n<11;n++)addModule(p,'led')
  const r=suggestPins(p)
  assert(r.unresolved.length>0)
  assertProject(r.project)
  assert(r.issues.some(i=>i.code==='PIN_MISSING'))
  assert(endpoints(r.project).every(e=>e.value!==undefined))
})
test('Chặn mức sai, chưa xác minh, thiếu driver và hết kênh',()=>{
  const cases=[{voltage:5},{voltage:null},{voltage:3.3,requiresDriver:true},
    {voltage:3.3,resources:{ADC:1,PWM:3,UART:2}}]
  assert.deepEqual(resourceIssues(cases,{PWM:2,UART:1}).map(i=>i.code),[
    'LEVEL_MISMATCH','UNVERIFIED_PROFILE','DRIVER_REQUIRED',...Array(3).fill('RESOURCE_EXHAUSTED')])
})
test('Hai LED và nút dùng biến riêng, kéo không thay đổi mã',()=>{
  const p=demo()
  assert.equal(titleOf(p,p.modules[1]),'LED #1')
  assert.equal(titleOf(p,p.modules[2]),'LED #2')
  const g=generate(p)
  assert.match(g.ino,/pl_led1_OUT/)
  assert.match(g.ino,/pl_led2_OUT/)
  assert.match(g.ino,/digitalRead\(pl_button1_IN\)/)
  assert.match(g.ino,/SPI_MODE3/)
  assert.equal(g.ino,g.cpp)
  assert(!isSimulatable(p))
  layout(p)
  p.modules[1].position.x+=35
  assert.deepEqual(generate(p),g)
  p.modules[1].pins.OUT=p.modules[2].pins.OUT
  assert.equal(generate(p).ino,'')
  assert.deepEqual(validate(p)[0].targets.map(t=>t.id),['led1','led2'])
})
test('Tên HTML chỉ hiển thị bằng chữ. SVG vẽ đúng cả OLED và GPIO0',()=>{
  const p=dual()
  p.modules[0].name='<img src=x>'
  const svg=wiring(p,'oled1',[])
  assert(!svg.includes('<img'))
  assert(svg.includes('&lt;img'))
  assert.equal(svg.match(/ · SDA · GPIO 0/g).length,2)
  assert(!generate(p).ino.includes('<img'))
})
test('Hủy việc xóa giữ nháp mới, làm lại, rồi cắt nhánh lịch sử',()=>{
  const p=dual(),h=historyFor(p),next=structuredClone(p)
  removeModule(next,'oled2')
  h.commit(next)
  assert.equal(h.current.buses.length,1)
  h.current.code={source:'user',text:'test',baseHash:null}
  assert.equal(h.undo().modules.length,2)
  assert.equal(h.current.code.text,'test')
  assert.equal(h.redo().modules.length,1)
  const edit=structuredClone(h.undo())
  edit.name='Tên khác'
  h.commit(edit)
  assert(!h.canRedo)
  const m=addModule(edit,'led')
  const duplicate=addModule(edit,'led',m)
  assert.notEqual(m.id,duplicate.id)
  assert.equal(duplicate.pins.OUT,'none')
})
test('Gộp thư viện có kiểm soát phiên bản và nhiều loại màn',()=>{
  assert.deepEqual(mergeLibraries(['a','a@2','a']),['a@2'])
  assert.throws(()=>mergeLibraries(['b@1','b@2']),/b.*1.*2/)
  const p=sample()
  addModule(p,'ssd1306')
  const out=generate(suggestPins(p).project)
  assert.equal(out.ini.match(/Adafruit GFX/g).length,1)
  assert.match(out.ini,/Adafruit SSD1306/)
  assert.match(out.ini,/ST7789/)
  assert.equal(out.ino.match(/void setup/g).length,1)
})
class Memory{
  map=new Map()
  get length(){return this.map.size}
  key(i){return [...this.map.keys()][i]}
  setItem(k,v){if(k===this.fail)throw Error('Đầy');this.map.set(k,v)}
  getItem(k){return this.map.get(k)??null}
  removeItem(k){this.map.delete(k)}
}
test('Chuyển nháp trống, không xóa khóa cũ, mở lại không nhân bản',()=>{
  const mem=new Memory(),store=projectStore(mem),cfg=preset()
  const old=legacyKey(cfg,'unknown')
  mem.setItem(old,'')
  const p=store.migrate(cfg,'unknown')
  assert.equal(p.code.text,'')
  assert.equal(store.migrate(cfg,'unknown').projectId,p.projectId)
  assert.equal(store.list().length,1)
  assert.equal(mem.getItem(old),'')
  assert.deepEqual(store.older(),[{cfg,rev:'unknown'}])
})
test('Hai tab sửa song song, lưu bản sao và phục hồi sau lỗi ghi',()=>{
  const mem=new Memory(),a=projectStore(mem),b=projectStore(mem)
  const p=demo()
  a.save(p)
  const copy=b.open(p.projectId)
  p.name='bản đầu'
  a.save(p)
  copy.name='bản thứ hai'
  assert.throws(()=>b.save(copy),/thẻ khác/)
  const other=fork(copy,'bản riêng')
  b.save(other)
  assert.equal(a.list().length,2)
  assert.equal(b.open(other.projectId).name,'bản riêng')
  const before=a.open(p.projectId)
  for(const fail of ['PinLab:temp:','PinLab:backup:','PinLab:project:2:']){
    mem.fail=fail+p.projectId
    assert.throws(()=>a.save({...p,name:'lỗi'}))
    assert.deepEqual(a.open(p.projectId),before)
  }
  mem.fail=null
  mem.setItem(projectKey(p.projectId),'broken')
  assert.throws(()=>a.open(p.projectId))
  assert.equal(a.backup(p.projectId).projectId,p.projectId)
})
test('Dự án có dữ liệu mã và dây giữ nguyên sau xuất nhập JSON',()=>{
  const p=demo()
  p.code={source:'user',text:'// Bản nháp',baseHash:generate(p).baseHash}
  layout(p)
  const restored=readProject(JSON.stringify(p))
  assert.deepEqual(restored,p)
  restored.modules[1].pins.OUT=5
  assert.notEqual(generate(restored).baseHash,restored.code.baseHash)
  assert.equal(restored.code.text,p.code.text)
})
test('Gói ZIP có đủ hai dự án và mã C++ trùng nhau',async()=>{
  const {ino,ini}=generate(demo())
  const zip=await archive(ino,ini).arrayBuffer()
  const view=new DataView(zip)
  let offset=0
  for(const [path,data] of [['Arduino/PinLab/PinLab.ino',ino],['PlatformIO/src/main.cpp',ino],['PlatformIO/platformio.ini',ini]]){
    assert.equal(view.getUint32(offset,true),0x04034b50)
    const n=view.getUint16(offset+26,true),len=view.getUint32(offset+18,true)
    offset+=30
    assert.equal(new TextDecoder().decode(zip.slice(offset,offset+n)),path)
    offset+=n
    assert.equal(new TextDecoder().decode(zip.slice(offset,offset+len)),data)
    offset+=len
  }
  assert.equal(view.getUint32(offset,true),0x02014b50)
})

test('Tệp JSON từ trình duyệt giữ mã UTF-8, bố cục, khóa chân và revision',async()=>{
  const p=demo()
  p.board.revision='v11'
  p.name='Đo nhiệt độ'
  p.locked=['led1.OUT']
  p.code={source:'user',text:'// Thử mã tiếng Việt',baseHash:generate(p).baseHash}
  layout(p)
  const file=new File([exportJSON(p)],'PinLab.json',{type:'application/json'})
  const restored=await importFile(file)
  assert.deepEqual(restored,p)
  assert.notEqual(fork(restored,p.name).projectId,p.projectId)
  await assert.rejects(importFile(new File(['{'],'hong.json')),/JSON/)
  await assert.rejects(importFile(new File(['x'.repeat(1048577)],'lon.json')),/1 MB/)
})
test('ST7789 và hai OLED cùng hoạt động trong bộ sinh mã cho S3, không khởi tạo lại bus',()=>{
  const p=sample()
  addModule(p,'ssd1306')
  addModule(p,'ssd1306')
  const fixed=suggestPins(p).project
  const output=generate(fixed)
  assert(!blocking(output.issues))
  for(const prefix of ['SPI.begin(','Wire.begin(','Serial.begin(']){
    assert.equal(output.ino.split(prefix).length,2)
  }
  assert.equal(output.ino.match(/SSD1306_SWITCHCAPVCC/g).length,2)
  assert.match(output.ino,/SPI_MODE3/)
})
