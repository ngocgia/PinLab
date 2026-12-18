import {manageFirmwareDialog} from '../../dist/ui/firmware-import.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preset,sketch,ini} from '../../dist/model.mjs'
import {assertProject} from '../../dist/core/project.mjs'
import {review} from '../../dist/analysis/review.mjs'
import {workspace,collect} from '../../dist/import/workspace.mjs'
import {readZip} from '../../dist/import/zip.mjs'
import {analyze} from '../../dist/import/report.mjs'
import {simulateProject} from '../../dist/runtime.mjs'
import {bareBoard} from '../../dist/sim/bare.mjs'
import {verifyEngine} from '../../dist/emulation/engine.mjs'
import {emulator} from '../../dist/emulation/runner.mjs'
import {diagnostic,demos} from '../../dist/emulation/samples.mjs'
import {decision,uartTrace} from '../../dist/emulation/policy.mjs'

const item={type:'Arduino',path:'Lab/Lab.ino',root:'Lab/'}
const header='Lab/pins.h'
const source=(code,extra=[])=>new Map([[item.path,code],...extra])
const inspect=(code,board='s3',extra=[])=>review(source(code,extra),item,board)
const io=(id='s3')=>sketch(preset(id))
const text=s=>new TextEncoder().encode(s)
const basic='void setup(){Serial.begin(115200); Serial.println("OK");}\nvoid loop(){}'

