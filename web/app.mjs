import {openFirmware} from './ui/firmware-import.mjs'
import {choices,library} from './ui/library.mjs'
import {thermometer,fieldKit} from './core/examples.mjs'
import {boards,preset,label,signals} from './core/boards.mjs'
import {catalog,titleOf,isSimulatable,hasSingleDisplay} from './core/catalog.mjs'
import {byId,fromLegacy,addModule,removeModule,setPin,endpoints,modulePins,changeBoard,nameOf,assertProject} from './core/project.mjs'
import {validate,suggestPins} from './core/validate.mjs'
import {historyFor} from './core/history.mjs'
import {projectStore,fork} from './core/storage.mjs'
import {guide} from './guide.mjs'
import {icon} from './icons.mjs'
import {$,all,modal,popup,confirmChange,notify,download,opt,esc,glyph} from './ui/common.mjs'
import {projectMenu,presets,modulePicker,moduleOptions} from './ui/projects.mjs'
import {pinPanel,physical} from './ui/pins.mjs'
import {viewport} from './ui/viewport.mjs'
import {wiring,bindCanvas,layout} from './ui/wiring.mjs'
import {editorActions} from './ui/editor.mjs'

const compact=matchMedia('(max-width:700px), (min-width:901px) and (max-width:1080px)')
const art=$('artboard'),stage=$('stage')
let store,history,selected,issues,picked='',saved=false
const read=()=>history.current
const current=()=>byId(read(),selected)
const fit=viewport(()=>{picked='';highlight()})

function save(){
  try{
    store.save(read())
    saved=true
    $('saved').textContent='Đã lưu trên máy'
    $('saved').title='Tự lưu trong trình duyệt này'
  }catch(e){
    if(saved||!history.canUndo)notify(e.message.includes('thẻ khác')?e.message:'Không thể lưu. Hãy tải JSON trước khi đóng trang.')
    saved=false
    $('saved').textContent='Chưa lưu · Tải JSON'
    $('saved').title='Mở dự án để lưu thành bản sao hoặc tải tệp'
  }
  $('saved').classList.toggle('unsaved',!saved)
  return saved
}
function start(p){
  if(history&&!saved && !confirm('Dự án hiện tại chưa lưu. Hãy hủy và tải JSON để giữ dữ liệu, hoặc tiếp tục mở dự án khác.'))return
  history=historyFor(assertProject(p))
  selected=p.modules[0].id
  fit();render();save()
}
function commit(p,id=selected,focus){
  history.commit(assertProject(p))
  selected=byId(p,id)?id:p.modules[0].id
  render(focus);save()
}
function edit(fn,focus){
  const next=structuredClone(read())
  fn(next,byId(next,selected))
  commit(next,selected,focus)
}
function select(id,key){
  selected=id
  render(key==='address'?'address':key?'pin-'+key:'')
  if(key){
    picked=key;highlight()
    $(key==='address'?'address':'pin-'+key)?.scrollIntoView({block:'nearest'})
  }
}
function backup(switchToCopy=false){
  try{
    const p=read(),other=fork(p,nameOf(p).slice(0,36)+' · bản sao')
    store.save(other)
    if(switchToCopy)start(other)
    else store.open(p.projectId)
    return true
  }catch{notify('Không tạo được bản sao. Nháp gốc được giữ nguyên.');return false}
}

