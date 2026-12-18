import {bareBoard} from './sim/bare.mjs'
import {isSimulatable} from './core/catalog.mjs'
import {parse,problem,types} from './language.mjs'
import {fromLegacy} from './core/project.mjs'
import {validate} from './core/validate.mjs'
import {defaultInputs} from './core/inputs.mjs'
import {adaptHardware} from './sim/adapter.mjs'
import {hardware} from './sim/devices.mjs'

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
  if(t==='DateTime'||t==='File'||t==='auto'||t==='void'||t.startsWith('Adafruit_'))return x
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
const constants={SERIAL_8N1:1,WIFI_STA:1,WL_CONNECTED:3,FILE_WRITE:'w',FILE_READ:'r',FILE_APPEND:'a',I2S_NUM_0:0,ESP_OK:0,DHT22:22,NAN:NaN,true:1,false:0,HIGH:1,LOW:0,INPUT:0,OUTPUT:1,INPUT_PULLUP:2,INPUT_PULLDOWN:3,HEX:16,DEC:10,OCT:8,BIN:2,PI:Math.PI,TWO_PI:2*Math.PI,HALF_PI:Math.PI/2,
  SSD1306_SWITCHCAPVCC:2,SSD1306_WHITE:1,SSD1306_BLACK:0,SSD1306_INVERSE:2,WHITE:1,BLACK:0,
  SPI_MODE0:0,SPI_MODE1:1,SPI_MODE2:2,SPI_MODE3:3,LED_BUILTIN:undefined}
for(const [key,value] of Object.entries({BLACK:0,WHITE:65535,RED:0xf800,GREEN:0x07e0,BLUE:31,CYAN:0x7ff,YELLOW:0xffe0,MAGENTA:0xf81f,ORANGE:0xfc00})){
  constants['ST77XX_'+key]=value
}
// The compatibility API retains V1 event tuples for examples and older callers.
export function* simulate(text,cfg,send,now=()=>0,address=Number(cfg.address),revision='unknown'){
  const p=fromLegacy(cfg,revision),inputs=defaultInputs(p)
  if(p.modules[0].type==='i2c-scan')inputs.get(p.modules[0].id).address=address
  yield* simulateProject(text,p,(kind,id,...args)=>send(kind,...args),now,inputs)
}

export function* simulateProject(text,project,send,now=()=>0,inputs=defaultInputs(project)){
  if(project?.standalone===true)project=bareBoard(project.board?.id)
  const error=project.standalone?null:validate(project).find(i=>i.level==='error')
  if(error)problem(0,error.title+' · '+error.message)
  if(!isSimulatable(project))problem(0,'Mạch có module chỉ hỗ trợ cấu hình và sinh mã.')
  const {globals,funcs}=parse(adaptHardware(text,project))
  const root=new Scope(),statics=new Map()
  for(const [id,value] of Object.entries(constants))if(value!==undefined)root.add(id,{value,lock:true})
  for(const id of ['SPI','Wire','Serial','Serial1','SD','WiFi'])root.add(id,{value:{device:id},lock:true})
  const {h,screen,refresh,expanded}=hardware(project,send,now,inputs)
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
    if(k==='member'&&n.id==='location'){
      const gps=yield* value(n.base,s)
      if(gps?.kind==='TinyGPSPlus')return {kind:'Location',args:gps.args}
    }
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
        if(expanded)refresh()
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
          if(['TinyGPSPlus','RTC_DS3231','RTC_DS1307','DHT'].includes(n.t)||n.t.startsWith('Adafruit_'))v={kind:n.t,args}
          else if(array){
            if(n.t==='char'&&typeof v==='string')v=Array.from(v+'\0',c=>c.charCodeAt(0))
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
  const empty=!funcs.get('loop').body.items.length
  if(empty&&!expanded)return
  for(;;){
    budget=0
    yield* call('loop',[],1)
    if(expanded)refresh()
    yield empty?50:-1
  }
}
