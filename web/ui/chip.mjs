import {tftMarkup,tftPanel} from './tft.mjs'
import {scopePanel} from './scope.mjs'
import {decision} from '../emulation/policy.mjs'
import {emulator} from '../emulation/runner.mjs'
import {icon} from '../icons.mjs'
import {$,esc} from './common.mjs'

export function chipPanel(item,target,extract){
  const el=$('fwChip')
  const config=decision(item,target)
  if(config.reason){
    el.innerHTML=`<p class="caution">Chip ảo đang khóa · ${esc(config.reason)}</p>`
    return
  }
  el.innerHTML=`<div class="vmBox">
    <div class="fwTop"><strong>${icon('chip')} ESP32-${target.toUpperCase()} ảo</strong><span>ESP-EMU 1.6.0</span></div>
    <p>${config.display?'BIN vẽ trực tiếp qua các chân SPI ảo riêng của mẫu.':config.probe?'BIN mẫu phát SPI và I2C bằng GPIO trên chip ảo.':config.demo?'Chương trình chẩn đoán UART độc lập, chỉ dành cho chip ảo.':'Ảnh PinLab đã đối chiếu với mẫu thử V3.3.'} Khi chạy, trình duyệt tải bộ giả lập từ Espressif (~7,5 MB). BIN ở lại trên máy.</p>
    <div class="vmControls"><button id="vmRun" class="primary">${icon('play')}Chạy chip ảo</button><button id="vmStop" disabled>${icon('stop')}Dừng</button></div>
    <div id="vmState" role="status">Đã khớp SHA-256 với mẫu kiểm chứng.</div>
    ${config.display?tftMarkup:config.probe?'<section id="vmScope"></section>':'<small>Chỉ kiểm tra UART0. Chưa xác minh GPIO, SPI, màn hình hoặc I2C của BIN này.</small>'}
    <div class="fwTop"><b>Serial Monitor · UART0</b><span id="vmRam"></span></div>
    <pre id="vmSerial" class="fwConsole">Chờ ứng dụng…</pre>
    <details><summary>Nhật ký khởi động</summary><pre class="fwConsole" id="vmBoot">Chưa quan sát thấy log ROM.</pre></details>
    <details><summary>Nạp bộ giả lập từ máy</summary>
    <p>Nếu tải trực tiếp thất bại, giải nén <a href="https://github.com/espressif/esp-emulator/releases/download/v1.6.0/esp-emu-1.6.0-wasm.tar.gz" target="_blank" rel="noopener noreferrer">ESP-EMU 1.6.0</a>, chọn cả esp_emu.js và esp_emu_bg.wasm trong www/pkg rồi chạy lại. PinLab kiểm tra mã băm trước khi dùng.</p>
    <input type="file" id="vmFiles" multiple accept=".js,.wasm" aria-label="Hai tệp ESP-EMU"></details>
  </div>`
  const scope=config.probe?scopePanel(config):null
  const screen=config.display?tftPanel(target):null
  const busy=on=>{
    screen?.busy(on)
    $('vmRun').disabled=on
    $('vmStop').disabled=!on
    $('vmFiles').disabled=on
  }
  let waiting=false,boot='',app=''
  const runner=emulator(event=>{
    if(event.state==='display'){screen?.draw(event);return}
    if(event.state==='capture'){scope?.show(event.samples,app);return}
    if(event.state==='serial'){
      for(const row of event.packets){
        if(row.app)app+=row.text+'\n'
        else boot+=row.text+'\n'
      }
      if(boot)$('vmBoot').textContent=boot
      if(app)$('vmSerial').textContent=app
      $('vmRam').textContent=(event.ram/1048576).toFixed(1)+' MiB WASM'
      return
    }
    const status=$('vmState')
    status.textContent=event.message||({loading:'Đang tải và kiểm tra ESP-EMU…',running:'Đang chạy trong vùng cách ly…'})[event.state]
    status.className=event.state
    if(event.message){busy(false);screen?.finish(event.state)}
  })
  $('vmRun').onclick=()=>{
    busy(true)
    scope?.reset()
    screen?.reset()
    waiting=true
    app=boot=''
    $('vmSerial').textContent='Chờ ứng dụng…'
    $('vmBoot').textContent='Chưa quan sát thấy log ROM.'
    $('vmRam').textContent=''
    extract()
  }
  $('vmStop').onclick=()=>{
    waiting=false;runner.stop();busy(false)
    $('vmState').textContent='Đã dừng theo yêu cầu.'
  }
  return {load(entries){
    if(!waiting)return
    waiting=false
    const files=$('vmFiles').files
    runner.start(item,target,entries[0][1],files.length?files:null,screen?.theme())
  },stop:runner.stop}
}
