import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diagnostic,probes} from '../../dist/emulation/samples.mjs'
import {decision} from '../../dist/emulation/policy.mjs'
import {emulator} from '../../dist/emulation/runner.mjs'
import {analyze,report} from '../../dist/import/report.mjs'
import {inspectTrace,level} from '../../dist/emulation/parts/trace.mjs'
const recorded=chip=>JSON.parse(readFileSync(new URL('./hardware/'+chip+'.json',import.meta.url)))
async function sample(chip,probe=true){
  const file=diagnostic(chip,probe)
  const {summary}=await analyze({kind:'bin',file})
  return {summary,item:summary.choices[0],bytes:new Uint8Array(await file.arrayBuffer())}
}
for(const chip of ['s3','c3']){
  test(chip+' · Chỉ mở bàn đo cho ảnh đã xác minh, đúng chip',async()=>{
    const {summary,item}=await sample(chip)
    const config=decision(item,chip)
    assert.ok(config.probe)
    assert.equal(config.hash,probes[chip].hash)
    assert.ok(decision(item,chip==='c3'?'s3':'c3').reason)
    assert.ok(decision({...item,integrity:false},chip).reason)
    assert.ok(decision({...item,sha:'a'.repeat(64)},chip).reason)
    assert.match(report(summary,0,-1,chip).selected.kind,/Đo GPIO/)
  })
  test(chip+' · Đối chiếu 6 GPIO của ESP-EMU, SPI và I2C phía phát',()=>{
    const samples=recorded(chip)
    assert.equal(samples.length,58)
    const {spi,i2c,toggled}=inspectTrace(samples)
    assert.deepEqual(toggled,['CS','SCK','MOSI','DC','SCL','SDA'])
    assert.ok(spi.ok&&i2c.ok)
    assert.deepEqual([spi.edges,spi.command,spi.data],[16,0x3a,0x55])
    assert.deepEqual([i2c.address,i2c.rw,i2c.ack],[0x3c,0,null])
    assert.equal(level(samples[0],1),null)
    assert.equal(level(samples[0],7),0)
  })
  test(chip+' · Sai mode và CS chỉ ảnh hưởng kết luận SPI',()=>{
    const s=recorded(chip)
    for(const compare of [{mode:0},{cs:4},{cs:7}]){
      const {spi,i2c}=inspectTrace(s,compare)
      assert.equal(spi.ok,false)
      assert.ok(i2c.ok)
    }
    assert.ok(inspectTrace(s).spi.ok)
  })
}
test('SPI · Từ chối dữ liệu sai, DC sai hoặc mất cạnh',()=>{
  for(const mutate of [s=>{s[2][1]^=128;s[3][1]^=128},s=>{s[3][1]^=16},s=>s.splice(2,1)]){
    const samples=recorded('s3')
    mutate(samples)
    assert.equal(inspectTrace(samples).spi.ok,false)
  }
})
test('I2C · Không xác nhận khi mất STOP, thiếu xung, kéo cao hoặc sai địa chỉ',()=>{
  for(const mutate of [s=>s.pop(),s=>s.splice(40,1),s=>{s[36][1]|=2},s=>{s[37][2]^=2;s[38][2]^=2}]){
    const samples=recorded('c3')
    mutate(samples)
    assert.equal(inspectTrace(samples).i2c.ok,false)
    assert.ok(inspectTrace(samples).spi.ok)
  }
})
test('GPIO · Từ chối thiếu dữ liệu, sai thứ tự, quá giới hạn',()=>{
  for(const data of [[],null,[[1,0,0],[1,0,0]],[[0,2,1],[1,-1,0]],Array(513).fill([0,0,0])])
    assert.equal(inspectTrace(data).ok,false)
})
test('FP-18 · Log UART không tạo bằng chứng SPI, màn hình hoặc ACK',async()=>{
  for(const probe of [true,false]){
    let push
    const events=[]
    const {item,bytes}=await sample('c3',probe)
    const sim=emulator(e=>events.push(e),async()=>[],(chip,data,engine,send,enabled)=>{
      push=send
      assert.equal(enabled,probe)
    })
    await sim.start(item,'c3',bytes)
    push({chunk:'PINLAB_SETUP chip=ESP32-C3\nPINLAB_TICK 1\nPINLAB_TICK 2\nPINLAB_TICK 3\n'})
    const captured=events.find(e=>e.state==='capture')
    if(probe)assert.equal(inspectTrace(captured.samples).ok,false)
    else assert.equal(captured,undefined)
    assert.match(events.at(-1).message,/UART0/)
    assert.doesNotMatch(events.at(-1).message,/ST7789|SPI|ACK/)
  }
})
test('GPIO · Ghép nhiều gói, giới hạn dữ liệu và bỏ qua phiên cũ',async()=>{
  const events=[],send=[]
  const {item,bytes}=await sample('s3')
  const sim=emulator(e=>events.push(e),async()=>[],(chip,data,engine,push)=>{send.push(push)})
  await sim.start(item,'s3',bytes)
  send[0]({chunk:'',edges:Array(513).fill([1,0,0])})
  assert.equal(events.at(-1).state,'error')
  await sim.start(item,'s3',bytes)
  send[0]({chunk:'',edges:[[1,2,3]]})
  const edges=recorded('s3')
  send[1]({chunk:'PINLAB_SETUP chip=ESP32-S3\nPINLAB_TICK 1\n',edges:edges.slice(0,20)})
  send[1]({chunk:'PINLAB_TICK 2\nPINLAB_TICK 3\n',edges:edges.slice(20)})
  assert.deepEqual(events.find(e=>e.state==='capture').samples,edges)
  assert.equal(events.at(-1).state,'done')
})
