import {isFixedPin} from '../modules/index.mjs'
import {boards,gpio,pinInfo,label,signals,colors} from '../core/boards.mjs'
import {modulePins,endpoints} from '../core/project.mjs'
import {titleOf,catalog,terminal} from '../core/catalog.mjs'
import {icon} from '../icons.mjs'
import {$,opt,esc,all} from './common.mjs'

export function pinPanel(p,m,issues,highlight){
  const cfg={board:p.board.id,screen:catalog[m.type].bus,pins:modulePins(p,m),...m.params}
  const def=catalog[m.type]
  const revision=p.board.revision
  const slots=endpoints(p)
  const issueFor=key=>issues.find(i=>i.targets.some(t=>t.id===m.id&&t.key===key))
  function pinOptions(key,v){
    if(isFixedPin(m,key)) return '<span class="select value">'+v+icon('lock')+'</span>'
    let html=key==='CS'&&m.type==='st7789'?opt('omit','Không có (−1)',v)+opt('gnd','GND (−1)',v):key==='BLK'?opt('omit','Chưa gán',v)+opt('logic','3V3 (logic)',v):opt('none','Chưa gán',v)
    const gpios=gpio(cfg.board)
    const picks=gpios.map(n=>{
      const [level,type]=pinInfo(cfg.board,n,revision)
      const tag={strap:'Khởi động',uart:'UART0',rgb:'LED RGB',usb:'USB',ram:'PSRAM',jtag:'JTAG ngoài'}[type]
      const other=slots.filter(s=>s.value===n&&!(s.targets.includes(m)&&s.key===key)).flatMap(s=>s.targets.map(o=>titleOf(p,o)+' '+terminal(o,s.key))).join(', ')
      return {n,level,text:label(n)+(other?' · '+other:'')+(tag?' · '+tag:'')}
    })
    for(const [test,group] of [[p=>p.level!=='error','GPIO trên bo'],[p=>p.level==='error','Không phù hợp · chặn xuất mã']]){
      const options=picks.filter(test)
      if(options.length)html+='<optgroup label="'+group+'">'+options.map(p=>opt(p.n,p.text,v)).join('')+'</optgroup>'
    }
    const issue=issueFor(key)
    return '<span class="select"><select id="pin-'+key+'" aria-label="Chân '+terminal(m,key)+'" data-key="'+key+'" '+(issue?.level==='error'?'aria-invalid="true"':'')+'>'+html+'</select><span class="pinText">'+(key==='CS'&&v==='omit'?'Không có (−1)':key==='CS'&&v==='gnd'?'GND (−1)':key==='BLK'&&v==='omit'?'Chưa gán':key==='BLK'&&v==='logic'?'3V3 (logic)':label(v))+'</span>'+(issue?'<span class="flag">'+icon(issue.level)+'</span>':'')+'</span>'
  }
  
  const spi=m.type==='st7789'
  $('mode').parentElement.hidden=!spi
  $('mode').value=cfg.mode??3
  $('i2ctag').hidden=spi
  $('i2ctag').textContent=def.badge||(cfg.screen?'I2C':'GPIO')
  const alias=spi?{SCL:'SCK',SDA:'MOSI',RES:'RST'}:m.type==='gps'||m.spec?.bus==='uart'?{TXD:'RX1',RXD:'TX1'}:m.type==='inmp441'?{DOUT:'DOUT',BCLK:'BCLK'}:m.type==='max98357a'?{WS:'WS'}:{}
  $('pinRows').innerHTML=Object.entries(cfg.pins).map(([key,v])=>{
    const issue=issueFor(key)
    const slot=slots.find(s=>s.targets.includes(m)&&s.key===key)
    const locked=slot&&p.locked?.includes(slot.id)
    const lock=slot?`<button class="square protect" data-lock="${slot.id}" aria-pressed="${!!locked}" title="${locked?'Mở khóa':'Khóa khi gợi ý'} · ${key}" aria-label="Khóa ${terminal(m,key)} khi gợi ý">${icon('lock',14)}</button>`:''
    return `<div class="pin ${issue?.level||''}" title="${key==='VCC'?label(v):signals[key]||key}" style="--c:${colors[key]}" data-pin="${key}"><span class="signal"><span class="dot"></span>${terminal(m,key)}${alias[key]?'<small>('+alias[key]+')</small>':''}${lock}</span>${pinOptions(key,v)}</div>`
  }).join('')
  all('.pin').forEach(row=>{
    row.onmouseenter=()=>highlight(row.dataset.pin)
    row.onmouseleave=()=>highlight()
  })
  const selectField=(id,name,options,value)=>'<label>'+name+'<span class="select"><select id="'+id+'" aria-label="'+name+'">'+options.map(([v,t])=>opt(v,t,value)).join('')+'</select></span></label>'
  let extra=''
  if(spi){
    if(Number.isInteger(cfg.pins.BLK)) extra+=selectField('polarity','Mức bật đèn nền',[['HIGH','HIGH · Mức cao'],['LOW','LOW · Mức thấp']],cfg.polarity)
    if(cfg.pins.BLK!=='omit') extra+='<p>Chỉ dùng nếu BLK là ngõ logic 3,3 V đã xác minh. Không cấp dòng LED trực tiếp từ GPIO.</p>'
    if(cfg.pins.CS==='gnd')extra+='<p>Chỉ nối CS xuống GND khi mô-đun cho phép chọn liên tục và không dùng chung bus SPI.</p>'
  }else if(['ssd1306','i2c-scan'].includes(m.type)){
    extra+=selectField('driver','IC điều khiển',[['wire','Chưa xác định · Quét I2C'],['oled64','OLED SSD1306 · 128×64'],['oled32','OLED SSD1306 · 128×32']],m.type==='i2c-scan'?'wire':'oled'+m.params.height)
    if(m.type==='ssd1306')extra+=selectField('address','Địa chỉ 7 bit',[[60,'0x3C'],[61,'0x3D']],m.params.address)
  }
  if(def.internal)extra+='<div class="internalNote">'+icon(def.icon,22)+'Tích hợp trên bo · Không cần GPIO</div>'
  for(const [key,field] of Object.entries(def.options||{})){
    extra+=selectField('param-'+key,field.label,field.choices,m.params[key]).replace('<select ','<select data-param="'+key+'" ')
  }
  if(!def.simulation)extra+='<p class="codeOnly">'+icon('code',15)+' Cấu hình và sinh mã · Chưa mô phỏng</p>'
  const shared=p.modules.filter(other=>other.busId&&other.busId===m.busId).length
  if(shared>1)extra+='<p>Đổi tín hiệu chung sẽ cập nhật cả '+shared+' module cùng bus.</p>'
  if(def.spec)extra+='<p>'+esc(def.note)+'</p>'
  else if(!spi)extra+='<p>'+catalog[m.type].note+' <a href="'+catalog[m.type].docs+'" target="_blank" rel="noopener">Tài liệu</a></p>'
  $('extra').innerHTML=extra
}
export function physical(p){
  const cfg={board:p.board.id},revision=p.board.revision
  const b=boards[cfg.board],s=cfg.board==='s3'
  const revisionBox=s?'<span class="select"><select id="revision" aria-label="Phiên bản DevKitC-1">'+[['unknown','Chưa rõ phiên bản'],['v11','DevKitC-1 v1.1'],['v10','DevKitC-1 bản đầu']].map(([v,t])=>opt(v,t,revision)).join('')+'</select></span>':''
  $('physical').innerHTML='<div class="inline"><h3>'+b.name+'</h3>'+revisionBox+'</div>'+
    '<p class="note">Mặt linh kiện, '+b.usb+'. Đọc từ trên xuống. '+(s?'Tham chiếu DevKitC-1, 2 × 22 chân. TX = GPIO43, RX = GPIO44.':'Tham chiếu Super Mini V1601, 2 × 8 chân. GPIO18/19 chỉ nối USB-C.')+' Nếu nhãn bo khác, hãy dò theo tên GPIO. Các số thứ tự bên dưới chỉ vị trí từng hàng.</p>'+
    '<div class="pinHeaders"><div>Bên trái'+(s?' · J1':'')+'</div><div>Bên phải'+(s?' · J3':'')+'</div></div>'+
    b.headers[0].map((_,idx)=>'<div class="pair">'+b.headers.map(group=>{
      const n=group[idx]
      const [level,type,msg]=Number.isInteger(n)?pinInfo(cfg.board,n,revision):['ok','','']
      const links=p.modules.flatMap(m=>Object.entries(modulePins(p,m)).filter(([,v])=>v===n||label(v)===n).map(([key])=>'<b style="--c:'+colors[key]+'">'+(p.modules.length>1?esc(titleOf(p,m))+' · ':'')+terminal(m,key)+'</b>')).join(' ')
      const notes={strap:'Khởi động',uart:n===b.uart[0]?(s?'TX0':'RX0'):(s?'RX0':'TX0'),rgb:'LED RGB',usb:'USB',ram:'PSRAM',jtag:'JTAG ngoài'}
      return '<div title="'+msg+'"><em>'+(idx+1)+'</em><strong>'+label(n)+'</strong>'+links+'<small class="'+(level==='error'?'blocked':level==='warn'?'risk':'')+'">'+(notes[type]||'')+'</small></div>'
    }).join('')+'</div>').join('')+
    '<p class="note">Các chân nguồn cùng tên là các điểm nối thay thế. Chỉ cần một điểm cho mỗi dây. Kiểm tra sơ đồ của nhà sản xuất nếu dùng bo khác bản tham chiếu.</p>'
}
