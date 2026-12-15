import {parse,problem,types} from './language.mjs'
import {gpio,pinInfo} from './model.mjs'

const binary=(op,a,b,l)=>{
  if((op==='/'||op==='%')&&b==0)problem(l,'Không thể chia cho 0.')
  switch(op){
    case '+':return a+b
    case '-':return a-b
    case '*':return a*b
    case '/':return a/b
    case '%':return a%b
    case '<<':return a<<b
    case '>>':return a>>b
    case '&':return a&b
    case '|':return a|b
    case '^':return a^b
    case '==':return +(a==b)
    case '!=':return +(a!=b)
    case '<=':return +(a<=b)
    case '>=':return +(a>=b)
    case '<':return +(a<b)
    case '>':return +(a>b)
  }
  problem(l,'Toán tử chưa hỗ trợ: '+op)
}
const cast=(t,x)=>{
  if(t==='String')return String(x)
  if(t==='auto'||t==='void'||t.startsWith('Adafruit_'))return x
  if(t==='bool'||t==='boolean')return +!!x
  if(t==='float'||t==='double')return Number(x)
  if(['uint8_t','byte','unsigned char'].includes(t))return x&255
  if(t==='uint16_t'||t==='word')return x&65535
  if(t==='int16_t'||t==='short')return (x<<16)>>16
  if(t==='int8_t')return (x<<24)>>24
  if(t.startsWith('unsigned')||t==='uint32_t')return x>>>0
  return Math.trunc(x)
}
const width=t=>['char','byte','uint8_t','int8_t','bool'].includes(t)?1:['short','word','int16_t','uint16_t'].includes(t)?2:4
class Scope{
  constructor(parent){this.parent=parent;this.data=new Map()}
  get(id,l){
    for(let s=this;s;s=s.parent)if(s.data.has(id))return s.data.get(id)
    problem(l,'Chưa khai báo “'+id+'”.')
  }
  add(id,cell,l){
    if(this.data.has(id))problem(l,'Khai báo trùng “'+id+'”.')
    this.data.set(id,cell)
  }
}
const constants={true:1,false:0,HIGH:1,LOW:0,INPUT:0,OUTPUT:1,INPUT_PULLUP:2,INPUT_PULLDOWN:3,HEX:16,DEC:10,OCT:8,BIN:2,PI:Math.PI,TWO_PI:2*Math.PI,HALF_PI:Math.PI/2,
  SSD1306_SWITCHCAPVCC:2,SSD1306_WHITE:1,SSD1306_BLACK:0,SSD1306_INVERSE:2,WHITE:1,BLACK:0,
  SPI_MODE0:0,SPI_MODE1:1,SPI_MODE2:2,SPI_MODE3:3,LED_BUILTIN:undefined}
