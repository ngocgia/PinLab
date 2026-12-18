// Optional, offline integration test. Verify the tool and images before executing.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {verifyEngine} from '../../../dist/emulation/engine.mjs'
import {diagnostic} from '../../../dist/emulation/samples.mjs'
import {decision,uartTrace} from '../../../dist/emulation/policy.mjs'
import {inspectTrace} from '../../../dist/emulation/parts/trace.mjs'
import {analyze} from '../../../dist/import/report.mjs'
const dir=process.argv[2]
if(!dir)throw Error('Truyền đường dẫn thư mục www/pkg của ESP-EMU 1.6.0.')
const js=await verifyEngine(await readFile(join(dir,'esp_emu.js')),0)
const wasm=await verifyEngine(await readFile(join(dir,'esp_emu_bg.wasm')),1)
const {default:init,WasmEmulator}=await import('data:text/javascript;base64,'+js.toString('base64'))
await init({module_or_path:wasm})
for(const chip of ['c3','s3']){
  const file=diagnostic(chip,true)
  const {summary}=await analyze({kind:'bin',file})
  assert.equal(decision(summary.choices[0],chip).probe,true)
  const cpu=new WasmEmulator('esp32'+chip)
  try{
    cpu.load_default_rom()
    cpu.load_firmware(new Uint8Array(await file.arrayBuffer()))
    const samples=[],accept=uartTrace(chip)
    let pass=false
    for(let i=0;i<10000&&!pass;i++){
      const chunk=cpu.run_batch(25000)
      assert.equal(cpu.needs_restart(),false)
      const [out,,enable]=cpu.gpio_state(),prev=samples.at(-1)
      if(!prev||out!==prev[1]||enable!==prev[2])samples.push([i,out,enable])
      if(chunk)pass=accept(chunk).pass
    }
    assert.ok(pass)
    const fixture=JSON.parse(await readFile(new URL(chip+'.json',import.meta.url),'utf8'))
    assert.deepEqual(samples,fixture)
    const {spi,i2c}=inspectTrace(samples)
    assert.ok(spi.ok&&i2c.ok)
    console.log(chip,samples.length,'UART + GPIO + SPI + I2C TX OK')
  }finally{cpu.free()}
}
