import {spiReader,st7789} from './parts/st7789.mjs'
import {displays} from './display-samples.mjs'
import {uartTrace,decision} from './policy.mjs'
import {acquire} from './engine.mjs'
import {sha256} from '../import/session.mjs'

// The worker and SPI reader are serialized into an opaque-origin sandbox. Never
// interpolate a path, source text, URL, or firmware bytes into executable code.
function virtualChip(init,WasmEmulator,reader){
  self.onmessage=async({data:{chip,bytes,wasm,probe,palette}})=>{
    try{
      const module=await init({module_or_path:wasm})
      const cpu=new WasmEmulator('esp32'+chip)
      cpu.load_default_rom()
      cpu.load_firmware(new Uint8Array(bytes))
      if(palette){
        const poll=reader(cpu,palette==='ice')
        function transmit(){
          try{
            const packet=poll()
            postMessage({...packet,ram:module.memory.buffer.byteLength},[packet.words.buffer])
            if(!packet.closed||!packet.chunk.includes('PINLAB_TICK 3\n'))setTimeout(transmit,0)
          }catch(error){postMessage({error:error.message})}
        }
        transmit()
        return
      }
      let steps=0,lastOut,lastEnable
      function cycle(){
        try{
          let chunk='',edges=[]
          for(let i=0;i<10;i++){
            const output=cpu.run_batch(probe?25000:50000)
            if(probe){
              const [out,,enable]=cpu.gpio_state()
              if(out!==lastOut||enable!==lastEnable){
                edges.push([steps,out,enable])
                lastOut=out
                lastEnable=enable
              }
            }
            if(output)chunk+=output
            if(cpu.needs_restart())throw Error('CPU yêu cầu đặt lại. Đã dừng.')
            if(++steps>10000)throw Error('Vượt giới hạn bước giả lập.')
            if(chunk.includes('\n'))break
          }
          if(chunk||edges.length)postMessage({chunk,edges,ram:module.memory.buffer.byteLength})
          setTimeout(cycle,chunk?65:0)
        }catch(e){postMessage({error:e.message})}
      }
      cycle()
    }catch(e){postMessage({error:e.message})}
  }
}
function sandbox(){
  let cpu
  self.onmessage=e=>{
    if(e.source!==parent||!e.ports[0]||cpu)return
    const port=e.ports[0]
    try{
      if(self.origin!=='null')throw Error('Không thể cô lập nguồn chạy.')
      // Blob modules do not load reliably under an opaque origin. Adapt only
      // the verified 1.6.0 module wrapper in memory. No external module imports.
      const glue=new TextDecoder().decode(e.data.js)
        .replace('export class WasmEmulator','class WasmEmulator')
        .replace("new URL('esp_emu_bg.wasm', import.meta.url)","null")
        .replace('export { initSync, __wbg_init as default };','')
      const url=URL.createObjectURL(new Blob([glue,'\n;',e.data.worker],{type:'text/javascript'}))
      cpu=new Worker(url)
      cpu.onmessage=msg=>port.postMessage(msg.data)
      cpu.onerror=err=>port.postMessage({error:err.message||'Trình duyệt chặn Worker cô lập.'})
      port.onmessage=()=>{cpu.terminate();port.close()}
      const {chip,bytes,wasm,probe,palette}=e.data
      cpu.postMessage({chip,bytes,wasm,probe,palette},[bytes,wasm])
    }catch(error){port.postMessage({error:error.message})}
  }
}
function isolated(chip,data,engine,receive,probe,palette){
  const frame=document.createElement('iframe')
  frame.hidden=true
  frame.setAttribute('sandbox','allow-scripts')
  frame.setAttribute('allow',"usb 'none'; serial 'none'; bluetooth 'none'; camera 'none'; microphone 'none'")
  const {port1,port2}=new MessageChannel()
  port1.onmessage=event=>receive(event.data)
  const nonce=crypto.randomUUID().replaceAll('-','')
  frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><script nonce="${nonce}">(${sandbox.toString()})()</script>`
  frame.onload=()=>{
    if(!frame.isConnected)return
    const js=engine[0].slice(0),wasm=engine[1].slice(0),bytes=data.slice().buffer
    frame.contentWindow.postMessage({worker:'('+virtualChip.toString()+')(__wbg_init,WasmEmulator,'+spiReader.toString()+')',chip,bytes,js,wasm,probe,palette},'*',[port2,js,wasm,bytes])
  }
  document.body.append(frame)
  return ()=>{frame.onload=null;port1.postMessage('stop');port1.close();frame.remove()}
}

export function emulator(output,load=acquire,launch=isolated,timeout=15000){
  let active
  function stop(){
    const old=active
    active=null
    if(!old)return
    old.controller.abort()
    clearTimeout(old.timer)
    old.dispose?.()
  }
  async function start(item,target,bytes,manual,theme='sun'){
    stop()
    const config=decision(item,target)
    if(config.reason){output({state:'error',message:config.reason});return}
    const run=active={controller:new AbortController()}
    const accept=uartTrace(target)
    const samples=[]
    const panel=config.display?st7789():null
    const palette=panel?(theme==='ice'?'ice':'sun'):null
    function finish(state,message){
      if(run!==active)return
      stop()
      output({state,message})
    }
    try{
      if(await sha256(bytes)!==config.hash)throw Error('Nội dung BIN đã thay đổi.')
      if(run!==active)return
      output({state:'loading'})
      run.timer=setTimeout(()=>finish('error','Quá hạn tải ESP-EMU. Thử gói cục bộ.'),45000)
      const engine=await load(run.controller.signal,manual)
      if(active!==run)return
      clearTimeout(run.timer)
      run.timer=setTimeout(()=>finish('timeout',panel?'Hết thời gian truyền ảnh ST7789.':'Hết thời gian chờ log ứng dụng.'),panel?timeout*2:timeout)
      output({state:'running'})
      run.dispose=launch(target,bytes,engine,event=>{
        if(run!==active||run.verifying)return
        try{
          if(event.error)throw Error(event.error)
          if(config.probe&&event.edges){
            if(samples.length+event.edges.length>512)throw Error('Vượt giới hạn 512 thay đổi GPIO.')
            samples.push(...event.edges)
          }
          if(panel&&event.words?.length)output({state:'display',...panel.push(event.words)})
          const frame=accept(event.chunk)
          output({state:'serial',...frame,ram:event.ram})
          if(frame.pass){
            if(panel){
              const ram=panel.finish(event.closed)
              run.verifying=true
              sha256(ram).then(hash=>{
                if(hash!==displays[target][palette])finish('error','Khung RGB565 không khớp ảnh tham chiếu.')
                else finish('done','Đã xác minh 57.600 điểm ảnh từ BIN · Chip ảo đã dừng.')
              },()=>finish('error','Không thể kiểm tra mã băm màn hình.'))
              return
            }
            if(config.probe)output({state:'capture',samples})
            finish('done','UART0 · Đã thấy ứng dụng và 3 lần đếm. Đã dừng chip ảo.')
          }
        }catch(error){finish('error',error.message)}
      },config.probe,palette)
    }catch(error){finish('error',error.message)}
  }
  return {start,stop}
}