for(const [key,value] of Object.entries({BLACK:0,WHITE:65535,RED:0xf800,GREEN:0x07e0,BLUE:31,CYAN:0x7ff,YELLOW:0xffe0,MAGENTA:0xf81f,ORANGE:0xfc00})){
  constants['ST77XX_'+key]=value
}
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
  if(typeof v==='number'&&!Number.isInteger(v))s=v.toFixed(Math.min(9,Math.max(0,base??2)))
  return s+(method==='println'?'\n':'')
}
function hardware(cfg,send,now,address,revision){
  const h=new Map(), pins=new Map(),modes=new Map(),alerts=new Set()
  const warning=(l,msg)=>{if(!alerts.has(msg)){send('note','Dòng '+l+' · '+msg);alerts.add(msg)}}
  const checkPin=(p,l)=>{
    if(!gpio(cfg.board).includes(p))problem(l,'GPIO '+p+' không có trên bo tham chiếu.')
    const [level,,msg]=pinInfo(cfg.board,p,revision)
    if(level==='error')problem(l,'GPIO '+p+' · '+msg)
    if(level==='warn')warning(l,'GPIO '+p+' · '+msg)
    const busy=Object.keys(cfg.pins).find(k=>cfg.pins[k]===p&&k!=='BLK')
    if(busy)warning(l,'GPIO '+p+' đang nối '+busy+' trên sơ đồ.')
  }
  const match=(p,key,l)=>{
    const q=cfg.pins[key],expected=Number.isInteger(q)?q:-1
    if(p!==expected)problem(l,key+' trong mã là '+p+' nhưng sơ đồ đang dùng '+expected+'. Kiểm tra lại GPIO.')
  }
  h.set('millis',()=>now())
  h.set('micros',()=>now()*1000)
  h.set('random',([a,b])=>b==null?Math.floor(Math.random()*a):Math.floor(a+Math.random()*(b-a)))
  h.set('String',v=>printText('print',v))
  h.set('F',([s])=>s)
  for(const [k,f] of Object.entries(numeric))h.set(k,args=>f(...args))
  h.set('pinMode',([p,m],l)=>{checkPin(p,l);modes.set(p,m);pins.set(p,m===2?1:0);send('pin',p,pins.get(p),m)})
  h.set('digitalRead',([p],l)=>{checkPin(p,l);return pins.get(p)??0})
  h.set('digitalWrite',([p,v],l)=>{
    checkPin(p,l)
    if(modes.get(p)!==1)warning(l,'Chưa đặt GPIO '+p+' thành OUTPUT.')
    pins.set(p,+!!v);send('pin',p,+!!v,modes.get(p))
  })
  h.set('Serial.begin',([baud])=>send('baud',baud))
  for(const m of ['print','println','printf'])h.set('Serial.'+m,(a,l)=>send('serial',printText(m,a,l)))
  let sda=false,cs=false,slave=-1
  h.set('Wire.begin',([data,clock],l)=>{
    if(cfg.screen!=='i2c')problem(l,'Hãy chọn màn hình I2C trên sơ đồ.')
    if(data===undefined)problem(l,'Hãy chỉ rõ Wire.begin(SDA, SCL) theo sơ đồ.')
    match(data,'SDA',l);match(clock,'SCL',l);sda=true;return 1
  })
  h.set('Wire.beginTransmission',([n],l)=>{if(!sda)problem(l,'Cần gọi Wire.begin() trước.');slave=n})
  h.set('Wire.endTransmission',()=>slave===address?0:2)
  h.set('SPI.begin',([clock,miso,data,select=-1],l)=>{
    if(cfg.screen!=='spi')problem(l,'Hãy chọn ST7789 SPI trên sơ đồ.')
    match(clock,'SCL',l);match(data,'SDA',l);if(select!==-1)match(select,'CS',l);cs=true
  })
  const oled=cfg.screen==='i2c'
  const size=oled?[128,cfg.driver==='oled32'?32:64]:[240,240]
  let rotation=0,started=false
  function screen(kind,ctor,m,args,l){
    if((kind==='Adafruit_SSD1306')!==oled||cfg.driver==='wire'&&oled)problem(l,'Chọn đúng loại IC màn hình trong phần cấu hình.')
    if(m==='init'&&!oled){
      if(!cs)problem(l,'Gọi SPI.begin() với các chân đã chọn trước tft.init().')
      if(args[0]!==240||args[1]!==240)problem(l,'Độ phân giải ST7789 phải là 240 × 240.')
      const off=ctor[0]?.device==='SPI'?1:0
      match(ctor[off],'CS',l);match(ctor[off+1],'DC',l);match(ctor[off+2]??-1,'RES',l)
      if((args[2]??0)!==cfg.mode)warning(l,'SPI_MODE trong mã khác cấu hình. Hình mô phỏng không kiểm tra tín hiệu SPI.')
      started=true;return 1
    }
    if(m==='begin'&&oled){
      if(!sda)problem(l,'Gọi Wire.begin() với các chân đã chọn trước oled.begin().')
      if(ctor[0]!==size[0]||ctor[1]!==size[1])problem(l,'Kích thước OLED không khớp cấu hình.')
      if(args[1]!==address)problem(l,'Địa chỉ OLED khác thiết bị ảo.')
      started=true;return 1
    }
    if(m==='width'||m==='height')return size[(m==='height'?1:0)^(rotation%2)]
    if(m==='color565')return ((args[0]&248)<<8)|((args[1]&252)<<3)|(args[2]>>3)
    if(!started)problem(l,'Chưa khởi tạo màn hình bằng '+(oled?'begin()':'init()')+'.')
    if(['print','println','printf'].includes(m)){send('draw','print',printText(m,args,l));return}
    if(!Object.hasOwn(drawArgs,m)||(!oled&&['display','clearDisplay'].includes(m))||(oled&&m==='drawRGBBitmap'))problem(l,'Chưa hỗ trợ phương thức '+m+'() cho màn hình này.')
    if(args.length<drawArgs[m])problem(l,'Thiếu tham số cho '+m+'().')
    if(m==='setRotation')rotation=args[0]&3
    if(m==='drawRGBBitmap'){
      const [x,y,bmp,w,hh]=args
      if(!Array.isArray(bmp)||!Number.isInteger(w)||!Number.isInteger(hh)||w<1||hh<1||w*hh>Math.min(57600,bmp.length))problem(l,'Kích thước ảnh RGB565 không hợp lệ.')
      send('draw',m,x,y,bmp.slice(0,w*hh),w,hh)
    }else{
      if(args.some(v=>typeof v!=='number'||!Number.isFinite(v)))problem(l,'Tham số vẽ phải là số.')
      send('draw',m,...args.map(x=>Math.max(-4096,Math.min(65535,Math.trunc(x)))))
    }
  }
  return {h,screen}
}

