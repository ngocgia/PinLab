import {boards,colors,signals,preset,gpio,label,pinInfo,check,suggest,activeWires,ini,sketch} from './model.mjs'
import {landscape,bitmap,patternCode} from './pattern.mjs'
import {circuit} from './diagram.mjs'
import {enterStudio,leaveStudio} from './studio.mjs'
import {icon} from './icons.mjs'
import {guide} from './guide.mjs'

const $=id=>document.getElementById(id)
const all=q=>[...document.querySelectorAll(q)]
const modal=$('modal'),content=$('content'),stage=$('stage'),art=$('artboard')
const compact=matchMedia('(max-width:700px), (min-width:901px) and (max-width:1080px)')
compact.addEventListener('change',()=>drawCircuit())
const frame=landscape(),img=bitmap(frame)
let cfg=preset(),revision='unknown',issues=[],picked='',timer,scale=100,dx=0,dy=0,pan=null,tab='arduino',artEnabled=false
const opt=(v,t,selected)=>'<option value="'+v+'"'+(selected===v?' selected':'')+'>'+t+'</option>'
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function notify(message){
  clearTimeout(timer)
  $('toast').textContent=message;$('toast').hidden=false
  timer=setTimeout(()=>$('toast').hidden=true,3200)
}
function popup(title,name,html,css=''){
  modal.className=css
  $('dialogTitle').innerHTML=icon(name)+title
  content.innerHTML=html
  modal.showModal()
  modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
$('docs').onclick=()=>popup('Tài liệu kỹ thuật','book',guide(cfg.board))
$('presets').onclick=()=>{
  const rows=[
    ['Mẫu của bạn · SPI_MODE3','ESP32-S3 N16R8 · ST7789<br>SCL 42 · SDA 41 · RES 44 · DC 43 · CS −1','s3','spi'],
    ['ESP32-S3 · ST7789 không dùng UART0','SPI_MODE3 · SCL 42 · SDA 41 · RES 16 · DC 17','s3','spi',true],
    ['ESP32-C3 Super Mini · ST7789','SPI_MODE3 · SCL 6 · SDA 7 · RES 3 · DC 1','c3','spi'],
    ['ESP32-S3 · Màn hình I2C','SDA 8 · SCL 9 · Quét địa chỉ','s3','i2c'],
    ['ESP32-C3 Super Mini · Màn hình I2C','SDA 0 · SCL 1 · Quét địa chỉ','c3','i2c']
  ]
  popup('Cấu hình mẫu','layers','<p>Chọn một mẫu để thay thế cấu hình hiện tại. Các số bên dưới là số GPIO.</p><div class="choices">'+rows.map(([t,d,b,kind],i)=>'<button class="choice" data-id="'+i+'">'+icon(!i?'pin':kind==='spi'?'display':'chip',22)+'<span>'+t+'<small>'+d+'</small></span></button>').join('')+'</div>')
  all('.choice').forEach(btn=>btn.onclick=()=>{
    const [, ,b,k,alt]=rows[btn.dataset.id]
    const p=preset(b,k)
    modal.close()
    loadPreset(alt?suggest(p,revision):p)
    notify('Đã nạp cấu hình mẫu')
  })
}
function pinOptions(key,v){
  if(key==='GND'||key==='VCC') return '<span class="select value">'+v+icon('lock')+'</span>'
  let html=key==='CS'?opt('omit','Không có (−1)',v)+opt('gnd','GND (−1)',v):key==='BLK'?opt('omit','Chưa gán',v)+opt('logic','3V3 (logic)',v):opt('none','Chưa gán',v)
  const gpios=gpio(cfg.board)
  const picks=gpios.map(n=>{
    const [level,type]=pinInfo(cfg.board,n,revision)
    const tag={strap:'Khởi động',uart:'UART0',rgb:'LED RGB',usb:'USB',ram:'PSRAM',jtag:'JTAG ngoài'}[type]
    const other=Object.entries(cfg.pins).filter(([k,p])=>p===n&&k!==key).map(([k])=>k).join(', ')
    return {n,level,text:label(n)+(other?' · '+other:'')+(tag?' · '+tag:'')}
  })
  for(const [test,group] of [[p=>p.level!=='error','GPIO trên bo'],[p=>p.level==='error','Không phù hợp · chặn xuất mã']]){
    const options=picks.filter(test)
    if(options.length)html+='<optgroup label="'+group+'">'+options.map(p=>opt(p.n,p.text,v)).join('')+'</optgroup>'
  }
  const issue=issues.find(i=>i.keys.includes(key))
  return '<span class="select"><select id="pin-'+key+'" aria-label="Chân '+key+'" data-key="'+key+'" '+(issue?.level==='error'?'aria-invalid="true"':'')+'>'+html+'</select><span class="pinText">'+(key==='CS'&&v==='omit'?'Không có (−1)':key==='CS'&&v==='gnd'?'GND (−1)':key==='BLK'&&v==='omit'?'Chưa gán':key==='BLK'&&v==='logic'?'3V3 (logic)':label(v))+'</span>'+(issue?'<span class="flag">'+icon(issue.level)+'</span>':'')+'</span>'
}
function paintPins(){
  const spi=cfg.screen==='spi'
  $('mode').parentElement.hidden=!spi
  $('mode').value=cfg.mode
  $('i2ctag').hidden=spi
  const alias=spi?{SCL:'SCK',SDA:'MOSI',RES:'RST'}:{}
  $('pinRows').innerHTML=Object.entries(cfg.pins).map(([key,v])=>{
    const issue=issues.find(i=>i.keys.includes(key))
    return '<label title="'+signals[key]+(issue?' · '+issue.title:'')+'" class="pin '+(issue?.level||'')+'" style="--c:'+colors[key]+'" data-pin="'+key+'"><span class="signal"><span class="dot"></span>'+key+(alias[key]?'<small>('+alias[key]+')</small>':'')+'</span>'+pinOptions(key,v)+'</label>'
  }).join('')
  all('.pin').forEach(row=>{
    row.onmouseenter=()=>highlight(row.dataset.pin)
    row.onmouseleave=()=>highlight(picked)
  })
  const selectField=(id,name,options,value)=>'<label>'+name+'<span class="select"><select id="'+id+'">'+options.map(([v,t])=>opt(v,t,value)).join('')+'</select></span></label>'
  let extra=''
  if(spi){
    if(Number.isInteger(cfg.pins.BLK)) extra+=selectField('polarity','Mức bật đèn nền',[['HIGH','HIGH · Mức cao'],['LOW','LOW · Mức thấp']],cfg.polarity)
    if(cfg.pins.BLK!=='omit') extra+='<p>Chỉ dùng nếu BLK là ngõ logic 3,3 V đã xác minh. Không cấp dòng LED trực tiếp từ GPIO.</p>'
    if(cfg.pins.CS==='gnd')extra+='<p>Chỉ nối CS xuống GND khi mô-đun cho phép chọn liên tục và không dùng chung bus SPI.</p>'
  }else{
    extra+=selectField('driver','IC điều khiển',[['wire','Chưa xác định · Quét I2C'],['oled64','OLED SSD1306 · 128×64'],['oled32','OLED SSD1306 · 128×32']],cfg.driver)
    if(cfg.driver!=='wire')extra+=selectField('address','Địa chỉ 7 bit',[['0x3C','0x3C'],['0x3D','0x3D']],cfg.address)
    extra+='<p>'+(cfg.driver==='wire'?'Mã sẽ quét địa chỉ và in kết quả qua Serial ở 115200 baud. Xác nhận loại IC trước khi chọn thư viện.':'Dùng địa chỉ đã quét được. Một địa chỉ I2C có thể thuộc nhiều loại IC.')+'</p>'
  }
  $('extra').innerHTML=extra
}
function messages(){
  $('messages').innerHTML=issues.length?issues.map((i,j)=>'<div class="alert '+i.level+'">'+icon(i.level,22)+'<div><h3>'+i.title+'</h3><p>'+i.message+'</p></div>'+(!j?'<button id="fix" title="Thay GPIO trùng hoặc có cảnh báo bằng chân còn trống">'+icon('wand')+'Đổi chân gợi ý</button>':'')+'</div>').join(''):
    '<div class="alert ok">'+icon('ok',22)+'<div><h3>Không phát hiện xung đột GPIO</h3><p>'+(cfg.screen==='spi'?'Kiểm tra điện áp cấp và mạch BLK của màn hình trước khi nối.':'Kiểm tra thứ tự GND, VCC và điện trở kéo lên SDA, SCL ở mức 3,3 V.')+'</p></div></div>'
  if($('fix'))$('fix').onclick=()=>{
    const alt=suggest(cfg,revision)
    const diff=Object.keys(alt.pins).filter(k=>alt.pins[k]!==cfg.pins[k]).map(k=>k+' dùng '+label(alt.pins[k]))
    cfg=alt;render();notify('Đã đổi chân. '+diff.join(', '))
  }
}
function physical(){
  const b=boards[cfg.board],s=cfg.board==='s3'
  const revisionBox=s?'<span class="select"><select id="revision" aria-label="Phiên bản DevKitC-1">'+[['unknown','Chưa rõ phiên bản'],['v11','DevKitC-1 v1.1'],['v10','DevKitC-1 bản đầu']].map(([v,t])=>opt(v,t,revision)).join('')+'</select></span>':''
  $('physical').innerHTML='<div class="inline"><h3>'+b.name+'</h3>'+revisionBox+'</div>'+
    '<p class="note">Mặt linh kiện, '+b.usb+'. Đọc từ trên xuống. '+(s?'Tham chiếu DevKitC-1, 2 × 22 chân. TX = GPIO43, RX = GPIO44.':'Tham chiếu Super Mini V1601, 2 × 8 chân. GPIO18/19 chỉ nối USB-C.')+' Nếu nhãn bo khác, hãy dò theo tên GPIO. Các số thứ tự bên dưới chỉ vị trí từng hàng.</p>'+
    '<div class="pinHeaders"><div>Bên trái'+(s?' · J1':'')+'</div><div>Bên phải'+(s?' · J3':'')+'</div></div>'+
    b.headers[0].map((_,idx)=>'<div class="pair">'+b.headers.map(group=>{
      const n=group[idx]
      const [level,type,msg]=Number.isInteger(n)?pinInfo(cfg.board,n,revision):['ok','','']
      const links=activeWires(cfg).filter(([,v])=>v===n||label(v)===n).map(([key])=>'<b style="--c:'+colors[key]+'">'+key+'</b>').join(' ')
      const notes={strap:'Khởi động',uart:n===b.uart[0]?(s?'TX0':'RX0'):(s?'RX0':'TX0'),rgb:'LED RGB',usb:'USB',ram:'PSRAM',jtag:'JTAG ngoài'}
      return '<div title="'+msg+'"><em>'+(idx+1)+'</em><strong>'+label(n)+'</strong>'+links+'<small class="'+(level==='error'?'blocked':level==='warn'?'risk':'')+'">'+(notes[type]||'')+'</small></div>'
    }).join('')+'</div>').join('')+
    '<p class="note">Các chân nguồn cùng tên là các điểm nối thay thế. Chỉ cần một điểm cho mỗi dây. Kiểm tra sơ đồ của nhà sản xuất nếu dùng bo khác bản tham chiếu.</p>'
}
function render(focus=''){
  $('board').value=cfg.board;$('screen').value=cfg.screen
  issues=check(cfg,revision)
  picked=''
  paintPins();messages();physical()
  drawCircuit()
  if(focus)$(focus)?.focus({preventScroll:true})
}
function drawCircuit(){
  art.innerHTML=circuit(cfg,img,issues,compact.matches)
  all('.line').forEach(g=>{
    const key=g.dataset.line
    g.onmouseenter=()=>highlight(key)
    g.onmouseleave=()=>highlight(picked)
    g.onclick=()=>{picked=picked===key?'':key;highlight(picked)}
    g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.onclick()}}
    g.onfocus=()=>highlight(key)
    g.onblur=()=>highlight(picked)
  })
  highlight(picked)
}
function highlight(key){
  all('.line').forEach(g=>{
    g.classList.toggle('faded',!!key&&g.dataset.line!==key)
    g.classList.toggle('lit',g.dataset.line===key)
  })
  all('.pin').forEach(r=>r.classList.toggle('lit',r.dataset.pin===key))
  const val=cfg.pins[key],p=val==='omit'?(key==='BLK'?'Chưa xác minh đèn nền':'Không có chân CS, dùng −1'):label(val)
  $('hint').innerHTML=icon('info')+(key?key+' · '+p+' · '+signals[key]:'Nối theo tên chân, không theo vị trí trên hình.')
}
function loadPreset(p){
  cfg=p;render();zoom(100);setView('diagram')
}
$('board').onchange=e=>loadPreset({...cfg,board:e.target.value,pins:preset(e.target.value,cfg.screen).pins})
$('screen').onchange=e=>loadPreset(preset(cfg.board,e.target.value))
$('mode').onchange=e=>{cfg.mode=Number(e.target.value);notify('Đã cập nhật mã sang SPI_MODE'+cfg.mode)}
$('reset').onclick=()=>{loadPreset(preset(cfg.board,cfg.screen));notify('Đã đặt lại cấu hình cho thiết bị đang chọn')}
$('pinRows').onchange=e=>{
  const {value:v,dataset,id}=e.target
  cfg.pins[dataset.key]=/^\d+$/.test(v)?Number(v):v
  render(id)
}
$('extra').onchange=e=>{cfg[e.target.id]=e.target.value;render(e.target.id)}
$('physical').onchange=e=>{revision=e.target.value;render('revision')}
function setView(v){
  all('[data-view]').forEach(b=>{const on=b.dataset.view===v;b.setAttribute('aria-pressed',on);b.classList.toggle('current',on)})
  $('physical').hidden=v==='diagram'
  stage.hidden=v!=='diagram'
  document.querySelector('.zoom').hidden=stage.hidden
}
all('[data-view]').forEach(btn=>btn.onclick=()=>setView(btn.dataset.view))
function position(){
  const maxX=art.clientWidth*(scale/100-.8)/2,maxY=art.clientHeight*(scale/100-.8)/2
  dx=Math.max(-maxX,Math.min(maxX,dx));dy=Math.max(-maxY,Math.min(maxY,dy))
  art.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale/100+')'
}
function zoom(v){
  scale=Math.min(300,Math.max(80,v))
  if(scale<=100){dx=dy=0}
  $('percent').textContent=scale+'%'
  $('minus').disabled=scale===80;$('plus').disabled=scale===300
  stage.classList.toggle('panning',scale>100)
  position()
}
$('plus').onclick=()=>zoom(scale+20)
$('minus').onclick=()=>zoom(scale-20)
$('percent').onclick=()=>zoom(100)
function expand(){
  const isExpanded=$('view').classList.toggle('expanded')
  $('expand').innerHTML=icon(isExpanded?'shrink':'expand')
  $('expand').title=isExpanded?'Thu gọn sơ đồ':'Mở rộng sơ đồ'
  $('expand').setAttribute('aria-label',$('expand').title)
  zoom(100)
}
$('expand').onclick=expand
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open){
    if($('view').classList.contains('expanded'))expand()
    else {picked='';highlight('')}
  }
})
stage.onpointerdown=e=>{
  if(scale<=100||e.target.closest('button'))return
  pan=[e.clientX-dx,e.clientY-dy];stage.setPointerCapture(e.pointerId);stage.classList.add('dragging')
}
stage.onpointermove=e=>{if(pan){dx=e.clientX-pan[0];dy=e.clientY-pan[1];position()}}
stage.onlostpointercapture=()=>{pan=null;stage.classList.remove('dragging')}
function download(name,file,type){
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(new Blob([file],{type}))
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
$('download').onclick=()=>{
  const wrap=document.createElement('div');wrap.innerHTML=circuit(cfg,img,issues)
  const svg=wrap.firstElementChild
  const notes=issues.length?issues.map(i=>i.title):['Đối chiếu mô-đun trước khi cấp nguồn']
  const height=530+notes.length*24
  svg.setAttribute('width','1365');svg.setAttribute('height',String(height*1.5));svg.setAttribute('viewBox','0 0 910 '+height)
  svg.setAttribute('style','background:#0e1218')
  svg.insertAdjacentHTML('afterbegin','<rect width="910" height="'+height+'" fill="#0e1218"/>')
  svg.insertAdjacentHTML('beforeend','<text x="455" y="517" text-anchor="middle" font-size="14" fill="#c2cede">Sơ đồ logic · Nối theo nhãn, không theo vị trí · '+(cfg.screen==='spi'?'SPI_MODE'+cfg.mode:'I2C')+'</text>'+notes.map((line,i)=>'<text x="455" y="'+(540+i*24)+'" text-anchor="middle" font-size="13" fill="#ffc870">'+escape(line)+'</text>').join(''))
  download('PinLab-'+cfg.board+'-'+cfg.screen+'.svg',new XMLSerializer().serializeToString(svg),'image/svg+xml')
}
const small=matchMedia('(max-width:520px)')
function resetLocation(){document.querySelector(small.matches?'.map .heading':'.settings>.heading').append($('reset'))}
small.addEventListener('change',resetLocation)
resetLocation()
render()

function syntax(s){
  const re=/(\/\/.*|^;.*|".*?"|<[^>\n]+>|#include|\b(?:constexpr|int|void|return|if|for|uint8_t|uint16_t|size_t|false|true|const|static|PROGMEM)\b|\b(?:0x[0-9a-fA-F]+|\d+|SPI_MODE[03])\b|^\[.*?\])/gm
  return s.split(re).map((part,i)=>{
    if(i%2===0)return escape(part)
    const cls=/^(\/\/|;)/.test(part)?'comment':/^[<"]/.test(part)?'str':/^(\d|SPI_MODE)/.test(part)?'num':'kw'
    return '<span class="'+cls+'">'+escape(part)+'</span>'
  }).join('')
}
function codeModal(){
  if(issues.some(i=>i.level==='error')){
    popup('Kiểm tra lại chân kết nối','error','<p>Hãy xử lý lỗi trước khi xuất mã.</p>'+issues.filter(i=>i.level==='error').map(i=>'<div class="alert error">'+icon('error')+'<div><h3>'+i.title+'</h3><p>'+i.message+'</p></div></div>').join('')+'<button id="resolve" class="primary">'+icon('wand')+'Đổi chân gợi ý</button>')
    $('resolve').onclick=()=>{modal.close();$('fix').click()}
    return
  }
  tab='arduino'
  const spi=cfg.screen==='spi',oled=cfg.driver!=='wire'
  const intro=spi?'ST7789 · 240×240 · SPI_MODE'+cfg.mode:oled?'SSD1306 · '+cfg.address:'I2C · Quét địa chỉ'
  popup('Xuất mã','code','<p><b>'+boards[cfg.board].name+'</b> · '+intro+'</p>'+
    issues.map(i=>'<p class="caution">'+i.title+'. '+i.message+'</p>').join('')+
    '<div class="codeBar"><div class="tabs"><button class="tab" id="cpp">Arduino</button><button class="tab" id="pio">platformio.ini</button></div><div class="actions"><button class="square" id="saveCode" title="Tải tệp" aria-label="Tải tệp">'+icon('download')+'</button><button class="primary" id="copy">'+icon('copy')+'Sao chép</button></div></div>'+
    '<div id="testOption"></div><pre tabindex="0" id="source"></pre><p id="how" class="smallNote"></p><p class="smallNote" id="copyStatus" role="status"></p>','codeModal')
  let source,copyTimer
  const runCopy=document.createElement('button')
  runCopy.id='runCopy'
  runCopy.innerHTML=icon('play')+'Chạy thử'
  content.querySelector('.actions').prepend(runCopy)
  runCopy.onclick=()=>{modal.close();openEditor(source)}
  function redraw(){
    runCopy.hidden=tab!=='arduino'
    clearTimeout(copyTimer)
    $('copyStatus').textContent=''
    $('copy').innerHTML=icon('copy')+'Sao chép'
    const ard=tab==='arduino'
    $('cpp').classList.toggle('current',ard);$('pio').classList.toggle('current',!ard)
    $('cpp').setAttribute('aria-pressed',ard);$('pio').setAttribute('aria-pressed',!ard)
    $('testOption').innerHTML=spi&&ard?'<label class="check"><input type="checkbox" id="testArt" '+(artEnabled?'checked':'')+'>Thêm hình phong cảnh mẫu vào mã TFT</label>':''
    if($('testArt'))$('testArt').onchange=e=>{artEnabled=e.target.checked;redraw()}
    source=ard?sketch(cfg,revision,artEnabled&&spi?patternCode(frame):''):ini(cfg)
    $('source').innerHTML=syntax(source)
    $('source').scrollTop=0;$('source').scrollLeft=0
    $('how').innerHTML=ard?'Dán vào tệp <code>.ino</code> hoặc <code>src/main.cpp</code>. '+(spi?'Cài Adafruit ST7735 and ST7789 Library và các thư viện phụ thuộc. '+(artEnabled?'Mã gồm dữ liệu ảnh RGB565.':'Bản ngắn hiển thị chữ PinLab.')+(cfg.pins.BLK==='omit'?' Kiểm tra BLK theo tài liệu mô-đun.':''):oled?'Cài Adafruit SSD1306 và các thư viện phụ thuộc. Chỉ dùng với OLED SSD1306 có mạch bơm áp tích hợp.':'Mở Serial Monitor ở 115200 baud, sau đó nhấn RESET để đọc địa chỉ. Mã chỉ quét bus.'):'Lưu vào <code>platformio.ini</code> ở thư mục gốc dự án. Mã Arduino nằm trong <code>src/main.cpp</code>. '+(cfg.board==='s3'?'Ghi đè cấu hình N8 mặc định cho N16R8, flash Quad 16 MB và PSRAM Octal 8 MB.':'Dùng cấu hình DevKitM-1 làm nền cho Super Mini 4 MB có USB-C tích hợp. Kiểm tra dung lượng flash thực tế.')
  }
  $('cpp').onclick=()=>{tab='arduino';redraw()}
  $('pio').onclick=()=>{tab='pio';redraw()}
  $('saveCode').onclick=()=>download(tab==='arduino'?'PinLab.ino':'platformio.ini',source,'text/plain;charset=utf-8')
  $('copy').onclick=async()=>{
    const original=source
    let ok=false
    try {await navigator.clipboard.writeText(original);ok=true}
    catch {
      const selection=window.getSelection(),rng=document.createRange()
      rng.selectNodeContents($('source'));selection.removeAllRanges();selection.addRange(rng)
      try{ok=document.execCommand('copy')}catch{}
      if(ok)selection.removeAllRanges()
    }
    if(source!==original||!$('copy'))return
    if(ok){
      $('copy').innerHTML=icon('check')+'Đã sao chép'
      clearTimeout(copyTimer)
      copyTimer=setTimeout(()=>{if($('copy'))$('copy').innerHTML=icon('copy')+'Sao chép'},2400)
    }else $('copyStatus').textContent='Đã chọn mã. Nhấn Ctrl+C hoặc dùng nút tải tệp nếu trình duyệt chặn sao chép.'
  }
  redraw()
}
$('export').onclick=codeModal

function openEditor(imported){
  if(check(cfg,revision).some(i=>i.level==='error')){codeModal();return}
  const done=enterStudio({cfg,revision,imported,download,syntax,notify,
    onExit:()=>{
      leaveStudio()
      history.replaceState(null,'',location.pathname+location.search)
      $('openStudio').focus({preventScroll:true})
    }
  })
  if(done&&location.hash!=='#code')history.pushState(null,'','#code')
}
$('openStudio').onclick=()=>openEditor()
addEventListener('hashchange',()=>{
  if(location.hash==='#code')openEditor()
  else if(!$('studio').hidden)leaveStudio()
})
if(location.hash==='#code')openEditor()
