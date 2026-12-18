import {peripherals} from './peripherals.mjs'
import {problem} from '../language.mjs'
import {gpio,pinInfo} from '../core/boards.mjs'
import {endpoints} from '../core/project.mjs'
import {titleOf} from '../core/catalog.mjs'

const numeric={abs:Math.abs,min:Math.min,max:Math.max,sin:Math.sin,cos:Math.cos,sqrt:Math.sqrt,pow:Math.pow,round:Math.round,floor:Math.floor,ceil:Math.ceil,tan:Math.tan,
  sq:x=>x*x,radians:x=>x*Math.PI/180,degrees:x=>x*180/Math.PI,constrain:(x,a,b)=>Math.max(a,Math.min(x,b)),map:(x,a,b,c,d)=>Math.trunc((x-a)*(d-c)/(b-a))+c}
const drawArgs={fillScreen:1,clearDisplay:0,display:0,drawPixel:3,drawLine:5,drawFastHLine:4,drawFastVLine:4,drawRect:5,fillRect:5,fillRoundRect:6,drawRoundRect:6,drawCircle:4,fillCircle:4,drawTriangle:7,fillTriangle:7,setCursor:2,setTextSize:1,setTextColor:1,setTextWrap:1,setRotation:1,invertDisplay:1,drawRGBBitmap:5}
function printText(method,values,l){
  const [v='',base]=values
  if(method==='printf'){
    let j=1
    return String(v).replace(/%([-+0 ]?)(\d{0,3})(?:\.(\d{1,2}))?[lh]*([diufXxcs%])/g,(_,flag,w,f,k)=>{
      if(k==='%')return '%'
      if(j>=values.length)problem(l,'Thiếu đối số cho printf().')
      const x=values[j++]
      let s=k==='f'?Number(x).toFixed(Number(f??6)):k==='s'?String(x):k==='c'?String.fromCharCode(x):k.toLowerCase()==='x'?(x>>>0).toString(16):String(Math.trunc(x))
      if(k==='X')s=s.toUpperCase()
      return s.padStart(Number(w),flag==='0'?'0':' ')
    })
  }
  let s=String(v)
  if(typeof v==='number' && Number.isInteger(v) && [2,8,10,16].includes(base))s=v.toString(base).toUpperCase()
  if(typeof v==='number'&&(!Number.isInteger(v)||base===1))s=v.toFixed(Math.min(9,Math.max(0,base??2)))
  return s+(method==='println'?'\n':'')
}