function render(focus){
  const p=read(),m=current()
  issues=validate(p)
  picked=''
  $('projectName').textContent=nameOf(p)
  $('undo').disabled=!history.canUndo
  $('redo').disabled=!history.canRedo
  $('board').value=p.board.id
  $('moduleLabel').textContent='Module · '+p.modules.length
  $('reset').hidden=!!catalog[m.type].internal
  document.querySelector('.modulePick .device>svg').outerHTML=icon(glyph(m.type))
  $('screen').innerHTML=choices(p).map(([key,def])=>opt(key,def.title+(def.bus&&key!=='i2c-scan'?' · '+def.bus.toUpperCase():''),m.type)).join('')
  $('openStudio').innerHTML=isSimulatable(p)?icon('play')+'Viết & chạy':icon('code')+'Viết mã'
  $('modules').hidden=p.modules.length===1
  $('modules').innerHTML=p.modules.map(o=>`<button data-select="${o.id}" aria-pressed="${m===o}">${icon(glyph(o.type),16)}${esc(titleOf(p,o))}</button>`).join('')+
    '<button id="arrange" title="Sắp xếp lại vị trí module">'+icon('layout',16)+'Xếp gọn</button>'
  all('[data-select]').forEach(b=>b.onclick=()=>select(b.dataset.select))
  $('arrange').onclick=()=>{edit(layout);fit()}
  pinPanel(p,m,issues,highlight)
  messages()
  physical(p)
  draw()
  if(focus)$(focus)?.focus({preventScroll:true})
}
function messages(){
  $('messages').innerHTML=issues.length?issues.map((i,j)=>`<div class="alert ${i.level}">${icon(i.level,22)}
    <div><h3><button class="target" data-issue="${j}">${esc(i.title)}</button></h3><p>${esc(i.message)}</p></div>
    ${!j?'<button id="fix">'+icon('wand')+'Gợi ý chân</button>':''}</div>`).join(''):
    `<div class="alert ok">${icon('ok',22)}<div><h3>Không phát hiện xung đột GPIO</h3><p>Kiểm tra nguồn, mức logic 3,3 V và nhãn chân thực tế. Chưa tính tổng dòng tải.</p></div></div>`
  all('[data-issue]').forEach(b=>b.onclick=()=>{
    const {id,key}=issues[b.dataset.issue].targets[0]
    select(id,key)
  })
  if($('fix'))$('fix').onclick=()=>{
    const {project,changes,unresolved,issues:left}=suggestPins(read())
    const html=(changes.length?'<ul>'+changes.map(c=>'<li>'+esc(c.name)+' · '+label(c.from)+' thành '+label(c.to)+'</li>').join('')+'</ul>':'<p>Không thể tự đổi các chân đã khóa, địa chỉ hoặc CS chưa xác minh.</p>')+
      (changes.some(c=>boards[project.board.id].jtag.includes(c.to))?'<p>Gợi ý có dùng chân JTAG ngoài. Chỉ áp dụng nếu bạn không dùng bộ gỡ lỗi trên các chân đó.</p>':'')+
      (unresolved.length?'<p>Không đủ chân trống cho '+esc(unresolved.join(', '))+'</p>':'')+
      (left.length?'<p>Còn cần kiểm tra · '+esc(left.map(i=>i.title).join(', '))+'</p>':'<p>Không còn xung đột GPIO sau khi đổi.</p>')
    if(changes.length)confirmChange('Xem trước đổi chân',html,()=>commit(project))
    else popup('Gợi ý chân','wand',html)
  }
}
function draw(p=read(),bounds){
  art.innerHTML=wiring(p,selected,issues,compact.matches,bounds)
  if(bounds)return
  all('.line').forEach(g=>{
    const {line:key,id=selected}=g.dataset
    g.onmouseenter=()=>highlight(key,id)
    g.onmouseleave=()=>highlight()
    g.onclick=()=>{
      if(id!==selected)return select(id,key)
      picked=picked===key?'':key
      highlight()
    }
    g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.onclick()}}
    g.onfocus=()=>highlight(key,id)
    g.onblur=()=>highlight()
  })
  highlight()
}
function highlight(key=picked,id=selected){
  for(const g of all('.line')){
    const match=(g.dataset.id||selected)===id&&g.dataset.line===key
    g.classList.toggle('faded',!!key&&!match)
    g.classList.toggle('lit',match)
  }
  all('.pin').forEach(row=>row.classList.toggle('lit',id===selected&&key===row.dataset.pin))
  const val=modulePins(read(),byId(read(),id))[key]
  $('hint').innerHTML=icon('info')+esc(key&&signals[key]?key+' · '+label(val)+' · '+(key==='VCC'?'Kiểm tra yêu cầu nguồn trên module':signals[key]):
    hasSingleDisplay(read())?'Nối theo tên chân, không theo vị trí trên hình.':'Kéo để di chuyển module · Chọn dây để xem chân')
}

