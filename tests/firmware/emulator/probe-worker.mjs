import {bootResult} from './verdict.mjs'
import init,{WasmEmulator} from './pkg/esp_emu.js'
self.onmessage=async({data:{chip,bytes}})=>{
  const wasm=await init()
  const emulator=new WasmEmulator('esp32'+chip)
  emulator.load_default_rom()
  emulator.load_firmware(bytes)
  let log='',first=false
  for(let i=0;i<10000;i++){
    log+=emulator.run_batch(50000)||''
    if(!first&&log.includes('PINLAB_TICK 1')){
      first=true
      postMessage({first:true})
    }
    if(log.includes('PINLAB_TICK 3')||log.length>4096||emulator.needs_restart())break
  }
  const status=bootResult(chip,log,emulator.needs_restart())
  postMessage({done:true,ok:status==='pass',status,ram:wasm.memory.buffer.byteLength,log:log.slice(-650)})
  emulator.free()
}