test('FP-13 · Lưu ZIP mới giữ cả đường dẫn, byte nhị phân và bản gốc',async()=>{
  const original=text('const int X=0;')
  const edit=workspace([[header,original],[item.path,text(basic)],['Lab/data.dat',new Uint8Array([1,0,3])]])
  edit.change(header,'const int X=5;')
  const {files}=await readZip(new Uint8Array(await edit.snapshot().arrayBuffer()))
  assert.equal(new TextDecoder().decode(original),'const int X=0;')
  assert.equal(workspace(files).read(header),'const int X=5;')
  assert.deepEqual([...files.get('Lab/data.dat')],[1,0,3])
  assert.throws(()=>edit.change('Lab/data.dat','abc'))
  assert.throws(()=>edit.change(header,'x'.repeat(2097153)))
  edit.revert(header)
  assert.equal(edit.changes,0)
})
test('FP-13 · Lỗi thư viện trỏ về đúng header và dòng',()=>{
  const review=inspect('#include "pins.h"\n'+basic,'s3',[[header,'#pragma once\n#include <NotAvailable.h>']])
  assert.equal(review.issues[0].path,header)
  assert.equal(review.issues[0].line,2)
  assert.match(review.issues[0].message,/NotAvailable/)
})
test('FP-13 · Sketch Serial không cần tạo thiết bị giả',()=>{
  const result=inspect(basic)
  const frames=[]
  const p=bareBoard('c3')
  assert.equal(result.project,null)
  assert.deepEqual(result.issues,[])
  simulateProject(result.code,p,(...args)=>frames.push(args)).next()
  assert.ok(frames.some(e=>e[0]==='serial'&&e[2]==='OK\n'))
  assert.throws(()=>assertProject(p))
  assert.throws(()=>bareBoard('esp8266'))
})
test('Header lặp, sketch lớn hoặc nhiều tệp CPP đều bị chặn',()=>{
  assert.throws(()=>collect(source('#include "pins.h"',[[header,'#include "pins.h"']]),item),/Vòng lặp/)
  assert.throws(()=>collect(source('x'.repeat(171000)),item),/170.000/)
  assert.match(inspect(basic,'s3',[['Lab/a.cpp','']]).issues[0].message,/liên kết/)
  assert.ok(inspect('void setup( {').issues.length)
})
test('PlatformIO · Kiểm tra lại board và hook sau khi sửa INI',()=>{
  const board=preset(),config=ini(board)
  const selection={type:'PlatformIO',path:'platformio.ini',root:'',env:{name:'esp32s3-n16r8'}}
  const scan=ini=>review(new Map([['src/main.cpp',io()],['platformio.ini',ini]]),selection,'s3')
  assert.ok(scan(config).project)
  assert.ok(scan(config.replace('esp32-s3-devkitc-1','esp32-c3-devkitm-1')).issues.length)
  assert.ok(scan(config+'\nextra_scripts=build.py').issues.length)
  assert.ok(scan(config.replace('esp32s3-n16r8','renamed')).issues.length)
})
test('FP-14 · SPI.begin không xác nhận CS màn. Không lấy các chân thiếu từ preset',()=>{
  const result=inspect('constexpr int SCK_PIN=42;\nconstexpr int MOSI_PIN=41;\nvoid setup(){SPI.begin(SCK_PIN,-1,MOSI_PIN,-1);\ntft.init(240,240,SPI_MODE3);}\nvoid loop(){}')
  assert.equal(result.project,null)
  assert.equal(result.values['SPI.SCK'],42)
  assert.equal(result.values['SPI.MOSI'],41)
  assert.equal(result.values['TFT.MODE'],3)
  for(const key of ['TFT.CS','TFT.DC','TFT.RST','TFT.BLK'])assert.equal(result.values[key],undefined)
  assert.ok(result.rows.every(row=>row.line&&row.path===item.path))
})
test('ST7789 · Header hằng, constructor, ánh xạ dòng và mô phỏng MODE3',()=>{
  const code=io(),defs=code.match(/^constexpr .*$/gm).join('\n')
  const result=inspect('#include "pins.h"\n'+code.replace(/^constexpr .*\n/gm,''),'s3',[[header,'#pragma once\n'+defs]])
  assert.deepEqual(result.issues,[])
  assert.deepEqual(result.rows.find(r=>r.key==='SPI.SCK').declarations,[{path:header,line:2}])
  const p=assertProject(result.project)
  assert.equal(p.modules[0].params.mode,3)
  assert.equal(p.modules[0].pins.CS,'omit')
  assert.equal(p.modules[0].pins.BLK,'omit')
  const output=[]
  simulateProject(result.code,p,(...x)=>output.push(x)).next()
  assert.ok(output.some(x=>x[0]==='draw'&&x[2]==='print'&&x[3]==='PinLab'))
})
test('FP-15 · Nhánh S3 và C3 riêng biệt, giữ nguyên GPIO0, cấu hình mơ hồ không tự gán',()=>{
  const code='#if defined(CONFIG_IDF_TARGET_ESP32C3)\n#define PIN 0\n#elif defined(CONFIG_IDF_TARGET_ESP32S3)\n#define PIN 12\n#endif\nvoid setup(){pinMode(PIN,OUTPUT);}\nvoid loop(){}'
  assert.equal(inspect(code,'c3').rows[0].value,0)
  assert.equal(inspect(code,'s3').rows[0].value,12)
  assert.equal(inspect(code,'').rows[0].value,undefined)
  assert.ok(inspect(code.replace('CONFIG_IDF_TARGET_ESP32C3','OTHER')).issues.length)
})
test('Không suy GPIO từ chuỗi, chú thích và hai giá trị khác nhau',()=>{
  const fake='// SPI.begin(16,17,18,19);\n/*SPI.begin(1,2,3,4);*/\nvoid setup(){Serial.println("pinMode(9,OUTPUT)");}void loop(){}'
  assert.equal(inspect(fake).rows.length,0)
  const result=inspect(io().replace('void setup() {','void setup() { SPI.begin(12,-1,41,-1);'))
  assert.equal(result.project,null)
  assert.equal(result.rows.filter(r=>r.key==='SPI.SCK'&&r.conflict).length,2)
  assert.ok(inspect(io().replace('= 42;', '= 41;')).issues.some(i=>i.message.includes('Trùng GPIO')))
  assert.ok(inspect(io().replace('= 42;', '= 35;')).issues.some(i=>i.message.includes('PSRAM')))
})
test('microSD · Bus dùng chung cần CS riêng và MISO, không dùng CS màn bị bỏ',()=>{
  const sd='void setup(){SPI.begin(12,13,11,-1);SD.begin(10,SPI);} void loop(){}'
  const result=inspect(sd)
  assert.equal(result.project.modules[0].type,'microsd')
  assert.equal(result.project.modules[0].pins.CS,10)
  assert.equal(result.project.buses[0].lines.MISO,13)
  assert.equal(inspect(sd.replace('12,13','12,-1')).project,null)
  const shared=io().replace('= 44;', '= 16;').replace('= 43;', '= 17;').replace('TFT_SCK, -1','TFT_SCK, 13').replace('tft.setRotation','SD.begin(10, SPI); tft.setRotation')
  assert.ok(inspect(shared).issues.some(i=>i.message.includes('CS riêng')))
  assert.equal(inspect(shared.replace('= -1;', '= 14;')).project.modules.length,2)
})
test('OLED · Xác nhận địa chỉ, kích thước và SDA 0 trên C3',()=>{
  const code='Adafruit_SSD1306 oled(128,64,&Wire,-1);\nvoid setup(){Wire.begin(0,1);oled.begin(SSD1306_SWITCHCAPVCC,0x3C);}void loop(){}'
  const p=inspect(code,'c3').project
  assert.equal(p.buses[0].lines.SDA,0)
  assert.equal(p.modules[0].params.address,60)
})
async function sample(chip){
  const file=diagnostic(chip),bytes=new Uint8Array(await file.arrayBuffer())
  const {summary}=await analyze({kind:'bin',file})
  return {image:summary.choices[0],bytes}
}
test('Chỉ nhận đúng SHA, chip và ảnh nguyên vẹn. Không tin nhãn BIN hoặc hash tự nhập',async()=>{
  for(const chip of ['s3','c3']){
    const {image}=await sample(chip)
    assert.equal(decision(image,chip).hash,demos[chip].hash)
    assert.ok(decision(image,chip==='s3'?'c3':'s3').reason)
    assert.ok(decision({...image,integrity:false},chip).reason)
    assert.ok(decision({...image,sha:'a'.repeat(64)},chip).reason)
    assert.ok(decision({...image,type:'Arduino'},chip).reason)
  }
  await assert.rejects(verifyEngine(text('not an engine'),0),/Không khớp/)
})
test('FP-16 · Đổi C3 sang S3 và hủy, các frame muộn đều bị bỏ',async()=>{
  const logs=[],send=[]
  let cleaned=0
  const sim=emulator(e=>logs.push(e),async()=>[],(target,data,engine,receive)=>{
    send.push(receive);return ()=>cleaned++
  })
  for(const chip of ['c3','s3']){
    const {image,bytes}=await sample(chip)
    await sim.start(image,chip,bytes)
  }
  assert.equal(cleaned,1)
  send[0]({chunk:'PINLAB_SETUP chip=ESP32-C3\n'})
  assert.equal(logs.at(-1).state,'running')
  send[1]({chunk:'PINLAB_SETUP chip=ESP32-S3\nPINLAB_TICK 1\nPINLAB_TICK 2\nPINLAB_TICK 3\n'})
  assert.equal(logs.at(-1).state,'done')
  assert.equal(cleaned,2)
  send[1]({error:'late'})
  assert.equal(logs.at(-1).state,'done')
})
test('FP-16 · Hủy trong lúc nạp, kiểm tra lại byte BIN, hết hạn khi không có log',async()=>{
  const {image,bytes}=await sample('s3')
  let launches=0
  const logs=[]
  const sim=emulator(e=>logs.push(e),async()=>[],()=>{launches++;return ()=>{}},10)
  const loading=sim.start(image,'s3',bytes)
  sim.stop();await loading;assert.equal(launches,0)
  await sim.start(image,'s3',bytes)
  await new Promise(resolve=>setTimeout(resolve,40))
  assert.equal(logs.at(-1).state,'timeout')
  bytes[0]=0
  await sim.start(image,'s3',bytes)
  assert.equal(launches,1)
  assert.equal(logs.at(-1).state,'error')
})
test('FP-16 · Log ROM, log ứng dụng và reset phân biệt dù bị chia gói',()=>{
  const accept=uartTrace('c3')
  assert.equal(accept('ESP-ROM\nPINLAB_SET').packets[0].app,false)
  assert.equal(accept('UP chip=ESP32-C3\nPINLAB_TICK 1\n').packets[0].app,true)
  assert.equal(accept('rst:0x1\nPINLAB_TICK 2\nPINLAB_TICK 3\n').pass,false)
})

test('FP-16 · Đóng C3 và mở ngay S3, sự kiện đóng muộn không xóa phiên mới',()=>{
  const dialog=Object.assign(new EventTarget(),{open:true,classList:{contains:c=>c==='firmwareModal'}})
  const exits=[]
  manageFirmwareDialog(dialog,()=>exits.push('c3'))
  dialog.open=false
  manageFirmwareDialog(dialog,()=>exits.push('s3'))
  dialog.open=true
  dialog.dispatchEvent(new Event('close'))
  assert.deepEqual(exits,['c3'])
  dialog.open=false
  dialog.dispatchEvent(new Event('close'))
  dialog.dispatchEvent(new Event('close'))
  assert.deepEqual(exits,['c3','s3'])
})
