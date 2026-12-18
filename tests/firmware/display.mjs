import test from 'node:test'
import assert from 'node:assert/strict'
import {displayFile} from '../../web/emulation/display-samples.mjs'
import {spiReader,st7789,render565} from '../../web/emulation/parts/st7789.mjs'
import {decision} from '../../web/emulation/policy.mjs'
import {emulator} from '../../web/emulation/runner.mjs'
import {analyze} from '../../web/import/report.mjs'

const init=[1,0x11,0x3a,0x155,0x29]
const axis=(cmd,a,b)=>[cmd,256,a+256,256,b+256]
const window=(x,y,w,h)=>Uint16Array.from([...init,...axis(42,x,x+w-1),...axis(43,y,y+h-1),44])
const black=()=>new Uint16Array(115200).fill(256)
test('ST7789 · RGB565 theo hàng và cột, chia gói giữa hai byte',()=>{
  const panel=st7789()
  panel.push(window(8,10,2,2))
  assert.equal(panel.push(Uint16Array.of(0x1f8)).pixels,0)
  const {pixels,ram,visible}=panel.push(Uint16Array.of(256,263,480,256,287,511,511))
  assert.equal(pixels,4)
  assert.ok(visible)
  const rgba=new Uint8Array(16),i=(10*240+8)*2
  render565([...ram.slice(i,i+4),...ram.slice(i+480,i+484)],rgba)
  assert.deepEqual([...rgba],[255,0,0,255,0,255,0,255,0,0,255,255,255,255,255,255])
  assert.equal(panel.push(Uint16Array.of(40)).visible,false)
  panel.push(Uint16Array.of(1))
  assert.ok(ram.every(v=>v===0))
})
test('ST7789 · từ chối sai định dạng, vùng, DC và dữ liệu thiếu',()=>{
  for(const malformed of [[58,0x166],axis(42,0,240),axis(43,1,0),[512],[256],[44],[58,41],[255]]){
    assert.throws(()=>st7789().push(Uint16Array.from(malformed)))
  }
  const panel=st7789()
  panel.push(window(0,0,1,1))
  panel.push(Uint16Array.of(256))
  assert.throws(()=>panel.finish(true),/thiếu/)
  assert.throws(()=>panel.push(Uint16Array.of(256,256)),/vượt/)
})
test('ST7789 · đủ điểm ảnh vẫn cần nhả CS và bật màn hình',()=>{
  const panel=st7789()
  panel.push(window(0,0,240,240))
  panel.push(black())
  assert.throws(()=>panel.finish(false))
  assert.equal(panel.finish(true).length,115200)
  panel.push(Uint16Array.of(40))
  assert.throws(()=>panel.finish(true))
})
test('SPI_MODE3 · tín hiệu sai mức nghỉ, DC thay đổi, ngắt CS giữa byte',()=>{
  function read(...states){
    return spiReader({gpio_set_input(){},run_batch(){},gpio_state(){return [states.shift(),0,0x4d0]}},false)()
  }
  assert.throws(()=>read(1024,64),/mức nghỉ/)
  assert.throws(()=>read(1088,64,0,80),/ổn định/)
  assert.throws(()=>read(1088,64,0,64,1088),/giữa byte/)
})
for(const chip of ['c3','s3'])test('BIN ST7789 '+chip+' · xác minh SHA, chặn log giả và ảnh sai',async()=>{
  const file=displayFile(chip),{summary}=await analyze({kind:'bin',file})
  const item=summary.choices[0],bytes=new Uint8Array(await file.arrayBuffer())
  assert.ok(decision(item,chip).display)
  assert.ok(decision({...item,sha:'0'.repeat(64)},chip).reason)
  assert.ok(decision(item,chip==='c3'?'s3':'c3').reason)
  const chunk=`PINLAB_SETUP chip=ESP32-${chip.toUpperCase()}\nPINLAB_TICK 1\nPINLAB_TICK 2\nPINLAB_TICK 3\n`
  let receive,complete
  const runner=emulator(e=>{if(e.message)complete(e)},async()=>({}),(_,data,engine,cb)=>{receive=cb})
  for(const pixels of [false,true]){
    const result=new Promise(resolve=>{complete=resolve})
    await runner.start(item,chip,bytes)
    if(pixels){
      receive({words:window(0,0,240,240),chunk:''})
      receive({words:black(),chunk:''})
    }
    receive({chunk,closed:true})
    const event=await result
    assert.equal(event.state,'error')
    assert.match(event.message,pixels?/không khớp/:/Chưa nhận đủ/)
  }
})
