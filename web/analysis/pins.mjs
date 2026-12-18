import {pinInfo} from '../core/boards.mjs'
import {addModule,assertProject,endpoints,newId,newCode} from '../core/project.mjs'
import {validate} from '../core/validate.mjs'
import {catalog} from '../core/catalog.mjs'

// This scanner deliberately supports a small, explicit set of compile-time predicates.
function condition(raw,board){
  const expr=raw.replace(/\/\/.*$/,'').trim()
  const m=expr.match(/^(!?)\s*(?:defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)|(\w+))$/)
  if(!m)return null
  const key=m[2]||m[3]||m[4]
  const target=key.match(/^CONFIG_IDF_TARGET_ESP32(S3|C3)$/)?.[1]?.toLowerCase()
  const value=key==='1'?true:key==='0'?false:target&&board?target===board:null
  return value===null?null:m[1]?!value:value
}
function branches(lines,board,map,issues){
  const stack=[]
  let active=true
  const blank=s=>s.replace(/[^\n]/g,' ')
  const clean=lines.join('\n').replace(/\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g,blank).split('\n')
  const code=lines.map((line,i)=>{
    const match=clean[i].match(/^\s*#\s*(ifdef|ifndef|if|elif|else|endif)\b(.*)$/)
    if(!match){
      if(!active)clean[i]=''
      return active?line:''
    }
    clean[i]=''
    const [,op,expr]=match
    if(op.startsWith('if'))stack.push({parent:active,taken:false,unknown:false})
    const frame=stack.at(-1)
    if(!frame)throw Error('Chỉ thị điều kiện thiếu #if.')
    if(op==='endif'){active=stack.pop().parent;return ''}
    let test=op==='else'?true:condition(expr,board)
    if(op==='ifndef'&&test!==null)test=!test
    if(frame.parent&&!frame.taken&&test===null){
      frame.unknown=true
      issues.push({...map[i],message:'Chưa rõ điều kiện '+line.trim().slice(0,80)+'. Bỏ qua các nhánh liên quan.'})
    }
    active=frame.parent&&!frame.taken&&!frame.unknown&&test===true
    if(active)frame.taken=true
    return ''
  })
  if(stack.length)throw Error('Thiếu #endif.')
  return {code:code.join('\n'),clean}
}

export function inspectPins(bundle,board){
  const {map,lines}=bundle,issues=[...bundle.issues]
  const {clean,code}=branches(lines,board,map,issues)
  const defs=new Map(),rows=[],types=new Set(),devices=new Map(),roles=new Map()
  const starts=[]
  let offset=0
  clean.forEach((line,i)=>{
    starts.push(offset);offset+=line.length+1
    const re=/(?:#\s*define\s+(\w+)\s+|(?:constexpr|const)\s+(?:(?:unsigned|signed|static|const)\s+)*(?:int|uint\d+_t|int\d+_t|auto|byte|long|short)\s+(\w+)\s*=\s*)(-?(?:0x[\da-f]+|\w+))[ \t]*(?=;|$)/gi
    for(const m of line.matchAll(re)){
      const key=m[1]||m[2],old=defs.get(key)
      defs.set(key,{expr:m[3],...map[i],ambiguous:!!old&&(old.ambiguous||old.expr!==m[3])})
    }
  })
  function resolve(raw){
    let expr=raw?.trim()||''
    const declarations=[]
    for(let i=0;i<12;i++){
      const d=defs.get(expr)
      if(!d)break
      declarations.push({path:d.path,line:d.line})
      if(d.ambiguous)return {declarations}
      expr=d.expr
    }
    const literal=expr.replace(/^GPIO_NUM_(\d+)$/,'$1').replace(/^SPI_MODE([03])$/,'$1')
    const value=/^(?:0x[0-9a-f]+|0|-?[1-9]\d*)$/i.test(literal)?Number(literal):undefined
    return {value,declarations}
  }
  function emit(key,arg,loc,signal=true){
    if(rows.length>=256)throw Error('Quá nhiều tín hiệu. Hãy phân tích theo thư mục nhỏ hơn.')
    const {value,declarations}=resolve(arg)
    const row={key,expression:arg||'?',value,declarations,...loc,signal}
    if(signal&&board&&value!==undefined&&value!==-1){
      const [severity,,reason]=pinInfo(board,value)
      if(reason)Object.assign(row,{severity,reason})
      if(severity==='error')issues.push({...loc,message:key+' · '+reason})
    }
    if(signal&&value===undefined&&key!=='SPI.SS'&&key!=='SPI.MISO'){
      issues.push({...loc,message:'Chưa giải được hằng hoặc biểu thức của '+key+'.'})
    }
    if(!roles.has(key))roles.set(key,new Set())
    roles.get(key).add(value)
    rows.push(row)
  }
  // Match literal argument lists only. Skip expressions with nested calls.
  const text=clean.join('\n')
  let i=0
  for(const m of text.matchAll(/\b(?:(Adafruit_ST7789|Adafruit_SSD1306|DHT)\s+(\w+)|(\w+)\s*\.\s*(begin|init)|(pinMode|digitalWrite|digitalRead))\s*\(([^();{}]{0,500})\)/g)){
    while(i+1<starts.length&&starts[i+1]<=m.index)i++
    const [,type,instance,obj,method,gpio,args]=m,loc=map[i]
    const a=args.split(',').map(x=>x.trim())
    if(type==='Adafruit_ST7789'){
      if(types.has('st7789'))issues.push({...loc,message:'Nhiều màn ST7789. Chưa thể tách từng instance.'})
      types.add('st7789');devices.set(instance,type)
      if(a[0]==='&SPI')a.shift()
      if(a.length<2||a.length>3){issues.push({...loc,message:'Chưa hỗ trợ constructor ST7789 này.'});continue}
      emit('TFT.CS',a[0],loc);emit('TFT.DC',a[1],loc);emit('TFT.RST',a[2],loc)
    }else if(type==='Adafruit_SSD1306'){
      if(types.has('ssd1306'))issues.push({...loc,message:'Nhiều OLED. Chưa tách được từng thiết bị.'})
      types.add('ssd1306');devices.set(instance,type)
      emit('OLED.W',a[0],loc,false);emit('OLED.H',a[1],loc,false)
      if(a[3]&&a[3]!=='-1')issues.push({...loc,message:'Chưa hỗ trợ OLED có chân reset riêng.'})
      if(a[2]!=='&Wire')issues.push({...loc,message:'Chưa xác minh bus Wire của OLED.'})
    }else if(type==='DHT'&&a[1]==='DHT22'){
      if(types.has('dht22'))issues.push({...loc,message:'Nhiều DHT22. Chưa tách được từng cảm biến.'})
      types.add('dht22');emit('DHT.DATA',a[0],loc)
    }else if(gpio){
      emit(gpio+'('+a[0]+')',a[0],loc)
    }else if(method==='init'&&(devices.get(obj)==='Adafruit_ST7789'||/^tft$/i.test(obj))){
      types.add('st7789')
      emit('TFT.W',a[0],loc,false);emit('TFT.H',a[1],loc,false);emit('TFT.MODE',a[2],loc,false)
    }else if(method==='begin'){
      if(obj==='SPI'){
        emit('SPI.SCK',a[0],loc);emit('SPI.MISO',a[1],loc);emit('SPI.MOSI',a[2],loc)
        if(a[3])emit('SPI.SS',a[3],loc)
      }else if(obj==='Wire'){
        emit('I2C.SDA',a[0],loc);emit('I2C.SCL',a[1],loc)
      }else if(obj==='SD'){
        types.add('microsd');emit('SD.CS',a[0],loc)
        if(a[1]&&a[1]!=='SPI')issues.push({...loc,message:'Thẻ dùng bus SPI chưa xác định.'})
      }else if(obj==='Serial1'){
        emit('UART1.RX',a[2],loc);emit('UART1.TX',a[3],loc)
      }else if(devices.get(obj)==='Adafruit_SSD1306')emit('OLED.ADDR',a[1],loc,false)
    }
  }
  const values={}
  for(const [key,set] of roles){
    if(set.size===1)values[key]=[...set][0]
    else{
      for(const row of rows.filter(r=>r.key===key))row.conflict=true
      issues.push({message:'Có nhiều giá trị cho '+key+'. Xem từng vị trí trong mã.'})
    }
  }
  if(types.size&&roles.has('UART1.RX'))issues.push({message:'Chưa xác định thiết bị UART1 để thêm vào mạch.'})
  if(!board)issues.push({message:'Hãy chọn chip để đối chiếu.'})
  const notices=[]
  const project=board&&types.size?propose(board,types,values,issues,notices):null
  return {code,rows,issues,notices,project,values,types:[...types]}
}

function propose(board,types,v,issues,notices){
  const p={schemaVersion:2,projectId:newId(),board:{id:board,revision:'unknown'},modules:[],buses:[],name:'Mạch từ firmware',code:newCode()}
  for(const type of types)addModule(p,type)
  // Never preserve GPIO chosen by addModule. Every free endpoint is replaced.
  for(const e of endpoints(p))e.owner[e.field]='none'
  function pin(key){
    const n=v[key]
    if(Number.isInteger(n)&&n>=0&&n<=99)return n
    if(!issues.some(x=>x.message.endsWith('của '+key+'.')))issues.push({message:'Chưa rõ '+key+'. Cần khai báo chân trong mã.'})
    return 'none'
  }
  for(const b of p.buses){
    for(const line in b.lines)b.lines[line]=pin(b.kind.toUpperCase()+'.'+line)
  }
  for(const m of p.modules){
    if(m.type==='st7789'){
      m.pins.RES=pin('TFT.RST');m.pins.DC=pin('TFT.DC')
      m.pins.CS=v['TFT.CS']===-1?'omit':pin('TFT.CS')
      m.pins.BLK='omit'
      notices.push('BLK chưa rõ, để trống. Kiểm tra riêng đèn nền và mức điện áp trước khi đấu dây.')
      if(v['TFT.W']!==240||v['TFT.H']!==240)issues.push({message:'Cần ST7789 đúng 240 × 240.'})
      if(![0,3].includes(v['TFT.MODE']))issues.push({message:'Cần xác định SPI_MODE0 hoặc SPI_MODE3 trong init().'})
      else m.params.mode=v['TFT.MODE']
    }
    if(m.type==='microsd')m.pins.CS=pin('SD.CS')
    if(m.type==='dht22')m.pins.DATA=pin('DHT.DATA')
    if(m.type==='ssd1306'){
      if(v['OLED.W']!==128||![32,64].includes(v['OLED.H'])||![60,61].includes(v['OLED.ADDR']))issues.push({message:'Chưa rõ kích thước hoặc địa chỉ OLED được hỗ trợ.'})
      else Object.assign(m.params,{address:v['OLED.ADDR'],height:v['OLED.H']})
    }
  }
  if(issues.length)return null
  for(const x of validate(assertProject(p))){
    if(x.level==='error')issues.push({message:x.title+' · '+x.message})
    else notices.push(x.title+' · '+x.message)
  }
  if(issues.length)return null
  p.name=p.modules.map(m=>catalog[m.type].title).join(' + ').slice(0,48)
  return p
}
