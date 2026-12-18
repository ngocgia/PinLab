// Offline test, pass the verified ESP-EMU 1.6.0 www/pkg directory.
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {verifyEngine} from '../../../web/emulation/engine.mjs'
import {displays,displayFile} from '../../../web/emulation/display-samples.mjs'
import {spiReader,st7789} from '../../../web/emulation/parts/st7789.mjs'
import {decision,uartTrace} from '../../../web/emulation/policy.mjs'
import {analyze} from '../../../web/import/report.mjs'
import {sha256} from '../../../web/import/session.mjs'
const dir=process.argv[2]
const js=await verifyEngine(await readFile(join(dir,'esp_emu.js')),0)
const wasm=await verifyEngine(await readFile(join(dir,'esp_emu_bg.wasm')),1)
const {default:init,WasmEmulator}=await import('data:text/javascript;base64,'+js.toString('base64'))
await init({module_or_path:wasm})
for(const chip of ['c3','s3']){
  const file=displayFile(chip)
  const {summary}=await analyze({kind:'bin',file})
  assert.ok(decision(summary.choices[0],chip).display)
  for(const palette of ['sun','ice']){
    const cpu=new WasmEmulator('esp32'+chip)
    try{
      cpu.load_default_rom()
      cpu.load_firmware(new Uint8Array(await file.arrayBuffer()))
      const poll=spiReader(cpu,palette==='ice'),panel=st7789(),uart=uartTrace(chip)
      let packet,frame,log=''
      do{
        packet=poll()
        log+=packet.chunk
        frame=panel.push(packet.words)
      }while(!uart(packet.chunk).pass)
      assert.ok(log.includes(palette.toUpperCase()+'\n'))
      assert.equal(frame.bytes,115216)
      const hash=await sha256(panel.finish(packet.closed))
      console.log(chip,palette,frame.pixels,hash)
      assert.equal(hash,displays[chip][palette])
    }finally{cpu.free()}
  }
}
