import {extensions,validParameters,isFixedPin} from '../modules/index.mjs'
import {preset, boards, gpio} from './boards.mjs'
import {catalog, registerPersonal, busLabels, typeOf, addrHex, MAX_MODULES} from './catalog.mjs'

export const newId = () => 'p'+crypto.randomUUID()
export const newCode = () => ({source:'generated',text:null,baseHash:null})
export const legacyKey = (cfg,revision) => 'PinLab:code:2:'+JSON.stringify([cfg,revision])
export const busFor = (p,m) => p.buses.find(b=>b.id===m.busId)
export const byId = (p,id) => p.modules.find(m=>m.id===id)
export const nameOf = p => p.name || 'Mạch ESP32'

export function modulePins(p,m){
  const {GND,VCC,...other}=m.pins
  const pins=VCC?{GND,VCC}:GND?{GND}:{}
  const bus=busFor(p,m)
  if(bus) for(const [line,label] of Object.entries(busLabels[bus.kind])) pins[label]=bus.lines[line]
  if(catalog[m.type].requiresMiso)pins.MISO=bus.lines.MISO
  return {...pins,...other}
}
export function asLegacy(p,m=p.modules[0]){
  const cfg=preset(p.board.id, m.type==='st7789'?'spi':'i2c')
  cfg.pins=modulePins(p,m)
  if(m.type==='st7789') Object.assign(cfg,{mode:m.params.mode,polarity:m.params.polarity})
  if(m.type==='ssd1306') Object.assign(cfg,{driver:'oled'+m.params.height,address:addrHex(m.params.address)})
  return cfg
}
export function fromLegacy(cfg,revision='unknown',draft=null,createId=newId){
  const spi=cfg.screen==='spi'
  const {SCL,SDA,...pins}=cfg.pins
  const type=typeOf(cfg), params={...catalog[type].params}
  if(spi) Object.assign(params,{mode:cfg.mode,polarity:cfg.polarity})
  if(type==='ssd1306') {
    if(!/^(0x3[cd]|6[01])$/i.test(String(cfg.address))) throw Error('Địa chỉ OLED không hợp lệ')
    Object.assign(params,{height:cfg.driver==='oled64'?64:32,address:Number(cfg.address)})
  }
  const id=cfg.screen+'0'
  return assertProject({
    schemaVersion:2,projectId:createId(),board:{id:cfg.board,revision:cfg.board==='s3'?revision:'unknown'},
    buses:[{id,kind:cfg.screen,lines:spi?{SCK:SCL,MOSI:SDA}:{SDA,SCL}}],
    modules:[{id:spi?'tft1':'oled1',type,version:1,busId:id,params,pins,position:{x:420,y:40}}],
    code:draft===null?newCode():{source:'user',text:draft,baseHash:null}
  })
}