$('pinRows').onchange=e=>{
  const {value,dataset,id}=e.target
  edit((p,m)=>setPin(p,m,dataset.key,/^\d+$/.test(value)?Number(value):value),id)
}
$('pinRows').onclick=e=>{
  const key=e.target.closest('[data-lock]')?.dataset.lock
  if(key)edit(p=>{
    const keys=new Set(p.locked)
    if(keys.has(key))keys.delete(key);else keys.add(key)
    p.locked=[...keys]
  })
}
$('extra').onchange=e=>{
  const {value,id}=e.target
  edit((p,m)=>{
    if(id==='driver'){
      const type=value==='wire'?'i2c-scan':'ssd1306'
      m.params=type==='i2c-scan'?{}:{width:128,height:value==='oled64'?64:32,address:m.params.address??60}
      if(m.type!==type)delete m.name
      m.type=type
    }else if(e.target.dataset.param){
      const key=e.target.dataset.param
      const picked=catalog[m.type].options[key].choices.find(([v])=>String(v)===value)
      if(!picked)return
      m.params[key]=picked[0]
      if(key==='rate'&&catalog[m.type].bus==='i2s'){
        for(const other of p.modules)if(other.busId===m.busId)other.params.rate=picked[0]
      }
    }else m.params[id]=id==='address'?Number(value):value
  },id)
}
$('physical').onchange=e=>edit(p=>p.board.revision=e.target.value,'revision')
$('mode').onchange=e=>edit((p,m)=>m.params.mode=Number(e.target.value),'mode')
$('board').onchange=e=>{
  const next=structuredClone(read()),board=e.target.value
  e.target.value=read().board.id
  const lost=changeBoard(next,board)
  const usePreset=hasSingleDisplay(next)
  const info=lost.length?'Chân không có trên bo mới · '+esc(lost.join(', ')):'Có thể giữ các GPIO đang dùng.'
  confirmChange('Đổi sang '+boards[board].name,'<p>'+info+'</p><p>Giữ mã nháp. Các chân không còn trên bo sẽ chuyển sang chưa gán.</p>'+
    (usePreset?'<label class="check"><input id="defaults" type="checkbox" checked>Dùng bộ chân mẫu của bo mới</label>':''),()=>{
    if(usePreset&&$('defaults').checked)resetPins(next,next.modules[0])
    commit(next)
  },'Đổi bo')
}
function resetPins(p,m){
  const kind=catalog[m.type].bus
  if(catalog[m.type].emit){
    const slots=endpoints(p).filter(e=>e.targets.includes(m)&&!p.locked?.includes(e.id))
    const busy=new Set(endpoints(p).filter(e=>!slots.some(s=>s.id===e.id)).map(e=>e.value))
    const free=boards[p.board.id].pool.filter(n=>!busy.has(n))
    for(const e of slots)e.owner[e.field]=free.shift()??'none'
    return
  }
  if(!kind){
    const k=Object.keys(m.pins).find(k=>!['GND','VCC'].includes(k))
    m.pins[k]='none'
    m.pins[k]=suggestPins(p).project.modules.find(x=>x.id===m.id).pins[k]
    return
  }
  for(const [k,v] of Object.entries(preset(p.board.id,kind).pins))if(!['GND','VCC'].includes(k))setPin(p,m,k,v)
  if(m.type==='st7789')m.params.mode=3
}
$('reset').onclick=()=>confirmChange('Đặt lại chân','<p>Các chân trên bus chung cũng sẽ được đặt lại cho mọi module cùng bus.</p>',()=>edit(resetPins))
$('screen').onchange=e=>{
  const type=e.target.value
  const p=structuredClone(read())
  removeModule(p,selected)
  const m=addModule(p,type)
  if(hasSingleDisplay(p))resetPins(p,m)
  layout(p)
  commit(p,m.id)
}
$('projects').onclick=()=>projectMenu(read(),store,start,commit)
$('saved').onclick=()=>{if(!saved)$('projects').click()}
$('library').onclick=()=>library(read(),commit,start,render)
$('add').onclick=()=>modulePicker(read(),commit,start)
$('presets').onclick=()=>presets(start)
$('editModule').onclick=()=>{
  const p=structuredClone(read())
  moduleOptions(p,byId(p,selected),commit)
}
$('docs').onclick=()=>popup('Tài liệu kỹ thuật','book',guide(read().board.id)+
  '<h3>Thiết bị V3.2</h3>'+Object.values(catalog).map(d=>'<p><a href="'+d.docs+'" target="_blank" rel="noopener">'+d.title+'</a> · '+d.note+'</p>').join('')+
  '<p>Một bus mỗi loại. Hai thiết bị I2C dùng chung dây phải khác địa chỉ. Các màn SPI dùng chung cần CS riêng. <a target="_blank" rel="noopener" href="https://learn.adafruit.com/working-with-i2c-devices/address-conflicts">Adafruit · I2C</a> · <a target="_blank" rel="noopener" href="https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/spi_master.html">Espressif · SPI</a></p>')
