import {choices,install} from './library.mjs'
import {thermometer,dualOled,buttonDemo,fieldKit,audioKit,radioKit,kit} from '../core/examples.mjs'
import {$,all,esc,glyph,modal,popup,confirmChange,download,notify} from './common.mjs'
import {icon} from '../icons.mjs'
import {boards,preset} from '../core/boards.mjs'
import {suggest} from '../model.mjs'
import {catalog,titleOf,MAX_MODULES} from '../core/catalog.mjs'
import {addModule,removeModule,fromLegacy,nameOf,importFile,exportJSON} from '../core/project.mjs'
import {fork} from '../core/storage.mjs'
import {validate} from '../core/validate.mjs'
import {layout} from './wiring.mjs'

const fail=error=>{modal.close();notify(error.message||'Không thể mở dự án')}
const choice=(attr,ico,title,detail,badge='')=>`<button class="choice" ${attr}>${icon(ico,22)}<span>${esc(title)}<small>${esc(detail)}</small></span>${badge}</button>`

export function projectMenu(p,store,start,commit){
  let list=[],old=[]
  try{list=store.list();old=store.older()}catch{}
  const enter=fn=>{try{const next=fn();modal.close();start(next)}catch(e){fail(e)}}
  popup('Dự án trên máy','folder',`
    <label>Tên dự án<input id="rename" maxlength="48" value="${esc(nameOf(p))}"></label>
    <div class="buttons"><button id="saveProject" class="primary">Lưu</button><button id="fork">Lưu bản sao</button>
    <button id="new">Dự án mới</button></div>
    <div class="buttons"><button id="json">${icon('download')}Tải JSON</button>
    <button id="loadFile">Nhập JSON</button><input type="file" id="file" accept=".json,application/json" hidden></div>
    <p class="note">Tự lưu trên trình duyệt này. Tệp JSON gồm cả mã bạn viết. Hãy kiểm tra nội dung trước khi chia sẻ.</p>
    <div class="choices">${list.map((item,i)=>choice('data-open="'+i+'"','folder',item.name,(item.damaged?'Thử phục hồi từ bản trước':item.id===p.projectId?'Đang mở':'Mở dự án')+' · '+item.id.slice(-6))).join('')}</div>
    ${old.length?'<h3>Bản nháp trước V2</h3><div class="choices">'+old.map(({cfg,rev},i)=>choice('data-legacy="'+i+'"','code',cfg.board.toUpperCase()+' · '+cfg.screen.toUpperCase()+' · '+rev,Object.entries(cfg.pins).map(([k,v])=>k+' '+v).join(' · '))).join('')+'</div>':''}`)
  $('saveProject').onclick=()=>{const name=$('rename').value.trim();modal.close();commit({...p,name:name||nameOf(p)})}
  $('fork').onclick=()=>enter(()=>fork(p,$('rename').value.trim().slice(0,38)+' · bản sao'))
  $('new').onclick=()=>enter(()=>fromLegacy(preset()))
  $('json').onclick=()=>download('PinLab-'+p.projectId+'.json',exportJSON(p),'application/json')
  $('loadFile').onclick=()=>$('file').click()
  $('file').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{
      const next=await importFile(file),issues=validate(next)
      confirmChange('Nhập bản sao',`<p>${esc(nameOf(next))} · ${boards[next.board.id].name} · ${next.modules.length} module</p>
        <p>${next.modules.map(m=>esc(titleOf(next,m))).join(', ')}</p>
        <p>${issues.filter(i=>i.level==='error').length} lỗi nối dây · ${next.code.text===null?'Mã từ sơ đồ':'Có mã tự viết'}</p>
        <p>PinLab sẽ tạo ID mới và giữ nguyên dự án hiện tại. Mã nhập chỉ chạy khi bạn yêu cầu.</p>`,
        ()=>start(fork(next,nameOf(next))),'Tạo bản sao')
    }catch(err){fail(err)}
  }
  all('[data-open]').forEach(b=>b.onclick=()=>enter(()=>{
    const item=list[b.dataset.open]
    return item.damaged?fork(store.backup(item.id),'Bản phục hồi'):store.open(item.id)
  }))
  all('[data-legacy]').forEach(b=>b.onclick=()=>enter(()=>{
    const {cfg,rev}=old[b.dataset.legacy]
    return store.migrate(cfg,rev)
  }))
}
export function presets(start){
  const rows=[
    ['GPS + microSD + RTC','S3 · UART1, SPI và I2C · Mô phỏng',()=>fieldKit()],
    ['Micro và loa I2S','S3 · INMP441 và MAX98357A · Mô phỏng',()=>audioKit()],
    ['Wi-Fi + BLE','C3 · Kết nối tích hợp · Mô phỏng',()=>radioKit()],
    ['Servo và động cơ bước','S3 · SG90 và A4988 · Mô phỏng',()=>kit('s3','Động cơ',['sg90','a4988'])],
    ['Nhiệt kế DHT22 · S3','ST7789 · Còi và nút tắt tiếng · Ngưỡng 30 °C',()=>thermometer()],
    ['Nhiệt kế DHT22 · C3','OLED SSD1306 · Còi và nút tắt tiếng',()=>thermometer('c3')],
    ['ST7789 + 2 LED + nút nhấn','S3 · Nhấn nút để bật hai LED',()=>buttonDemo()],
    ['Hai màn hình OLED','C3 · GPIO0 và GPIO1 · địa chỉ 0x3C và 0x3D',()=>dualOled()],
    ['Mẫu ST7789 · SPI_MODE3','S3 · SCK 42 · MOSI 41 · RES 44 · DC 43 · CS −1','s3','spi'],
    ['ST7789 tránh UART0','S3 · SCK 42 · MOSI 41 · RES 16 · DC 17',()=>fromLegacy(suggest(preset()))],
    ['ESP32-C3 Super Mini · ST7789','SCK 6 · MOSI 7 · RES 3 · DC 1','c3','spi'],
    ['ESP32-S3 · Quét I2C','SDA 8 · SCL 9','s3','i2c'],
    ['ESP32-C3 · Quét I2C','SDA 0 · SCL 1','c3','i2c']
  ]
  popup('Cấu hình mẫu','layers','<p>Mở thành dự án mới. Kiểm tra nhãn chân, nguồn và địa chỉ trên module thật trước khi nối.</p><div class="choices">'+
    rows.map(([t,d],i)=>choice('data-preset="'+i+'"',['gps','mic','wifi','motor','thermometer','thermometer','layers','layers'][i]||'display',t,d)).join('')+'</div>')
  all('[data-preset]').forEach(button=>button.onclick=()=>{
    const i=+button.dataset.preset,[title,,board,screen]=rows[i]
    const next=typeof board==='function'?board():fromLegacy(preset(board,screen))
    next.name=title
    layout(next)
    modal.close();start(next)
  })
}
export function modulePicker(p,commit,start){
  const full=p.modules.length>=MAX_MODULES
  popup('Thêm module','plus',`<div class="pickerTop">
    <input id="search" placeholder="Tìm thiết bị hoặc giao tiếp" aria-label="Tìm module">
    <span class="select"><select id="addMode" aria-label="Đích thêm module"><option value="add" ${full?'disabled':''}>Thêm vào mạch</option><option value="new" ${full?'selected':''}>Tạo mạch mới</option></select></span>
    </div>
    <div class="libAccess"><button id="openLibrary">${icon('layers')}Thư viện cá nhân</button><span>Tạo từ biểu mẫu, datasheet hoặc JSON</span></div>
    <p class="note">Chọn thiết bị cho ${boards[p.board.id].name}. Nhãn “Xuất mã” cho biết thiết bị chưa có mô phỏng.</p>
    <div class="choices">${choices(p).map(([type,d])=>
      choice('data-type="'+type+'"',glyph(type),d.title,d.subtitle,'<em class="'+(d.simulation?'sim':'firmware')+'">'+(d.simulation?'Mô phỏng':'Xuất mã')+'</em>')).join('')}</div>
    <p id="noResult" hidden>Chưa hỗ trợ loại module này.</p>`,'pickerModal')
  $('openLibrary').onclick=()=>$('library').click()
  const simplify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[Đđ]/g,'d').toLowerCase().replace(/[^a-z0-9]/g,'')
  $('search').oninput=e=>{
    const query=simplify(e.target.value)
    for(const b of all('[data-type]'))b.hidden=!simplify(b.dataset.type+b.textContent).includes(query)
    $('noResult').hidden=all('[data-type]').some(b=>!b.hidden)
  }
  all('[data-type]').forEach(b=>b.onclick=()=>{
    const type=b.dataset.type
    install(p,type,$('addMode').value==='new',commit,start)
  })
}
export function moduleOptions(p,m,commit){
  const def=catalog[m.type]
  popup('Tùy chọn module',glyph(m.type),`<label>Tên hiển thị<input id="moduleName" maxlength="48" value="${esc(m.name||def.title)}"></label>
    <p>${esc(def.subtitle)} · ${esc(def.note)} ${def.docs?'<a href="'+esc(def.docs)+'" target="_blank" rel="noopener">Tài liệu</a>':''}</p>
    <div class="buttons"><button id="renameModule" class="primary">Lưu tên</button>
    <button id="duplicate" ${p.modules.length>=MAX_MODULES?'disabled':''}>${icon('copy')}Nhân bản</button>
    <button id="remove" class="danger" ${p.modules.length===1?'disabled':''}>${icon('trash')}Xóa</button></div>
    <p class="note">Nhân bản giữ thông số và bus chung. Bạn sẽ gán lại các chân riêng. Mỗi dự án cần ít nhất một module.</p>`)
  $('renameModule').onclick=()=>{
    m.name=$('moduleName').value.trim()||def.title
    modal.close();commit(p,m.id)
  }
  $('duplicate').onclick=()=>{
    const clone=addModule(p,m.type,m)
    layout(p);modal.close();commit(p,clone.id)
  }
  $('remove').onclick=()=>{removeModule(p,m.id);layout(p);modal.close();commit(p,p.modules[0].id)}
}
