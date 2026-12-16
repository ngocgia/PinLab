import {boards, pinInfo} from './boards.mjs'
import {titleOf, addrHex, catalog} from './catalog.mjs'
import {endpoints, assertProject} from './project.mjs'

export const blocking = issues => issues.some(i=>i.level==='error')
const title = {absent:'Chân chưa xác minh',ram:'Bộ nhớ PSRAM',usb:'USB tích hợp',strap:'Chân khởi động',uart:'Dùng chung UART0',rgb:'LED RGB trên bo'}
const targetOf = slot => slot.targets.map(m=>({id:m.id,key:slot.key}))
const issue = (code,title,message,targets,level='error') => ({code,title,message,targets,level,keys:targets.map(t=>t.key)})

// Unspecified capacities are not treated as free resources.
export function resourceIssues(profiles,limits={}){
  const results=[],used=new Map()
  for(const {id,voltage,requiresDriver,hasDriver,resources={}} of profiles){
    const target=[{id,key:'VCC'}]
    if(voltage!==3.3)results.push(issue(voltage==null?'UNVERIFIED_PROFILE':'LEVEL_MISMATCH','Kiểm tra mức tín hiệu','Chỉ dùng thiết bị đã xác minh tương thích 3,3 V.',target))
    if(requiresDriver&&!hasDriver)results.push(issue('DRIVER_REQUIRED','Cần mạch điều khiển','Chưa có driver phù hợp cho tải này.',target))
    for(const [kind,count] of Object.entries(resources)){
      used.set(kind,(used.get(kind)||0)+count)
      if(!Number.isInteger(limits[kind])||used.get(kind)>limits[kind])results.push(issue('RESOURCE_EXHAUSTED','Thiếu tài nguyên '+kind,'Đã vượt giới hạn hoặc chưa xác minh số kênh.',target))
    }
  }
  return results
}
// Current ST7789 profiles are write-only. A future SPI reader must declare its input line.
export function spiReadIssues(bus,devices,definitions){
  const readers=devices.filter(m=>definitions[m.type]?.requiresMiso)
  if(!readers.length||Number.isInteger(bus.lines.MISO))return []
  return [issue('SPI_MISO_REQUIRED','Thiếu MISO','Thiết bị đọc dữ liệu cần chân MISO.',readers.map(m=>({id:m.id,key:'MISO'})))]
}
export function validate(p){
  assertProject(p)
  const board=p.board.id,rev=p.board.revision
  const issues=resourceIssues(p.modules.map(m=>({...catalog[m.type],id:m.id})))
  const busy=new Map(),groups=new Map()
  const uart=board==='s3' && (p.buses.some(b=>b.kind==='i2c')||p.modules.some(m=>m.type==='dht22'))
  for(const slot of endpoints(p)){
    const n=slot.value,targets=targetOf(slot)
    if(n==='none'){
      issues.push(issue('PIN_MISSING','Thiếu chân '+slot.key,'Gán GPIO cho '+slot.targets.map(m=>titleOf(p,m)).join(', ')+'.',targets))
      continue
    }
    if(!Number.isInteger(n))continue
    if(!busy.has(n))busy.set(n,[])
    busy.get(n).push(slot)
    const [level,type,message]=pinInfo(board,n,rev)
    if(level==='ok'||level==='note')continue
    if(!groups.has(message))groups.set(message,{level,type,targets:[],nums:[]})
    const g=groups.get(message)
    g.targets.push(...targets)
    if(!g.nums.includes(n))g.nums.push(n)
  }
  for(const [n,slots] of busy)if(slots.length>1){
    const names=slots.map(e=>e.targets.map(m=>titleOf(p,m)).join(' / ')+' · '+e.key)
    issues.push(issue('PIN_CONFLICT','Trùng GPIO '+n,names.join(' và ')+'. Chọn chân riêng cho mỗi tín hiệu.',slots.flatMap(targetOf)))
  }
  for(const [message,g] of groups){
    const collision=g.type==='uart'&&uart
    issues.push(issue(collision?'UART_BUSY':g.type.toUpperCase(),title[g.type]+' · GPIO '+g.nums.sort((a,b)=>a-b).join(', '),
      collision?'Mã I2C hoặc DHT22 trên S3 dùng Serial qua UART0. Hãy chuyển các dây này sang GPIO khác.':message,g.targets,collision?'error':g.level))
  }
  for(const b of p.buses){
    const devices=p.modules.filter(m=>m.busId===b.id)
    if(b.kind==='i2c')for(const n of [60,61]){
      const group=devices.filter(m=>m.params.address===n)
      if(group.length>1)issues.push(issue('I2C_ADDRESS_CONFLICT','Trùng địa chỉ '+addrHex(n),
        group.map(m=>titleOf(p,m)).join(', ')+' dùng chung địa chỉ. Chỉ đổi nếu module hỗ trợ.',group.map(m=>({id:m.id,key:'address'}))))
    }
    if(b.kind==='spi')issues.push(...spiReadIssues(b,devices,catalog))
    if(b.kind==='spi'&&devices.length>1){
      const exclusive=devices.filter(m=>['omit','gnd'].includes(m.pins.CS))
      if(exclusive.length)issues.push(issue('SPI_EXCLUSIVE','SPI cần CS riêng','Mỗi màn hình phải có chân CS điều khiển được. Nếu module không có CS, hãy dùng riêng bus.',exclusive.map(m=>({id:m.id,key:'CS'}))))
    }
  }
  return issues.sort((a,b)=>(a.level==='warn')-(b.level==='warn'))
}
export function suggestPins(project){
  const p=structuredClone(project),pending=[],changes=[],unresolved=[],busy=new Set()
  const {id,revision}=p.board,b=boards[id]
  const slots=endpoints(p)
  const locked=s=>p.locked?.includes(s.id)
  for(const s of slots.filter(locked))busy.add(s.value)
  for(const s of slots){
    if(locked(s)||['omit','logic','gnd'].includes(s.value))continue
    if(s.value==='none'||busy.has(s.value)||!['ok','note'].includes(pinInfo(id,s.value,revision)[0]))pending.push(s)
    else busy.add(s.value)
  }
  for(const s of pending){
    const primary={RES:16,DC:17}[s.key]
    const n=[primary,...b.pool].find(n=>Number.isInteger(n)&&!busy.has(n)&&pinInfo(id,n,revision)[0]==='ok')
    const name=s.targets.map(m=>titleOf(p,m)).join(' / ')+' · '+s.key
    if(n===undefined){unresolved.push(name);continue}
    busy.add(n)
    s.owner[s.field]=n
    changes.push({name,from:s.value,to:n})
  }
  return {project:p,changes,unresolved,issues:validate(p)}
}
