// Arduino sketch subset. Only parsed nodes are evaluated, never source text.
export function problem(line,message){
  const e=new Error(message); e.line=line; throw e
}
const word=/^[A-Za-z_]\w*$/
export const types=new Set('void int signed unsigned short long int8_t int16_t int32_t uint8_t uint16_t uint32_t uint64_t int64_t size_t byte word char bool boolean String float double auto TinyGPSPlus RTC_DS3231 RTC_DS1307 DateTime File DHT Adafruit_ST7789 Adafruit_SSD1306'.split(' '))
const qualifiers=new Set(['static','const','constexpr','volatile','register'])
const allowed=new Set(['TinyGPSPlus.h','SD.h','RTClib.h','esp_arduino_version.h','driver/i2s.h','WiFi.h','BLEDevice.h','BLEServer.h','BLEUtils.h','Arduino.h','DHT.h','SPI.h','Wire.h','Adafruit_GFX.h','Adafruit_ST7789.h','Adafruit_SSD1306.h','math.h','stdint.h','cmath','stdio.h','stdlib.h'])
const levels=[
 ['=','+=','-=','*=','/=','%=','^=','&=','|=','<<=','>>='],['?'],['||'],['&&'],['|'],['^'],['&'],['==','!='],['<','>','<=','>='],['<<','>>'],['+','-'],['*','/','%']
]
const precedence=new Map(levels.flatMap((list,i)=>list.map(s=>[s,i+1])))
function tokenize(input){
  if(input.length>170000)problem(1,'Bản mô phỏng hỗ trợ tối đa 170.000 ký tự.')
  const re=/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|0[xX][a-fA-F0-9]+[uUlL]*|0[bB][01]+[uUlL]*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[ufUlLF]*|[a-zA-Z_]\w*|<<=|>>=|\+\+|--|&&|\|\||<<|>>|[<>+*/%&|^!=-]=|[-+*%<>&|=!~^?:,;(){}\[\]./]/gy
  const tokens=[]
  let pos=0,line=1
  while(pos<input.length){
    re.lastIndex=pos
    const token=re.exec(input)?.[0]
    if(!token)problem(line,'Ký tự không hợp lệ hoặc chuỗi chưa đóng ở “'+input.slice(pos,pos+12)+'”.')
    if(!/^\s|^\/[/*]/.test(token))tokens.push({v:token,line})
    pos=re.lastIndex
    line+=token.split('\n').length-1
    if(tokens.length>65000)problem(line,'Đoạn mã quá lớn để mô phỏng.')
  }
  tokens.push({v:'<EOF>',line})
  return tokens
}
function preprocess(text){
  return text.replace(/^[ \t]*#\s*([a-z]+)[ \t]*(.*)$/gmi,(full,cmd,rest,idx)=>{
    const line=text.slice(0,idx).split('\n').length
    if(cmd==='include'){
      const header=rest.match(/^[<"]([^>"]+)[>"]/)?.[1]
      if(!allowed.has(header))problem(line,'Chưa hỗ trợ thư viện '+(header||rest)+'.')
      return ''
    }
    const def=rest.replace(/\/\/.*$/,'').trim().match(/^(\w+)\s+(.+)$/)
    if(cmd==='define'&&def)return 'const auto '+def[1]+' = '+def[2]+';'
    problem(line,'Chưa hỗ trợ chỉ thị #'+cmd+'.')
  })
}
export function parse(source){
  const tokens=tokenize(preprocess(source.replace(/\r\n?/g,'\n')))
  let i=0
  const globals=[],funcs=new Map()
  const peek=(offset=0)=>tokens[i+offset]?.v
  const line=()=>tokens[i].line
  const take=()=>{if(peek()==='<EOF>')problem(line(),'Mã kết thúc sớm. Kiểm tra dấu ngoặc.');return tokens[i++].v}
  const eat=v=>{if(peek()!==v)return false;take();return true}
  const need=v=>{if(!eat(v))problem(v===';'?tokens[i-1]?.line||line():line(),'Thiếu “'+v+'” trước '+(peek()==='<EOF>'?'cuối tệp':'“'+peek()+'”')+'.')}
  const ident=()=>{if(!word.test(peek()))problem(line(),'Cần một tên hợp lệ.');return take()}
  const isType=()=>types.has(peek())||qualifiers.has(peek())
  function type(){
    const flags=[]
    while(qualifiers.has(peek()))flags.push(take())
    if(!types.has(peek()))problem(line(),'Kiểu dữ liệu chưa hỗ trợ: '+peek()+'.')
    let t=take()
    if(['unsigned','signed','long','short'].includes(t)){
      while(['int','long','short','char'].includes(peek()))t+=' '+take()
    }
    return {t,flags}
  }
  function args(end){
    const a=[]
    if(eat(end))return a
    do{
      a.push(expr())
    }while(eat(',')&&peek()!==end)
    need(end);return a
  }
  function first(){
    const l=line(),op=take()
    let v
    if(op==='('){
      if(types.has(peek()) && (peek(1)===')'||['unsigned','long'].includes(peek()))){
        const {t}=type();need(')');v={k:'cast',t,arg:first(),l}
      }else {v=expr();need(')')}
    }else if(['!','-','+','~','++','--','&'].includes(op)){
      v={k:'unary',op,arg:first(),l}
    }else if(/^["']/.test(op)){
      let value=op.slice(1,-1).replace(/\\(x[0-9a-fA-F]{2}|.)/g,(_,s)=>s.startsWith('x')?String.fromCharCode(parseInt(s.slice(1),16)):({n:'\n',r:'\r',t:'\t','0':'\0'})[s]??s)
      v={k:'lit',value:op[0]==="'"?value.charCodeAt(0):value,l}
    }else if(/^\d|^\.\d/.test(op)){
      const n=Number(op.replace(/^0[xX].+|[ulUfFL]+$/g,s=>/^0[xX]/.test(s)?s.replace(/[uUlL]+$/,''):''))
      if(!Number.isFinite(n))problem(l,'Số không hợp lệ.')
      v={k:'lit',value:n,l}
    }else if(word.test(op))v={k:'name',id:op,l}
    else problem(l,'Biểu thức không hợp lệ tại “'+op+'”.')
    while(true){
      if(eat('('))v={k:'call',fn:v,args:args(')'),l}
      else if(eat('.'))v={k:'member',base:v,id:ident(),l}
      else if(eat('[')){v={k:'index',base:v,index:expr(),l};need(']')}
      else if(['++','--'].includes(peek()))v={k:'post',arg:v,op:take(),l}
      else return v
    }
  }
  function expr(min=1){
    let left=first()
    while((precedence.get(peek())||0)>=min){
      const l=line(),op=take(),p=precedence.get(op)
      if(op==='?'){
        const yes=expr();need(':');left={k:'ternary',test:left,yes,no:expr(1),l}
      }else left={k:p===1?'assign':'binary',op,left,right:expr(p===1?p:p+1),l}
    }
    return left
  }
  function decl(top=false){
    const l=line(),{t,flags}=type(),items=[]
    do{
      const id=ident()
      if(top&&peek()==='('&&t!=='DHT'&&!t.startsWith('Adafruit_')&&(peek(1)===')'||types.has(peek(1))||qualifiers.has(peek(1)))){
        take()
        const params=[]
        if(peek()==='void'&&peek(1)===')')take()
        if(peek()!==')')do{
          const param=type()
          params.push({...param,id:ident()})
        }while(eat(','))
        need(')')
        if(eat(';'))return null
        if(funcs.has(id))problem(l,'Hàm '+id+' được định nghĩa hai lần.')
        if(peek()!=='{')need('{')
        const body=statement()
        funcs.set(id,{id,params,body,l,t})
        return null
      }
      let array=false,size=null,value=null,ctor=null
      if(eat('[')){array=true;if(peek()!==']')size=expr();need(']')}
      eat('PROGMEM')
      if(eat('='))value=eat('{')?{k:'array',items:args('}'),l}:expr()
      else if(eat('('))ctor=args(')')
      items.push({id,array,size,value,ctor})
    }while(eat(','))
    need(';')
    return {k:'decl',t,flags,items,l}
  }
  function condition(){need('(');const n=expr();need(')');return n}
  function statement(){
    const l=line()
    if(eat(';'))return {k:'empty',l}
    if(eat('{')){
      const items=[]
      while(!eat('}')){
        if(peek()==='<EOF>')problem(l,'Khối lệnh thiếu dấu } đóng.')
        items.push(statement())
      }
      return {k:'block',items,l}
    }
    if(eat('if')){
      const test=condition(),yes=statement(),no=eat('else')?statement():null
      return {k:'if',test,yes,no,l}
    }
    if(eat('while'))return {k:'loop',test:condition(),body:statement(),l}
    if(eat('for')){
      need('(')
      const init=eat(';')?null:isType()?decl():{k:'do',arg:expr(),l}
      if(init?.k==='do')need(';')
      const test=peek()===';'?null:expr();need(';')
      const step=peek()===')'?null:expr();need(')')
      return {k:'loop',init,test,step,body:statement(),l}
    }
    if(['return','break','continue'].includes(peek())){
      const k=take(),arg=peek()!==';'&&k==='return'?expr():null
      need(';');return {k,arg,l}
    }
    if(isType())return decl()
    const arg=expr();need(';')
    return {k:'do',arg,l}
  }
  while(peek()!=='<EOF>'){
    if(eat(';'))continue
    if(!isType())problem(line(),'Cần khai báo biến hoặc hàm. Chưa hỗ trợ “'+peek()+'”.')
    const g=decl(true)
    if(g)globals.push(g)
  }
  if(!funcs.has('setup'))problem(1,'Thiếu hàm void setup() { ... }.')
  if(!funcs.has('loop'))problem(tokens.at(-1).line,'Thiếu hàm void loop() { ... }.')
  return {globals,funcs}
}
