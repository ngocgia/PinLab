import {peripheralCard,bindVirtual,showDevice} from './peripheral-panel.mjs'
import {makeDisplay} from '../screen.mjs'
import {defaultInputs,ranges} from '../core/inputs.mjs'
import {titleOf,hasSingleDisplay,addrHex} from '../core/catalog.mjs'
import {asLegacy} from '../core/project.mjs'
import {icon} from '../icons.mjs'
import {$,esc,glyph,notify} from './common.mjs'

function slider(key,name,unit){
  const {min,max,default:value}=ranges[key]
  return `<label class="sensorValue">${name}<output>${value} ${unit}</output>
    <input type="range" min="${min}" max="${max}" step="1" value="${value}" data-value="${key}" data-unit="${unit}" aria-label="${name}">
    </label>`
}
function card(m,title){
  let html='',meta=''
  const extra=peripheralCard(m,title)
  if(extra)return extra
  const name=esc(title)
  switch(m.type){
    case 'st7789':case 'ssd1306':
      meta=m.type==='ssd1306'?addrHex(m.params.address):'MODE'+m.params.mode
      html=`<div class="monitor"><canvas aria-label="Kết quả ${name}"></canvas></div>`
      break
    case 'i2c-scan':
      html='<label class="select"><select aria-label="Thiết bị I2C bổ sung"><option value="-1">Chỉ dùng mạch</option><option value="39">Thêm 0x27</option><option value="60">Thêm 0x3C</option><option value="61">Thêm 0x3D</option></select></label>'
      break
    case 'dht22':
      meta='GPIO '+m.pins.DATA
      html=slider('temperatureC','Nhiệt độ','°C')+slider('humidity','Độ ẩm','%')+
        `<div class="temperatures">${[25,30,35,28].map(n=>`<button data-temperature="${n}">${n}°</button>`).join('')}</div>
        <label class="fault"><input type="checkbox"> Mất tín hiệu</label>
        <small class="lastSample">Chờ đọc cảm biến</small>`
      break
    case 'button':
      meta='GPIO '+m.pins.IN
      html='<button class="toggleInput" aria-pressed="false">Nhấn nút</button>'
      break
    case 'buzzer':case 'led':
      meta='GPIO '+(m.pins.SIG??m.pins.OUT)
      html=`<div class="outputState">${icon(glyph(m.type),20)}<strong>Tắt</strong>
        ${m.type==='buzzer'?'<label><input type="checkbox"> Âm thanh</label>':''}</div>`
  }
  return `<section class="deviceCard ${m.type}"><h3>${name}<small>${meta}</small></h3>${html}</section>`
}

// Audio can only be enabled by an explicit gesture. Keep its volume low and stop on teardown.
function sound(){
  let context,oscillator
  function silence(){
    if(oscillator){oscillator.stop();oscillator.disconnect();oscillator=null}
  }
  return {
    enable(){
      try{
        context??=new AudioContext()
        context.resume().catch(()=>notify('Trình duyệt đã chặn âm thanh.'))
        return true
      }catch{notify('Trình duyệt không hỗ trợ âm thanh.');return false}
    },
    set(on){
      if(!on){silence();return}
      if(!context||oscillator)return
      oscillator=context.createOscillator()
      const gain=context.createGain()
      gain.gain.value=.024
      oscillator.frequency.value=880
      oscillator.connect(gain).connect(context.destination)
      oscillator.start()
    },
    close(){silence();context?.close();context=null}
  }
}

export function simulationPanel(p,input){
  const stage=$('screenStage'),multi=!hasSingleDisplay(p)
  const initial=defaultInputs(p),cards=new Map(),screens=new Map()
  const audio=sound(),outputs=new Map()
  let active=false,paused=false
  const updateAudio=()=>audio.set(active&&!paused&&[...outputs].some(([id,on])=>on&&cards.get(id)?.querySelector('.outputState input')?.checked))
  const change=(id,key,v)=>{
    Object.assign(initial.get(id),{[key]:v})
    if(active)input(id,{[key]:v})
  }
  function setButton(m,on){
    const button=cards.get(m.id).querySelector('.toggleInput')
    button.setAttribute('aria-pressed',String(on))
    button.textContent=on?'Nhả nút':'Nhấn nút'
    change(m.id,'pressed',on)
  }
  if(multi){
    stage.className='deviceGrid'
    stage.innerHTML=p.modules.map(m=>card(m,titleOf(p,m))).join('')
    p.modules.forEach((m,i)=>{
      const node=stage.children[i]
      cards.set(m.id,node)
      bindVirtual(node,m.id,change)
      const box=node.querySelector('input[type=checkbox]')
      if(m.type==='dht22'){
        for(const range of node.querySelectorAll('[data-value]')){
          range.oninput=()=>{
            range.previousElementSibling.textContent=range.value+' '+range.dataset.unit
            change(m.id,range.dataset.value,+range.value)
          }
        }
        for(const preset of node.querySelectorAll('[data-temperature]'))preset.onclick=()=>{
          const range=node.querySelector('[data-value=temperatureC]')
          range.value=preset.dataset.temperature;range.oninput()
        }
        box.onchange=()=>change(m.id,'offline',box.checked)
      }
      if(m.type==='button')node.querySelector('button').onclick=()=>setButton(m,!initial.get(m.id).pressed)
      if(m.type==='buzzer')box.onchange=()=>{
        if(box.checked&&!audio.enable())box.checked=false
        updateAudio()
      }
      if(m.type==='i2c-scan')node.querySelector('select').onchange=e=>change(m.id,'address',+e.target.value)
    })
  }
  function displays(){
    screens.clear()
    for(const m of p.modules)if(['ssd1306','st7789'].includes(m.type)){
      const canvas=multi?cards.get(m.id).querySelector('canvas'):$('pixels')
      canvas.style.filter=''
      screens.set(m.id,makeDisplay(canvas,asLegacy(p,m)))
    }
  }
  function setOutput(id,on){
    const node=cards.get(id)
    const output=node?.querySelector('.outputState strong')
    if(!output)return
    outputs.set(id,!!on)
    node.classList.toggle('on',!!on)
    output.textContent=on?'Bật':'Tắt'
    updateAudio()
  }
  function reset(){
    for(const id of outputs.keys())setOutput(id,false)
    for(const node of cards.values()){
      showDevice(node,'Chờ chạy')
      const status=node.querySelector('.lastSample')
      if(status){status.textContent='Chờ đọc cảm biến';status.classList.remove('missing')}
    }
  }
  displays()
  return {
    begin(){
      reset();displays()
      if($('i2cChip'))initial.get(p.modules[0].id).address=Number($('i2cChip').value)
      active=true;paused=false
      return [...initial.entries()]
    },
    pause(flag){paused=flag;updateAudio()},
    finish(clear){
      active=false;paused=false;audio.set(false)
      if(clear){
        reset()
        for(const m of p.modules)if(m.type==='button')setButton(m,false)
      }
    },
    dispose(){audio.close()},
    draw(id,...cmd){screens.get(id)?.draw(...cmd)},
    flush(){for(const screen of screens.values())screen.flush()},
    pin:setOutput,
    device(id,...args){showDevice(cards.get(id),...args)},
    sample(id,t,h){
      const node=cards.get(id)?.querySelector('.lastSample')
      if(!node)return
      node.classList.toggle('missing',t===null)
      node.textContent=t===null?'Lỗi đọc DHT22':'Đã đọc '+t+' °C · '+h+'%'
    }
  }
}