export function hardware(p,send,now,inputs){
  const board=p.board.id,points=endpoints(p)
  const h=new Map(),pins=new Map(),modes=new Map(),alerts=new Set()
  const objects=new WeakMap(),samples=new Map()
  const byType=type=>p.modules.filter(m=>m.type===type)
  const i2c=p.buses.find(b=>b.kind==='i2c'),spi=p.buses.find(b=>b.kind==='spi')
  let i2cStarted=false,spiStarted=false,slave=-1,seed=1
  const warn=(line,msg,id=null)=>{
    if(!alerts.has(msg)){send('note',id,'Dòng '+line+' · '+msg);alerts.add(msg)}
  }
  const {extendedCall,edge,refresh,expanded}=peripherals({p,send,now,inputs,pins,h,byType,match,spiReady:()=>spiStarted,i2cReady:()=>i2cStarted})
  function checkPin(n,l){
    if(!gpio(board).includes(n))problem(l,'GPIO '+n+' không có trên bo tham chiếu.')
    const [level,,msg]=pinInfo(board,n,p.board.revision)
    if(level==='error')problem(l,'GPIO '+n+' · '+msg)
    if(level==='warn')warn(l,'GPIO '+n+' · '+msg)
    const slot=points.find(e=>e.value===n)
    if(slot&&!['OUT','IN','DATA','SIG','CS','BLK','PWM','STEP','DIR','EN'].includes(slot.key)){
      warn(l,'GPIO '+n+' đang nối '+slot.key+' trên sơ đồ.',slot.targets[0].id)
    }
    return slot?.targets[0]
  }
  function match(actual,expected,key,l){
    if(actual!==expected)problem(l,key+' trong mã là '+actual+' nhưng sơ đồ đang dùng '+expected+'. Kiểm tra lại GPIO.')
  }
  function setPin(n,v,m){
    const value=+!!v
    if(pins.get(n)!==value)send('pin',m?.id??null,n,value,modes.get(n))
    if(pins.get(n)!==value)edge(m,n,value)
    pins.set(n,value)
  }
  h.set('millis',()=>Math.trunc(now())>>>0)
  h.set('micros',()=>Math.trunc(now()*1000)>>>0)
  h.set('random',([a,b])=>{
    seed=seed*16807%2147483647
    const value=seed/2147483647
    return b==null?Math.floor(value*a):Math.floor(a+value*(b-a))
  })
  h.set('String',v=>printText('print',v))
  h.set('F',([s])=>s)
  h.set('isnan',([v])=>+Number.isNaN(v))
  for(const [k,f] of Object.entries(numeric))h.set(k,args=>f(...args))
  h.set('pinMode',([n,mode],l)=>{
    const m=checkPin(n,l)
    if(m?.type==='button'&&mode===1)problem(l,'GPIO '+n+' đang nối nút nhấn, không thể đặt OUTPUT.')
    modes.set(n,mode)
    setPin(n,mode===2,m)
  })
  h.set('digitalRead',([n],l)=>{
    const m=checkPin(n,l)
    if(m?.type==='button'){
      const v=inputs.get(m.id).pressed?0:1
      setPin(n,v,m)
      return v
    }
    return pins.get(n)??0
  })
  h.set('digitalWrite',([n,v],l)=>{
    const m=checkPin(n,l)
    if(m?.type==='button'||m?.type==='dht22')problem(l,'GPIO '+n+' đang nối '+titleOf(p,m)+'.')
    if(modes.get(n)!==1)warn(l,'Chưa đặt GPIO '+n+' thành OUTPUT.',m?.id)
    setPin(n,v,m)
  })
  h.set('Serial.begin',([baud])=>send('baud',null,baud))
  for(const m of ['print','println','printf'])h.set('Serial.'+m,(a,l)=>send('serial',null,printText(m,a,l)))
  h.set('Wire.begin',([data,clock],l)=>{
    if(!i2c)problem(l,'Chưa có bus I2C trên sơ đồ.')
    match(data,i2c.lines.SDA,'SDA',l)
    match(clock,i2c.lines.SCL,'SCL',l)
    i2cStarted=true
    return 1
  })
  h.set('Wire.beginTransmission',([n],l)=>{
    if(!i2cStarted)problem(l,'Cần gọi Wire.begin() trước.')
    slave=n
  })
  h.set('Wire.endTransmission',()=>{
    const ok=slave>=8&&slave<=119&&p.modules.some(m=>m.busId===i2c?.id&&
      (m.params.address!=null?m.params.address===slave&&!inputs.get(m.id)?.offline:inputs.get(m.id)?.address===slave))
    slave=-1
    return ok?0:2
  })
  h.set('SPI.begin',([clock,miso,data,select=-1],l)=>{
    if(!spi)problem(l,'Chưa có bus SPI trên sơ đồ.')
    match(clock,spi.lines.SCK,'SCL (SCK)',l)
    if('MISO' in spi.lines)match(miso,spi.lines.MISO,'MISO',l)
    match(data,spi.lines.MOSI,'SDA (MOSI)',l)
    if(select!==-1&&!p.modules.some(m=>m.busId===spi.id&&m.pins.CS===select))problem(l,'CS không khớp sơ đồ.')
    spiStarted=true
  })

  function dht(ctor,method,args,l){
    const m=byType('dht22').find(device=>device.pins.DATA===ctor[0])
    if(!m||ctor[1]!==22)problem(l,'DHT22 không khớp GPIO DATA hoặc loại cảm biến trên sơ đồ.')
    if(method==='begin'){objects.set(ctor,m);return}
    if(!objects.has(ctor))problem(l,'Cần gọi begin() cho DHT22 trước khi đọc.')
    if(!['readTemperature','readHumidity'].includes(method))problem(l,'Chưa hỗ trợ phương thức DHT.'+method+'().')
    if(args.length>(method==='readTemperature'?1:0))problem(l,'Chưa hỗ trợ ép đọc DHT22.')
    let sample=samples.get(m.id)
    if(!sample||now()-sample.time>=2000){
      sample={...inputs.get(m.id),time:now()}
      samples.set(m.id,sample)
      send('sample',m.id,sample.offline?null:sample.temperatureC,sample.offline?null:sample.humidity)
    }
    if(sample.offline)return NaN
    if(method==='readHumidity')return sample.humidity
    return args[0]?sample.temperatureC*1.8+32:sample.temperatureC
  }

  function screen(kind,ctor,m,args,l){
    if(kind==='DHT')return dht(ctor,m,args,l)
    if(!kind.startsWith('Adafruit_'))return extendedCall(kind,ctor,m,args,l)
    const oled=kind==='Adafruit_SSD1306'
    if(m==='init'&&!oled){
      if(!spiStarted)problem(l,'Gọi SPI.begin() trước tft.init().')
      if(args[0]!==240||args[1]!==240)problem(l,'Độ phân giải ST7789 phải là 240 × 240.')
      const off=ctor[0]?.device==='SPI'?1:0
      const device=byType('st7789').find(d=>(Number.isInteger(d.pins.CS)?d.pins.CS:-1)===ctor[off])
      if(!device)problem(l,'Không có ST7789 khớp CS trên bus SPI.')
      match(ctor[off+1],device.pins.DC,'DC',l)
      match(ctor[off+2]??-1,device.pins.RES,'RES',l)
      if((args[2]??0)!==device.params.mode)problem(l,'SPI_MODE không khớp '+titleOf(p,device)+'. Cần SPI_MODE'+device.params.mode+'.')
      objects.set(ctor,{device,rotation:0})
      return 1
    }
    if(m==='begin'&&oled){
      if(!i2cStarted)problem(l,'Gọi Wire.begin() trước oled.begin().')
      const device=byType('ssd1306').find(d=>d.busId===i2c.id&&d.params.address===args[1])
      if(!device)problem(l,'Địa chỉ OLED không khớp thiết bị trên bus I2C.')
      if(ctor[0]!==128||ctor[1]!==device.params.height)problem(l,'Kích thước OLED không khớp cấu hình.')
      objects.set(ctor,{device,rotation:0})
      return 1
    }
    if(m==='color565')return ((args[0]&248)<<8)|((args[1]&252)<<3)|(args[2]>>3)
    const view=objects.get(ctor)
    if(!view)problem(l,'Chưa khởi tạo màn hình bằng '+(oled?'begin()':'init()')+'.')
    const {device}=view
    if(m==='width'||m==='height')return device.params[(m==='height')!==!!(view.rotation%2)?'height':'width']
    const draw=(...values)=>send('draw',device.id,...values)
    if(['print','println','printf'].includes(m)){draw('print',printText(m,args,l));return}
    if(!Object.hasOwn(drawArgs,m)||(!oled&&['display','clearDisplay'].includes(m))||(oled&&m==='drawRGBBitmap'))problem(l,'Chưa hỗ trợ phương thức '+m+'() cho màn hình này.')
    if(args.length<drawArgs[m])problem(l,'Thiếu tham số cho '+m+'().')
    if(m==='setRotation')view.rotation=args[0]&3
    if(m==='drawRGBBitmap'){
      const [x,y,bmp,w,hh]=args
      if(!Array.isArray(bmp)||!Number.isInteger(w)||!Number.isInteger(hh)||w<1||hh<1||w*hh>Math.min(57600,bmp.length))problem(l,'Kích thước ảnh RGB565 không hợp lệ.')
      draw(m,x,y,bmp.slice(0,w*hh),w,hh)
    }else{
      if(args.some(v=>typeof v!=='number'||!Number.isFinite(v)))problem(l,'Tham số vẽ phải là số.')
      draw(m,...args.map(x=>Math.max(-4096,Math.min(65535,Math.trunc(x)))))
    }
  }
  return {h,screen,refresh,expanded}
}
