import {lines,level,inspectTrace} from '../emulation/parts/trace.mjs'
import {$,download,esc} from './common.mjs'

const colors=['#fea777','#ffe077','#57e2b5','#c8a7ff','#72c8ff','#75e1de']
const label=v=>v===null?'Z':v
const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(2,'0')
const channels=Object.entries(lines)
function diagram(samples){
  const x=i=>84+500*samples[i][0]/(samples.at(-1)[0]+4)
  const rows=channels.map(([name,pin],j)=>{
    const y=20+j*29
    // On open-drain lines use upper rail for release, never label it a measured high.
    const h=s=>level(s,pin)===0?y+7:y-7
    let path='M84 '+h(samples[0])
    for(let i=1;i<samples.length;i++)path+='H'+x(i)+'V'+h(samples[i])
    return `<g fill="${colors[j]}">
      <text x="8" y="${y+4}">${name}</text><text x="50" y="${y+4}">${pin}</text>
      <path d="M84 ${y} H584" stroke="#223441"/><path d="${path}H584" stroke="currentColor" style="color:${colors[j]}" fill="none" stroke-width="1.65"/>
    </g>`
  }).join('')
  return `<svg viewBox="0 0 600 186" role="img" aria-label="Các mức GPIO theo thứ tự lấy mẫu">
    ${rows}<path id="scopeCursor" d="M84 3 V183" stroke="#fff" stroke-dasharray="3 3"/></svg>`
}
export function scopePanel(config){
  const box=$('vmScope')
  function reset(){
    box.innerHTML='<p>Chạy để đo 6 đường GPIO từ BIN mẫu. Sơ đồ chân riêng của phép thử chỉ dùng trên chip ảo.</p>'
  }
  reset()
  function show(samples,log){
    const first=inspectTrace(samples)
    if(!first.ok){box.textContent=first.reason;return}
    box.innerHTML=`<div class="fwTop"><strong>Bàn đo GPIO</strong>
      <button id="scopeSave">Tải JSON</button></div>
      <div class="scopePlot">${diagram(samples)}</div>
      <input type="range" id="scopeRange" aria-label="Chọn thời điểm đo" min="0" max="${samples.length-1}" value="0">
      <output id="scopeValue" for="scopeRange"></output>
      <small>Trục ngang theo đợt 25.000 bước giả lập. Trên SCL và SDA, đường trên là nhả chân (Z), đường dưới là kéo thấp (0).</small>
      <div class="scopeControls">
        <label>Chế độ đối chiếu<span class="select"><select id="scopeMode"><option value="3">SPI_MODE3</option><option value="0">SPI_MODE0</option></select></span></label>
        <label>Chân CS đối chiếu<span class="select"><select id="scopeCS"><option>10</option><option>4</option><option>7</option></select></span></label>
      </div>
      <div id="scopeReport" aria-live="polite"></div>
      <small>Đổi chế độ hoặc CS để kiểm tra lại cùng dữ liệu. Chỉ đo phía phát bằng GPIO. Chưa có cầu nối hiển thị ST7789 hoặc thiết bị I2C trả ACK.</small>`
    function cursor(){
      const i=Number($('scopeRange').value),s=samples[i]
      $('scopeCursor').setAttribute('transform','translate('+500*s[0]/(samples.at(-1)[0]+4)+' 0)')
      $('scopeValue').textContent=(i+1)+'/'+samples.length+' · '+channels.map(([key,pin])=>key+' '+label(level(s,pin))).join('  ')
    }
    const settings=()=>({mode:Number($('scopeMode').value),cs:Number($('scopeCS').value)})
    function render(){
      const {spi,i2c,toggled}=inspectTrace(samples,settings())
      const row=(key,v,ok)=>`<div class="${ok?'observed':'mismatch'}"><b>${key}</b><span>${esc(v)}</span></div>`
      $('scopeReport').innerHTML=row('GPIO',toggled.length+'/6 đường thay đổi',toggled.length===6)
        +row('SPI',spi.ok?spi.edges+' bit · Lệnh '+hex(spi.command)+' (COLMOD) · Dữ liệu '+hex(spi.data):spi.reason,spi.ok)
        +row('I2C',i2c.ok?'START · Ghi '+hex(i2c.address)+' · Nhả SDA · STOP':i2c.reason,i2c.ok)
    }
    $('scopeRange').oninput=cursor
    $('scopeMode').onchange=$('scopeCS').onchange=render
    $('scopeSave').onclick=()=>{
      const compare=settings()
      const report={format:'pinlab-trace/1',engine:'ESP-EMU 1.6.0',chip:config.chip,sha256:config.hash,
        uart0:log,lines,stepsPerBatch:25000,fields:['batch','GPIO_OUT','GPIO_ENABLE'],samples,compare,
        result:inspectTrace(samples,compare),displayVerified:false,i2cAckVerified:false,physicalBoardVerified:false}
      download('PinLab-GPIO-'+config.chip+'.json',JSON.stringify(report,null,2),'application/json')
    }
    cursor();render()
  }
  return {reset,show}
}