export function* simulate(text,cfg,send,now=()=>0,address=Number(cfg.address),revision='unknown'){
  const {globals,funcs}=parse(text)
  const root=new Scope(),statics=new Map()
  for(const [id,value] of Object.entries(constants))if(value!==undefined)root.add(id,{value,lock:true})
  for(const id of ['SPI','Wire','Serial'])root.add(id,{value:{device:id},lock:true})
  const {h,screen}=hardware(cfg,send,now,address,revision)
  let budget=0,depth=0
  const step=l=>{if(++budget>3500000)problem(l,'Quá nhiều lệnh liên tiếp. Thêm delay() hoặc kiểm tra điều kiện dừng.')}

  function* ref(n,s){
    if(n.k==='name')return s.get(n.id,n.l)
    if(n.k==='index'){
      const a=yield* ref(n.base,s),index=yield* value(n.index,s)
      if(!Array.isArray(a.value)||!Number.isInteger(index)||index<0||index>=a.value.length)problem(n.l,'Chỉ số mảng nằm ngoài phạm vi.')
      return {t:a.t,lock:a.lock,get value(){return a.value[index]},set value(x){a.value[index]=x}}
    }
    problem(n.l,'Vế trái phải là một biến.')
  }
  function* many(nodes,s){
    const a=[]
    for(const n of nodes)a.push(yield* value(n,s))
    return a
  }
  function* call(name,args,l){
    const f=funcs.get(name)
    if(!f)problem(l,'Hàm '+name+'() chưa được định nghĩa hoặc chưa hỗ trợ.')
    if(f.params.length!==args.length)problem(l,'Sai số tham số cho '+name+'().')
    if(++depth>60)problem(l,'Gọi hàm lồng quá sâu.')
    const local=new Scope(root)
    f.params.forEach(({id,t},i)=>local.add(id,{value:cast(t,args[i]),t},l))
    const r=yield* execute(f.body,local)
    depth--
    if(r&&r.k!=='return')problem(l,'break hoặc continue nằm ngoài vòng lặp.')
    return cast(f.t,r?.val??0)
  }
  function* value(n,s){
    const {l,k,op}=n
    step(l)
    if(k==='lit')return n.value
    if(k==='name'||k==='index')return (yield* ref(n,s)).value
    if(k==='array')return yield* many(n.items,s)
    if(k==='cast')return cast(n.t,yield* value(n.arg,s))
    if(k==='assign'||op==='++'||op==='--'){
      const cell=yield* ref(n.left||n.arg,s)
      if(cell.lock)problem(l,'Không thể sửa hằng số.')
      const old=cell.value
      const v=k==='assign'?yield* value(n.right,s):1
      const result=op==='='?v:binary(op.slice(0,-1),old,v,l)
      if(typeof result==='string'&&result.length>16384)problem(l,'Chuỗi dài quá giới hạn mô phỏng.')
      cell.value=cast(cell.t,result)
      return k==='post'?old:cell.value
    }
    if(k==='unary'){
      const v=yield* value(n.arg,s)
      return op==='-'?-v:op==='!'?+!v:op==='~'?~v:op==='+'?+v:v
    }
    if(k==='binary'){
      const a=yield* value(n.left,s)
      if(op==='&&')return a?+!!(yield* value(n.right,s)):0
      if(op==='||')return a?1:+!!(yield* value(n.right,s))
      const b=yield* value(n.right,s)
      const v=binary(op,a,b,l)
      if(typeof v==='string'&&v.length>16384)problem(l,'Chuỗi quá dài.')
      return v
    }
    if(k==='ternary')return yield* value((yield* value(n.test,s))?n.yes:n.no,s)
    if(k==='call'){
      const fn=n.fn
      if(fn.id==='sizeof'&&n.args.length===1){
        const cell=yield* ref(n.args[0],s)
        return width(cell.t)*(Array.isArray(cell.value)?cell.value.length:1)
      }
      const args=yield* many(n.args,s)
      let name=fn.id
      if(fn.k==='member'){
        const base=yield* value(fn.base,s)
        if(base?.kind)return screen(base.kind,base.args,name,args,l)
        if(typeof base==='string'&&name==='length')return base.length
        if(!base?.device)problem(l,'Đối tượng chưa hỗ trợ phương thức '+name+'().')
        name=base.device+'.'+name
      }
      if(name==='delay'||name==='delayMicroseconds'||name==='yield'){
        const ms=name==='yield'?0:args[0]/(name==='delay'?1:1000)
        if(!Number.isFinite(ms)||ms<0||ms>2147483647)problem(l,'Thời gian chờ không hợp lệ.')
        budget=0;yield ms;return 0
      }
      if(h.has(name))return h.get(name)(args,l)??0
      if(types.has(name))return cast(name,args[0])
      return yield* call(name,args,l)
    }
    problem(l,'Biểu thức chưa được hỗ trợ.')
  }
  function* execute(n,s){
    step(n.l)
    switch(n.k){
      case 'block':{
        const local=new Scope(s)
        for(const sub of n.items){const r=yield* execute(sub,local);if(r)return r}
        break
      }
      case 'decl':{
        for(const item of n.items){
          const {id,ctor,array}=item
          if(statics.has(item)){s.add(id,statics.get(item),n.l);continue}
          const args=ctor?yield* many(ctor,s):[]
          let v=item.value?yield* value(item.value,s):args[0]??(n.t==='String'?'':0)
          if(n.t.startsWith('Adafruit_'))v={kind:n.t,args}
          else if(array){
            const size=item.size?yield* value(item.size,s):v.length
            if(!Number.isInteger(size)||size<0||size>65000)problem(n.l,'Kích thước mảng phải từ 0 đến 65000.')
            if(item.value&&!Array.isArray(v))problem(n.l,'Cần danh sách phần tử trong dấu { }.')
            const values=Array.isArray(v)?v:[]
            if(values.length>size)problem(n.l,'Quá nhiều phần tử trong mảng.')
            v=Array.from({length:size},(_,i)=>cast(n.t,values[i]??0))
          }else v=cast(n.t,v)
          const cell={value:v,t:n.t,lock:n.flags.some(x=>x.startsWith('const'))}
          s.add(id,cell,n.l)
          if(n.flags.includes('static'))statics.set(item,cell)
        }
        break
      }
      case 'do':yield* value(n.arg,s);break
      case 'if':{
        const branch=(yield* value(n.test,s))?n.yes:n.no
        if(branch)return yield* execute(branch,new Scope(s))
        break
      }
      case 'loop':{
        const scope=new Scope(s)
        if(n.init)yield* execute(n.init,scope)
        while(!n.test||(yield* value(n.test,scope))){
          const r=yield* execute(n.body,new Scope(scope))
          if(r?.k==='return')return r
          if(r?.k==='break')break
          if(n.step)yield* value(n.step,scope)
        }
        break
      }
      case 'return':return {k:'return',val:n.arg?yield* value(n.arg,s):0}
      case 'break':case 'continue':return {k:n.k}
    }
  }
  for(const g of globals)yield* execute(g,root)
  yield* call('setup',[],1)
  if(!funcs.get('loop').body.items.length)return
  for(;;){
    budget=0
    yield* call('loop',[],1)
    yield -1
  }
}