// Each signal has exactly one mutable owner, even when a bus is shared.
export function endpoints(p){
  const list=[]
  for(const bus of p.buses){
    const labels={...busLabels[bus.kind]}
    if(bus.kind==='spi'&&'MISO' in bus.lines)labels.MISO='MISO'
    for(const [line,key] of Object.entries(labels)){
      list.push({id:bus.id+'.'+line,key,owner:bus.lines,field:line,targets:p.modules.filter(m=>m.busId===bus.id&&(line!=='MISO'||catalog[m.type].requiresMiso)),value:bus.lines[line]})
    }
  }
  for(const m of p.modules) for(const [key,value] of Object.entries(m.pins)){
    if(!isFixedPin(m,key)) list.push({id:m.id+'.'+key,key,owner:m.pins,field:key,targets:[m],value})
  }
  return list
}
export function setPin(p,m,key,value){
  const slot=endpoints(p).find(s=>s.key===key&&s.targets.includes(m))
  if(!slot) throw Error('Không thể sửa chân nguồn')
  slot.owner[slot.field]=value
}
const nextId = (p,type) => {
  let i=1
  while(byId(p,type+i) || p.buses.some(b=>b.id===type+i)) i++
  return type+i
}
export function removeModule(p,id) {
  p.modules=p.modules.filter(m=>m.id!==id)
  p.buses=p.buses.filter(b=>p.modules.some(m=>m.busId===b.id))
  for(const b of p.buses)if(b.kind==='spi'&&!p.modules.some(m=>catalog[m.type].requiresMiso))delete b.lines.MISO
  p.locked=p.locked?.filter(key=>endpoints(p).some(e=>e.id===key)) ?? []
}
export function freePins(p){
  const used=new Set(endpoints(p).map(e=>e.value))
  return boards[p.board.id].pool.filter(n=>!used.has(n))
}
export function addModule(p,type,copy=null){
  if(p.modules.length>=MAX_MODULES) throw Error('Tối đa '+MAX_MODULES+' module mỗi dự án.')
  const def=catalog[type], props={...def.params,...copy?.params}
  let bus=p.buses.find(b=>b.kind===def.bus)
  if(def.bus&&!bus){
    const cfg=def.bus==='i2s'?{pins:{}}:preset(p.board.id,def.bus)
    const available=freePins(p)
    const lines={}
    for(const [line,key] of Object.entries(busLabels[def.bus])){
      const n=available.includes(cfg.pins[key])?cfg.pins[key]:available[0]
      lines[line]=n??'none'
      if(n!==undefined)available.splice(available.indexOf(n),1)
    }
    bus={id:byId(p,def.bus+'0')?nextId(p,def.bus):def.bus+'0',kind:def.bus,lines}
    p.buses.push(bus)
  }
  if(def.requiresMiso&&!('MISO' in bus.lines))bus.lines.MISO=freePins(p)[0]??'none'
  if(def.bus==='i2s'&&!copy)props.rate=p.modules.find(o=>o.busId===bus.id)?.params.rate??props.rate
  if(type==='ssd1306'){
    props.address=[60,61].find(n=>!p.modules.some(m=>m.params.address===n))??60
  }
  const m={id:nextId(p,def.spec?'custom':type),type,version:1,busId:bus?.id??null,params:props,
    pins:{...def.pins},position:{x:420,y:40}}
  if(def.spec)m.spec=structuredClone(def.spec)
  while(p.modules.some(o=>Math.abs(o.position.y-m.position.y)<170))m.position.y+=250
  if(copy) m.name=((copy.name||def.title).slice(0,35)+' · sao')
  p.modules.push(m)
  const free=freePins(p)
  if(!copy) for(const k of Object.keys(m.pins))if(m.pins[k]==='none')m.pins[k]=free.shift()??'none'
  return m
}
export function changeBoard(p,id){
  p.board={id,revision:'unknown'}
  const changes=[]
  for(const e of endpoints(p)){
    if(Number.isInteger(e.value)&&!gpio(id).includes(e.value)){
      changes.push(e.id+' · GPIO '+e.value)
      e.owner[e.field]='none'
      p.locked=(p.locked||[]).filter(v=>v!==e.id)
    }
  }
  return changes
}