$('download').onclick=()=>{
  const wrap=document.createElement('div')
  wrap.innerHTML=wiring(read(),selected,issues)
  const svg=wrap.firstElementChild
  const {width,height}=svg.viewBox.baseVal
  const notes=issues.map(i=>i.title)
  notes.push('Sơ đồ logic · Đối chiếu tên chân trước khi nối')
  svg.setAttribute('viewBox','0 0 '+width+' '+(height+notes.length*26+15))
  svg.setAttribute('style','background:#0e1218')
  notes.forEach((note,i)=>svg.insertAdjacentHTML('beforeend',`<text x="30" y="${height+18+i*26}" fill="#cad6df" font-size="15">${esc(note)}</text>`))
  download('PinLab-'+read().board.id+'.svg',new XMLSerializer().serializeToString(svg),'image/svg+xml')
}
for(const action of ['undo','redo'])$(action).onclick=()=>{
  const p=history[action]()
  if(!byId(p,selected))selected=p.modules[0].id
  render();save()
}
document.addEventListener('keydown',e=>{
  if(!$('studio').hidden||modal.open||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return
  e.preventDefault();$(e.shiftKey?'redo':'undo').click()
})
compact.addEventListener('change',()=>draw())
bindCanvas({art,stage,read,select,commit,draw})
const small=matchMedia('(max-width:520px)')
function resetLocation(){document.querySelector(small.matches?'.map .heading':'.settings>.heading').append($('reset'))}
small.addEventListener('change',resetLocation);resetLocation()
let initial
try{
  store=projectStore(localStorage)
  const id=store.active()
  initial=id?store.open(id):store.migrate(preset(),'unknown')
}catch{notify('Chưa đọc được bản lưu. Bạn có thể tải dự án hoặc mở bản phục hồi.')}
window.addEventListener('beforeunload',event=>{
  if(!saved){event.preventDefault();event.returnValue=true}
})
const demo=location.hash==='#demo-dht22'
if(location.hash==='#gps-sd-rtc'){
  initial=fieldKit()
  layout(initial)
  window.history.replaceState(null,'',location.pathname+location.search)
}
if(demo){
  initial=thermometer()
  layout(initial)
  window.history.replaceState(null,'',location.pathname+location.search)
}
start(initial||fromLegacy(preset()))
const openEditor=editorActions({read,save,backup,render})
function runExample(){
  const next=thermometer()
  layout(next);start(next)
  if(read()===next)openEditor(true)
}
$('demo').onclick=runExample
window.addEventListener('hashchange',()=>{
  if(location.hash==='#demo-dht22')runExample()
  if(location.hash==='#gps-sd-rtc'){
    const next=fieldKit()
    layout(next);start(next)
    window.history.replaceState(null,'',location.pathname+location.search)
  }
})
if(demo)openEditor(true)
function routeLibrary(){
  if(location.hash==='#library'&&$('studio').hidden){
    window.history.replaceState(null,'',location.pathname+location.search)
    $('library').click()
  }
}
window.addEventListener('hashchange',routeLibrary)
routeLibrary()

function createFromFirmware(project){
  if(!saved){notify('Lưu mạch hiện tại hoặc tải JSON trước khi chuyển dự án.');return false}
  layout(project)
  start(project)
  return read().projectId===project.projectId
}
$('firmware').onclick=()=>openFirmware(createFromFirmware)
function routeFirmware(){
  const destination=new Map([['#firmware',''],['#workspace','code'],['#chip-c3','c3'],['#chip-s3','s3'],['#scope-s3','scope-s3'],['#scope-c3','scope-c3'],['#tft-s3','tft-s3'],['#tft-c3','tft-c3']]).get(location.hash)
  if(destination!==undefined&&$('studio').hidden&&!modal.open){
    window.history.replaceState(null,'',location.pathname+location.search)
    openFirmware(createFromFirmware,destination)
  }
}
window.addEventListener('hashchange',routeFirmware)
routeFirmware()
