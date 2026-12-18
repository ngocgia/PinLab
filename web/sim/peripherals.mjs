import {problem} from '../language.mjs'
import {expansionInputs} from '../core/inputs.mjs'
import {decodeRMC,sentence} from './nmea.mjs'
import {virtualCard} from './card.mjs'

const formatClock=t=>t.toISOString().slice(0,19).replace('T',' ')
const dateParts={year:'getUTCFullYear',month:'getUTCMonth',day:'getUTCDate',hour:'getUTCHours',minute:'getUTCMinutes',second:'getUTCSeconds'}
export function peripherals({p,send,now,inputs,pins,h,byType,match,spiReady,i2cReady}){
  const modules=p.modules.filter(m=>Object.hasOwn(expansionInputs,m.type))
  const state=new Map(modules.map(m=>[m,{steps:0,remainder:0,at:0}]))
  const read=m=>inputs.get(m.id)
  const get=type=>byType(type)[0]
  function report(m,text,percent=-1){
    const s=state.get(m)
    if(s.text!==text||s.percent!==percent){
      s.text=text;s.percent=percent
      send('device',m.id,text,percent)
    }
  }
  const card=get('microsd'),gps=get('gps'),wifi=get('wifi'),ble=get('ble')
  const sd=card&&virtualCard(card,read(card),report)
  if(card){
    h.set('SD.begin',([cs,spi,speed],l)=>{
      if(!spiReady()||spi?.device!=='SPI')problem(l,'Cần khởi tạo SPI trước khi gắn thẻ.')
      match(cs,card.pins.CS,'CS thẻ',l)
      if(speed>card.params.mhz*1e6)problem(l,'Tốc độ vượt cấu hình thẻ.')
      return sd.begin()
    })
    h.set('SD.cardSize',sd.size)
    h.set('SD.open',sd.open)
  }
  let buffer='',sentenceTime=-1,serial=false,packet='',position={},updated=false
  function uart(){
    if(!serial||sentenceTime>now()||buffer.length)return
    buffer=sentence(read(gps),now())
    sentenceTime=now()+1000
  }
  if(gps){
    h.set('Serial1.begin',([baud,mode,rx,tx],l)=>{
      match(rx,gps.pins.TXD,'RX1',l);match(tx,gps.pins.RXD,'TX1',l)
      match(baud,gps.params.baud,'Baud UART1',l)
      if(mode!==1)problem(l,'Chỉ hỗ trợ SERIAL_8N1.')
      serial=true
    })
    h.set('Serial1.available',()=>{uart();return buffer.length})
    h.set('Serial1.read',()=>{
      uart()
      if(!buffer.length)return -1
      const c=buffer.charCodeAt(0)
      buffer=buffer.slice(1)
      return c
    })
  }
  function gpsCall(kind,method,args,l){
    if(kind==='TinyGPSPlus'&&method==='encode'){
      const c=String.fromCharCode(args[0])
      if(c==='$')packet=''
      if(packet.length<120)packet+=c
      if(c!=='\n')return 0
      position=decodeRMC(packet);packet=''
      updated=!position.error
      report(gps,position.error||position.latitude.toFixed(5)+', '+position.longitude.toFixed(5))
      return +updated
    }
    if(kind==='Location'){
      if(method==='isUpdated')return +updated
      if(method==='isValid')return +(position.latitude!==undefined)
      if(['lat','lng'].includes(method)){updated=false;return position[method==='lat'?'latitude':'longitude']??0}
    }
    problem(l,'Chưa hỗ trợ GPS.'+method+'().')
  }

  function clock(m){
    const s=state.get(m),v=read(m)
    if(s.epoch!==v.epoch){s.epoch=v.epoch;s.offset=now()}
    return new Date(s.epoch+now()-s.offset)
  }
  function extendedCall(kind,ctor,method,args,l){
    if(kind==='File'&&sd)return sd.call(ctor,method,args,l)
    if(gps&&(kind==='TinyGPSPlus'||kind==='Location'))return gpsCall(kind,method,args,l)
    if(kind==='DateTime'&&Object.hasOwn(dateParts,method))return ctor[dateParts[method]]()+(method==='month'?1:0)
    if(kind==='RTC_DS3231'||kind==='RTC_DS1307'){
      const m=get(kind==='RTC_DS3231'?'ds3231':'ds1307')
      if(!m||!i2cReady())problem(l,'Kiểm tra loại RTC và khởi tạo Wire trước.')
      const v=read(m)
      if(method==='begin'){state.get(m).ready=!v.offline;clock(m);return +!v.offline}
      if(!state.get(m).ready||v.offline)problem(l,'RTC không phản hồi trên I2C.')
      if(method==='lostPower'&&m.type==='ds3231')return +v.lost
      if(method==='isrunning'&&m.type==='ds1307')return +!v.lost
      if(method==='now'){
        if(v.lost)problem(l,'RTC mất trạng thái. Hãy đặt lại giờ rồi chạy lại.')
        return {kind:'DateTime',args:clock(m)}
      }
    }
    problem(l,'Không hỗ trợ '+kind+'.'+method+'() trên mạch này.')
  }
  const attached=new Set()
  h.set('ledcAttach',([pin,freq,bits],l)=>{
    if(!byType('sg90').some(m=>m.pins.PWM===pin)||freq!==50||bits!==14)problem(l,'Kiểm tra chân servo, 50 Hz và độ phân giải 14 bit.')
    attached.add(pin);return 1
  })
  h.set('ledcWrite',([pin,duty],l)=>{
    if(!attached.has(pin)||!Number.isFinite(duty)||duty<0||duty>16383)problem(l,'Chưa gán kênh hoặc duty PWM không hợp lệ.')
    const pulse=Math.round(duty*20000/16383)
    if(pulse&&(pulse<999||pulse>2001))problem(l,'Xung ngoài khoảng quy ước mô phỏng 1–2 ms.')
    state.get(byType('sg90').find(m=>m.pins.PWM===pin)).pulse=pulse
    return 1
  })
  h.set('ledcDetach',([pin],l)=>{
    if(!attached.delete(pin))problem(l,'Chân PWM chưa khởi tạo.')
    state.get(byType('sg90').find(m=>m.pins.PWM===pin)).pulse=0
    return 1
  })
  function edge(m,pin,value){
    if(m?.type==='a4988'&&pin===m.pins.STEP&&value&&pins.get(m.pins.EN)===0)
      state.get(m).steps+=pins.get(m.pins.DIR)?1:-1
  }
  function motor(m){
    const s=state.get(m),v=read(m)
    if(m.type==='sg90'){
      const angle=v.angle>=0?v.angle:s.pulse?Math.min(180,Math.max(0,Math.round((s.pulse-1000)*.18))):-1
      report(m,angle<0?'Đã ngắt PWM':(v.angle<0?s.pulse+' µs':'Lệnh thử')+' · '+angle+'°',angle<0?0:Math.round(angle/1.8))
    }else{
      const dt=now()-s.at
      const total=s.remainder+dt*(s.rate??0)
      s.steps+=Math.trunc(total/1000)*(s.reverse?-1:1)
      s.remainder=v.stepRate?total%1000:0;s.at=now();s.rate=v.stepRate;s.reverse=v.reverse
      const mode=v.stepRate?(v.reverse?'Thử lùi':'Thử tiến'):pins.get(m.pins.EN)===0?(pins.get(m.pins.DIR)?'DIR 1':'DIR 0'):'Đã khóa EN'
      report(m,mode+' · '+s.steps+' bước')
    }
  }
  let audioReady=false,audioOn=false
  const channels=modules.filter(m=>m.type==='inmp441'||m.type==='max98357a')
  if(channels.length){
    h.set('pinlab_audio',([rate],l)=>{
      if(rate!==channels[0].params.rate)problem(l,'Tần số không khớp bus I2S.')
      audioReady=true;return 1
    })
    for(const op of ['start','stop'])h.set('i2s_'+op,([bus],l)=>{
      if(!audioReady||bus!==0)problem(l,'Chưa khởi tạo I2S0.')
      audioOn=op==='start';return 0
    })
  }
  function audio(m){
    const v=read(m),running=audioReady&&(v.tone||audioOn)
    if(!running)return report(m,'I2S dừng',0)
    if(!v.tone)return report(m,'Im lặng · 0%',0)
    // 10 ms of a synthetic 1 kHz sine wave on this endpoint only.
    const s=state.get(m),rate=m.params.rate
    if(s.level!==v.level){
      let peak=0
      for(let i=0;i<rate/100;i++)peak=Math.max(peak,Math.abs(Math.sin(2000*Math.PI*i/rate)*v.level))
      s.peak=Math.round(peak);s.level=v.level
    }
    report(m,'1 kHz · Đỉnh '+s.peak+'%',s.peak)
  }

  let connecting=false,started=0,connected=false,radioDemo=false,advertising=false
  function connect(){
    connecting=true;connected=false;started=now();state.get(wifi).timeout=false
  }
  function network(){
    const v=read(wifi)
    if(radioDemo!==v.demo){
      radioDemo=v.demo
      if(v.demo)connect()
      else {connecting=connected=false;state.get(wifi).timeout=false}
    }
    const s=state.get(wifi)
    if(s.timeout&&!connecting)return report(wifi,'Hết thời gian chờ')
    if(v.offline||v.denied){
      if(connected){connected=false;connecting=true;started=now()}
      report(wifi,v.offline?'Đã mất mạng':'Bị từ chối')
    }else if(connecting&&now()-started>=500){
      connected=true;connecting=false;s.since=now()
    }
    if(connected)report(wifi,'192.0.2.1 · Gói mẫu '+(1+Math.floor((now()-s.since)/1000)))
    else if(connecting&&now()-started>=wifi.params.retry*1000){connecting=false;s.timeout=true;report(wifi,'Hết thời gian chờ')}
    else if(!v.offline&&!v.denied)report(wifi,connecting?'Đang kết nối…':s.timeout?'Hết thời gian chờ':'Đã ngắt')
  }
  if(wifi){
    h.set('WiFi.persistent',()=>0);h.set('WiFi.mode',()=>1)
    h.set('WiFi.begin',()=>{connect();return 0})
    h.set('WiFi.status',()=>{network();return connected?3:6})
    h.set('WiFi.localIP',()=>connected?'192.0.2.1':'0.0.0.0')
    h.set('WiFi.disconnect',()=>{connecting=connected=false;return 1})
    h.set('WiFi.reconnect',()=>{connect();return 1})
  }
  if(ble)h.set('pinlab_ble',([on])=>{advertising=!!on})
  function refresh(){
    for(const m of modules){
      const v=read(m)
      switch(m.type){
        case 'ds3231':case 'ds1307':
          report(m,v.offline?'RTC không phản hồi':v.lost?'Mất trạng thái RTC':formatClock(clock(m)));break
        case 'microsd':sd.status();break
        case 'sg90':case 'a4988':motor(m);break
        case 'inmp441':case 'max98357a':audio(m);break
        case 'wifi':network();break
        case 'ble':report(m,advertising||v.advertise?v.client?'Đã đọc GATT · PinLab':'Đang quảng bá':'Ngừng quảng bá');break
      }
    }
  }
  return {extendedCall,edge,refresh,expanded:modules.length>0}
}