// Parse untrusted files into a bounded, versioned data model. No extension code is loaded.
function requireValue(ok,label){
  if(!ok)throw Error('Dự án không hợp lệ · '+label)
}
const identifier = s => typeof s==='string' && /^[a-zA-Z][\w-]{0,63}$/.test(s) && !Object.hasOwn(Object.prototype,s)
function shape(obj,fields,where){
  requireValue(obj && Object.getPrototypeOf(obj)===Object.prototype && Object.keys(obj).every(k=>fields.includes(k)),where)
}
function validName(s){return s===undefined || (typeof s==='string' && s.length<=48 && !!s.trim() && !/[\x00-\x1f]/.test(s))}
const pin = n => n==='none'||(Number.isInteger(n)&&n>=0&&n<=99)
export function assertProject(p){
  shape(p,['schemaVersion','projectId','board','modules','buses','code','name','locked'],'trường gốc')
  requireValue(p.schemaVersion===2 && identifier(p.projectId)&&validName(p.name),'phiên bản, ID hoặc tên')
  shape(p.board,['id','revision'],'bo')
  requireValue(['c3','s3'].includes(p.board.id) && (p.board.revision==='unknown'||(p.board.id==='s3'&&['v10','v11'].includes(p.board.revision))),'bo hoặc phiên bản')
  requireValue(Array.isArray(p.modules)&&p.modules.length>0&&p.modules.length<=MAX_MODULES,'số thiết bị')
  requireValue(Array.isArray(p.buses)&&p.buses.length<=3,'số bus')
  const ids=new Set(),kinds=new Set()
  for(const obj of [...p.buses,...p.modules]){
    requireValue(identifier(obj?.id)&&!ids.has(obj.id),'ID trùng hoặc không hợp lệ')
    ids.add(obj.id)
  }
  for(const m of p.modules){
    if(Object.hasOwn(m,'spec')){
      requireValue(typeof m.type==='string'&&/^user[a-f0-9]{16}$/.test(m.type),'mã hồ sơ cá nhân')
      registerPersonal(m.spec,m.type)
    }else requireValue(!String(m.type).startsWith('user'),'thiếu hồ sơ cá nhân')
  }
  for(const b of p.buses){
    shape(b,['id','kind','lines'],'bus')
    requireValue(Object.hasOwn(busLabels,b.kind)&&typeof b.kind==='string'&&!kinds.has(b.kind)&&p.modules.some(m=>m.busId===b.id),'PinLab hỗ trợ một bus đang dùng mỗi loại')
    kinds.add(b.kind)
    const fields=Object.keys(busLabels[b.kind])
    if(b.kind==='spi'&&p.modules.some(m=>m.busId===b.id&&catalog[m.type]?.requiresMiso))fields.push('MISO')
    shape(b.lines,fields,'dây bus')
    requireValue(fields.every(k=>pin(b.lines[k])),'chân bus')
  }
  for(const m of p.modules){
    shape(m,['id','type','version','name','busId','position','params','pins','spec'],'module')
    requireValue(typeof m.type==='string'&&Object.hasOwn(catalog,m.type)&&m.version===1&&validName(m.name),'module hoặc phiên bản chưa hỗ trợ')
    const def=catalog[m.type]
    requireValue(def.bus?busFor(p,m)?.kind===def.bus:m.busId===null,'thiếu hoặc sai bus')
    shape(m.position,['x','y'],'vị trí')
    requireValue([m.position.x,m.position.y].every(n=>Number.isFinite(n)&&n>=0&&n<=5000),'tọa độ')
    shape(m.pins,Object.keys(def.pins),'chân module')
    for(const [k,defaultValue] of Object.entries(def.pins)){
      const v=m.pins[k]
      requireValue(isFixedPin(m,k)?v===defaultValue:pin(v)||(m.type==='st7789'&&({BLK:['omit','logic'],CS:['omit','gnd']}[k]||[]).includes(v)),'chân '+k)
    }
    shape(m.params,Object.keys(def.params),'tham số')
    if(extensions[m.type]||def.spec)requireValue(validParameters(def,m.params),'tham số '+def.title)
    const a=m.params
    if(m.type==='st7789')requireValue(a.width===240&&a.height===240&&[0,3].includes(a.mode)&&['HIGH','LOW'].includes(a.polarity),'ST7789')
    if(m.type==='ssd1306')requireValue(a.width===128&&[32,64].includes(a.height)&&[60,61].includes(a.address),'địa chỉ hoặc kích thước OLED')
  }
  shape(p.code,['text','baseHash','source'],'mã')
  requireValue(p.code.source==='generated'?p.code.text===null:p.code.source==='user'&&typeof p.code.text==='string'&&p.code.text.length<=170000,'bản nháp')
  requireValue(p.code.baseHash===null||typeof p.code.baseHash==='string'&&p.code.baseHash.length<=64,'phiên bản mã')
  if(p.locked!==undefined){
    const allowed=new Set(endpoints(p).map(e=>e.id))
    requireValue(Array.isArray(p.locked)&&p.locked.length<=allowed.size&&p.locked.every(id=>allowed.has(id)),'khóa chân')
  }
  return p
}
export function readProject(text){
  if(new TextEncoder().encode(text).length>1048576)throw Error('Tệp vượt giới hạn 1 MB')
  let p
  try{p=JSON.parse(text)}catch{throw Error('Không đọc được JSON. Hãy kiểm tra tệp.')}
  return assertProject(p)
}

export function exportJSON(project){
  return JSON.stringify(assertProject(project),null,2)
}
export async function importFile(file){
  if(file.size>1048576)throw Error('Giới hạn tệp dự án là 1 MB')
  return readProject(await file.text())
}
