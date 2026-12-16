import {buses,powers,modes,baudRates,definition,localShelf,encodeLibrary,parseLibrary} from '../core/personal.mjs'
import {requestFor,readDraft,extract,onDevice} from '../core/datasheet.mjs'
import {catalog,registerPersonal,MAX_MODULES} from '../core/catalog.mjs'
import {addModule} from '../core/project.mjs'
import {kit} from '../core/examples.mjs'
import {layout} from './wiring.mjs'
import {$,all,modal,esc,opt,popup,download} from './common.mjs'
import {icon} from '../icons.mjs'

export function choices(p){
  let saved=[]
  try{saved=localShelf(localStorage).read().map(d=>registerPersonal(d))}catch{}
  const used=p.modules.filter(m=>m.spec).map(m=>m.type)
  return [...new Set([...saved,...used,...Object.keys(catalog)])].map(type=>{
    const def=catalog[type]
    const archived=def.spec&&!saved.includes(type)
    return [type,archived?{...def,title:def.title+' · Bản trong mạch'}:def]
  })
}
export function install(p,type,fresh,commit,start){
  if(fresh){
    const next=kit(p.board.id,catalog[type].title,[type])
    next.board.revision=p.board.revision
    layout(next);modal.close();start(next)
  }else{
    const next=structuredClone(p),m=addModule(next,type)
    layout(next);modal.close();commit(next,m.id)
  }
}
const txt=(id,label,value='',len=42,placeholder='')=>'<label>'+label+'<input id="'+id+'" maxlength="'+len+'" value="'+esc(value)+'" placeholder="'+esc(placeholder)+'"></label>'
const select=(id,label,map,value,empty='')=>'<label>'+label+'<span class="select"><select id="'+id+'">'+(empty?opt('',empty,value):'')+Object.entries(map).map(([k,v])=>opt(k,v,String(value))).join('')+'</select></span></label>'
const tools='<div class="libTools"><button id="libNew" class="primary">'+icon('plus')+'Tạo module</button><button id="libAI">'+icon('wand')+'Từ datasheet</button><button id="libJson">'+icon('folder')+'Nhập JSON</button></div>'
const status='<div class="libMessage" id="libMessage" role="status"></div>'
const show=(title,html)=>popup(title,'layers',html,'libraryModal')
function fail(e){
  const el=$('libMessage')
  if(el){el.textContent=e.message||'Chưa thực hiện được thao tác.';el.scrollIntoView({block:'nearest'})}
}
const describe=d=>[buses[d.bus],d.address?'0x'+d.address.toString(16).toUpperCase():'',d.baud?d.baud+' baud':'',powers[d.power],...d.signals.map(s=>s.label+' ('+modes[s.mode]+')')].filter(Boolean).join(' · ')
const confirmReview='<label class="review"><input type="checkbox" id="verified"> Tôi đã đối chiếu đúng phiên bản, nguồn, hướng chân, trạng thái đầu ra và logic 3,3 V phía ESP32.</label>'
const back='<button id="libBack">Thư viện</button>'
const saveFile=rows=>download('PinLab-modules.json',encodeLibrary(rows),'application/json')
export function library(p,commit,start,refresh){
  let shelf,rows
  try{shelf=localShelf(localStorage);rows=shelf.read()}catch{
    show('Thư viện cá nhân','<p>Không đọc được thư viện. Hãy kiểm tra quyền lưu dữ liệu của trang. Dữ liệu cũ được giữ nguyên.</p>');return
  }
  function save(next,message){
    try{
      next.forEach(d=>registerPersonal(d))
      rows=shelf.write(next)
      refresh()
      list(message)
    }catch(e){fail(e)}
  }
  function list(message=''){
    const types=new Set(rows.map(d=>registerPersonal(d)))
    const missing=p.modules.filter((m,i)=>m.spec&&!types.has(m.type)&&p.modules.findIndex(o=>o.type===m.type)===i)
    show('Thư viện cá nhân',tools+
      '<div class="shelfTop"><b>Trên trình duyệt này · '+rows.length+'/64</b><button id="libExport" '+(rows.length?'':'disabled')+'>'+icon('download')+'Xuất tất cả</button></div>'+
      (message?'<p class="success" role="status">'+esc(message)+'</p>':'')+
      (rows.length?'<input id="libSearch" aria-label="Tìm trong thư viện" placeholder="Tìm tên, giao tiếp hoặc tín hiệu">':
      '<div class="libEmpty">'+icon('chip',38)+'<h3>Tạo module đầu tiên</h3><p>Khai báo GPIO, I2C, SPI hoặc UART1 để vẽ dây, phát hiện xung đột và xuất mã khởi tạo.</p><button id="libExample">Thử mẫu tiếp điểm khô</button></div>')+
      rows.map((d,i)=>'<article class="libItem"><strong>'+esc(d.name)+'</strong><p>'+esc(describe(d))+'</p><div>'+
      '<button data-use="'+i+'" class="primary" '+(p.modules.length>=MAX_MODULES?'disabled':'')+'>Thêm vào mạch</button><button data-fresh="'+i+'">Mạch mới</button>'+
      '<button data-edit="'+i+'">Sửa</button><button data-export="'+i+'" title="Xuất JSON" aria-label="Xuất '+esc(d.name)+'">'+icon('download')+'</button>'+
      '<button data-delete="'+i+'" title="Xóa khỏi thư viện" aria-label="Xóa '+esc(d.name)+'">'+icon('trash')+'</button></div></article>').join('')+
      '<p id="emptySearch" hidden>Không tìm thấy module phù hợp.</p>'+
      missing.map((m,i)=>'<div class="libItem"><p>Trong mạch · '+esc(m.spec.name)+'</p><button data-restore="'+i+'">Lưu vào thư viện</button></div>').join('')+
      '<p class="smallNote">Mạch đã lưu giữ bản khai báo riêng. Sau khi sửa, hãy chọn lại module nếu muốn dùng bản mới. Xuất JSON để sao lưu hoặc chuyển máy.</p>'+status)
    $('libNew').onclick=()=>edit()
    $('libAI').onclick=datasheet
    $('libJson').onclick=importJSON
    $('libExport').onclick=()=>saveFile(rows)
    if($('libExample'))$('libExample').onclick=()=>edit({name:'Tiếp điểm khô',bus:'gpio',power:'passive',signals:[{label:'IN',mode:'pullup'}],source:'Sơ đồ mẫu PinLab · tiếp điểm thường hở giữa IN và GND',note:'Đóng tiếp điểm để đọc LOW. Chỉ dùng tiếp điểm cách ly.'})
    if($('libSearch'))$('libSearch').oninput=e=>{
      const query=e.target.value.toLowerCase().trim()
      const nodes=all('article.libItem')
      nodes.forEach((node,i)=>node.hidden=!(rows[i].name+' '+describe(rows[i])).toLowerCase().includes(query))
      $('emptySearch').hidden=nodes.some(n=>!n.hidden)
    }
    for(const action of ['use','fresh','edit','export','delete','restore']){
      for(const btn of all('[data-'+action+']'))btn.onclick=()=>{
        const i=+btn.dataset[action],d=rows[i]
        if(action==='restore')return edit(missing[i].spec)
        if(action==='edit')return edit(d,i)
        if(action==='export')return saveFile([d])
        if(action==='delete'){
          show('Xóa khỏi thư viện','<p>Bỏ <b>'+esc(d.name)+'</b> khỏi danh sách cá nhân? Các dự án đã lưu vẫn giữ hồ sơ này.</p>'+status+'<div class="buttons">'+back+'<button id="libDelete" class="danger">Xóa khỏi thư viện</button></div>')
          $('libBack').onclick=()=>list()
          $('libDelete').onclick=()=>save(rows.filter((_,j)=>i!==j),'Đã xóa khỏi thư viện.')
          return
        }
        install(p,registerPersonal(d),action==='fresh',commit,start)
      }
    }
  }
  function edit(d={},idx=-1,evidence=''){
    const isAI=!!evidence
    const signals=d.signals||[]
    show(idx<0?'Tạo module':'Sửa module', (isAI?'<details open class="libEvidence"><summary>Bản nháp cần kiểm tra · Xem trích đoạn gốc</summary><pre>'+esc(evidence)+'</pre></details>':'')+
      '<div class="libGrid">'+txt('libName','Tên module',d.name,42,'Tên IC và phiên bản')+select('libBus','Giao tiếp',buses,d.bus??'gpio','Chọn giao tiếp')+
      select('libPower','Cấp nguồn',powers,d.power,'Chưa xác minh')+
      '<div id="libAddress">'+txt('addressValue','Địa chỉ 7 bit',d.address?'0x'+d.address.toString(16).toUpperCase():'',4,'0x3C')+'</div>'+
      '<div id="libBaud">'+select('baudValue','Tốc độ UART1',Object.fromEntries(baudRates.map(n=>[n,n+' baud'])),d.baud,'Chọn tốc độ')+'</div>'+
      '<label class="review" id="libMiso"><input id="misoValue" type="checkbox" '+(d.miso?'checked':'')+'>Có MISO</label></div>'+
      '<p class="busPreview" id="busPreview"></p><div class="shelfTop"><b>Tín hiệu riêng</b><button id="libPin">'+icon('plus')+'Thêm chân</button></div>'+
      '<div id="libPins"></div><p class="smallNote">Hướng nhìn từ ESP32. Chỉ khai báo chân số. Ngõ ra áp dụng mức đã chọn khi khởi tạo.</p>'+
      txt('libSource','Tài liệu đối chiếu',d.source,320,'Tên tài liệu và số trang hoặc URL')+
      txt('libNote','Ghi chú',d.note,280,'Nguồn ngoài, mạch chuyển mức, lưu ý khi đấu dây…')+
      '<p class="smallNote">PinLab tạo mã khởi tạo bus và GPIO. Module cá nhân chưa có mô phỏng hoặc thư viện điều khiển riêng.</p>'+
      confirmReview+status+'<div class="buttons">'+back+'<button class="primary" id="libSave">Lưu module</button></div>')
    const clearReview=()=>{$('verified').checked=false}
    for(const field of all('.libraryModal input:not(#verified),.libraryModal select'))field.oninput=clearReview
    const preview=()=>{
      const bus=$('libBus').value
      $('libAddress').hidden=bus!=='i2c';$('libBaud').hidden=bus!=='uart';$('libMiso').hidden=bus!=='spi'
      const names={spi:'SCK · MOSI · CS (kích LOW)'+($('misoValue').checked?' · MISO':''),i2c:'SDA · SCL',uart:'TXD vào RX1 · RXD vào TX1 · 8N1',gpio:'Khai báo chân bên dưới'}
      $('busPreview').textContent='GND'+({external:' · Nguồn rời',passive:'','3V3':' · 3V3'}[$('libPower').value]??' · Chưa chọn nguồn')+' · '+(names[bus]||'Chưa chọn giao tiếp')
    }
    for(const id of ['libBus','libPower','misoValue'])$(id).onchange=preview
    preview()
    let counter=0
    function addPin(s={}){
      const id=++counter,node=document.createElement('div')
      node.className='libSignal'
      node.oninput=clearReview
      node.innerHTML=txt('sig'+id,'Nhãn chân',s.label,8,'IRQ')+select('dir'+id,'Chức năng',modes,s.mode,'Chọn hướng')+'<button title="Bỏ chân" aria-label="Bỏ chân">'+icon('trash')+'</button>'
      $('libPins').append(node)
      node.querySelector('button').onclick=()=>{node.remove();clearReview();$('libPin').disabled=false}
      $('libPin').disabled=all('.libSignal').length>=6
    }
    signals.forEach(addPin)
    $('libPin').onclick=()=>{clearReview();addPin()}
    $('libBack').onclick=()=>list()
    $('libSave').onclick=()=>{
      try{
        const bus=$('libBus').value,addr=$('addressValue').value.trim()
        const spec=definition({name:$('libName').value,bus,power:$('libPower').value,source:$('libSource').value,note:$('libNote').value,
          address:bus==='i2c'&&/^(0x[\da-f]{1,2}|\d{1,3})$/i.test(addr)?Number(addr):null,
          baud:bus==='uart'?Number($('baudValue').value):null,miso:bus==='spi'&&$('misoValue').checked,
          signals:all('.libSignal').map(n=>({label:n.querySelector('input').value.trim().toUpperCase(),mode:n.querySelector('select').value}))})
        if(!$('verified').checked)throw Error('Hãy kiểm tra thông số và đánh dấu xác nhận trước khi lưu.')
        const next=rows.slice()
        next[idx<0?rows.length:idx]=spec
        save(next,'Đã lưu '+spec.name+'.')
      }catch(e){fail(e)}
    }
  }
  function importJSON(){
    show('Nhập thư viện','<p>Chọn tệp PinLab-modules.json hoặc dán nội dung. PinLab chỉ nhận thông số khai báo, tối đa 64 hồ sơ.</p><input type="file" id="libFile" accept=".json,application/json"><textarea id="libPaste" aria-label="JSON thư viện" placeholder="Dán JSON thư viện"></textarea><div id="libPreview"></div>'+status+'<div class="buttons">'+back+'<button id="libRead" class="primary">Xem trước</button></div>')
    $('libBack').onclick=()=>list()
    const area=$('libPaste')
    area.oninput=()=>{$('libPreview').replaceChildren();$('libMessage').textContent=''}
    $('libFile').onchange=async e=>{
      const f=e.target.files[0]
      if(!f)return
      area.value='';area.oninput()
      if(f.size>262144)return fail(Error('Giới hạn tệp là 256 KB.'))
      try{const text=await f.text();if(area.isConnected){area.value=text;$('libRead').click()}}catch(err){fail(err)}
    }
    $('libRead').onclick=()=>{
      try{
        area.oninput()
        const incoming=parseLibrary(area.value)
        if(!incoming.length)throw Error('Tệp không có module.')
        const next=[...rows,...incoming]
        encodeLibrary(next)
        $('libPreview').innerHTML=incoming.map(d=>'<article class="libItem"><b>'+esc(d.name)+'</b><p>'+esc(describe(d))+'</p><p>'+esc(d.source)+' · '+esc(d.note)+'</p></article>').join('')+confirmReview+'<button id="libImport" class="primary">Nhập '+incoming.length+' module</button>'
        $('libImport').onclick=()=>$('verified').checked?save(next,'Đã nhập '+incoming.length+' module.'):fail(Error('Hãy đối chiếu thông số trước khi nhập.'))
      }catch(e){fail(e)}
    }
  }
  function datasheet(){
    show('Tạo từ datasheet','<p>Dán phần mô tả, bảng chân và nguồn đã công bố. AI chạy trên máy khi trình duyệt có sẵn mô hình. Dùng tài liệu tiếng Anh cho AI trên máy.</p>'+
      '<textarea id="excerpt" maxlength="6000" aria-label="Trích đoạn datasheet" placeholder="Model, interface, pin description, supply, logic level…"></textarea>'+
      '<div class="libTools"><button class="primary" id="generateLocal">'+icon('wand')+'Dùng AI trên máy</button><button id="extract">Tách bằng quy tắc</button></div>'+
      '<p class="smallNote">Quy tắc chỉ tìm tên, giao tiếp, địa chỉ hoặc baud. Hãy tự kiểm tra các giá trị gợi ý và điền phần còn thiếu.</p>'+
      '<h3>Dùng ChatGPT hoặc AI khác</h3><p>Chỉ sao chép đoạn bạn được phép chia sẻ. Tự gửi yêu cầu, rồi dán JSON nhận được bên dưới.</p>'+
      '<button id="copyPrompt">'+icon('copy')+'Sao chép yêu cầu</button><textarea hidden readonly id="promptText" aria-label="Yêu cầu cho AI"></textarea>'+
      '<textarea id="response" aria-label="Phản hồi từ AI" maxlength="12000" placeholder="Dán JSON từ AI"></textarea>'+status+
      '<div class="buttons">'+back+'<button id="reviewResponse">Xem bản nháp</button></div>')
    const excerpt=$('excerpt'),button=$('generateLocal')
    $('libBack').onclick=()=>list()
    $('extract').onclick=()=>{try{edit(extract(excerpt.value),-1,excerpt.value)}catch(e){fail(e)}}
    $('copyPrompt').onclick=async()=>{
      try{
        const prompt=requestFor(excerpt.value),field=$('promptText')
        try{await navigator.clipboard.writeText(prompt);if(field.isConnected)$('copyPrompt').textContent='Đã sao chép'}
        catch{field.hidden=false;field.value=prompt;field.select()}
      }catch(e){fail(e)}
    }
    button.onclick=async()=>{
      const input=excerpt.value
      button.disabled=true;button.textContent='Đang đọc…'
      try{
        const d=await onDevice(input)
        if(button.isConnected&&modal.open&&excerpt.value===input)edit(d,-1,input)
      }catch(e){if(button.isConnected)fail(e)}
      finally{button.disabled=false;button.textContent='Dùng AI trên máy'}
    }
    $('reviewResponse').onclick=()=>{
      try{requestFor(excerpt.value);edit(readDraft($('response').value),-1,excerpt.value)}
      catch(e){fail(e)}
    }
  }
  list()
}
