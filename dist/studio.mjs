import {icon} from './icons.mjs'
import {boards,sketch} from './model.mjs'
import {makeDisplay} from './screen.mjs'
import {patternCode,landscape} from './pattern.mjs'

const $=id=>document.getElementById(id)
const button=(id,symbol,title)=>'<button class="square" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(symbol)+'</button>'
let dispose=null
export function leaveStudio(){
  if(dispose)dispose()
  dispose=null
  $('studio').hidden=true
  $('studio').replaceChildren()
  $('configPage').hidden=false
  document.querySelector('.mast').hidden=false
}
export function examples(cfg,rev){
  const src=sketch(cfg,rev),spi=cfg.screen==='spi',oled=!spi&&cfg.driver!=='wire'
  const samples=new Map([['base',['Mã từ sơ đồ',()=>src]]])
  if(spi){
    const base=src.slice(0,src.indexOf('  tft.fillScreen('))
    samples.set('ball',['Bóng nảy',()=>base+`  Serial.begin(115200);
  tft.fillScreen(ST77XX_BLACK);
  tft.setTextSize(2);
  tft.setTextColor(ST77XX_CYAN);
  tft.setCursor(84, 12);
  tft.print("PinLab");
  tft.drawRect(6, 38, 228, 196, ST77XX_BLUE);
}

int x = 30, y = 60;
int dx = 3, dy = 2;
int score = 0;

void loop() {
  tft.fillCircle(x, y, 13, ST77XX_BLACK);
  x += dx;
  y += dy;
  if (x <= 22 || x >= 217) {
    dx = -dx;
    score++;
    Serial.printf("Cham bien: %d\\n", score);
  }
  if (y <= 54 || y >= 217) dy = -dy;
  tft.fillCircle(x, y, 11, ST77XX_ORANGE);
  tft.fillCircle(x - 3, y - 4, 3, ST77XX_WHITE);
  delay(20);
}
`])
    samples.set('bars',['Kiểm tra màu TFT',()=>base+`  uint16_t mau[] = {
    ST77XX_RED, ST77XX_ORANGE, ST77XX_YELLOW,
    ST77XX_GREEN, ST77XX_CYAN, ST77XX_BLUE,
    ST77XX_MAGENTA, ST77XX_WHITE
  };
  for (int i = 0; i < 8; i++) {
    tft.fillRect(i * 30, 0, 30, 240, mau[i]);
  }
  tft.fillRoundRect(52, 94, 136, 52, 8, ST77XX_BLACK);
  tft.setTextSize(2);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(66, 112);
  tft.print("240 x 240");
}

void loop() {}
`])
    samples.set('picture',['Phong cảnh RGB565',()=>sketch(cfg,rev,patternCode(landscape()))])
  }
  if(oled)samples.set('oled',['Đếm giây OLED',()=>src.slice(0,src.indexOf('  oled.clearDisplay();'))+`  oled.setTextSize(2);
  oled.setTextColor(SSD1306_WHITE);
}

int giay = 0;
void loop() {
  oled.clearDisplay();
  oled.setCursor(4, 8);
  oled.print("Giay: ");
  oled.print(giay);
  oled.display();
  Serial.println(giay);
  giay++;
  delay(1000);
}
`])
  const pin=boards[cfg.board].pool.find(p=>!Object.values(cfg.pins).includes(p))
  samples.set('gpio',['GPIO và Serial',()=>`#include <Arduino.h>

const int PIN = ${pin};
bool bat = false;

void setup() {
  Serial.begin(115200);
  pinMode(PIN, OUTPUT);
}

void loop() {
  bat = !bat;
  digitalWrite(PIN, bat ? HIGH : LOW);
  Serial.print("GPIO ");
  Serial.print(PIN);
  Serial.println(bat ? " HIGH" : " LOW");
  delay(500);
}
`])
  samples.set('empty',['Khung Arduino trống',()=>`#include <Arduino.h>

void setup() {
  Serial.begin(115200);
}

void loop() {

}
`])
  return samples
}
export function enterStudio({cfg,revision,download,syntax,notify,onExit,project,generated,canRun,saveDraft,preview=false}){
  if(dispose)return true
  const studio=$('studio'),spi=cfg.screen==='spi',scan=!spi&&cfg.driver==='wire'
  const {ino:base,ini:config}=generated
  const cached=project.code.text
  const samples=canRun?examples(cfg,revision):new Map([['base',['Mã từ sơ đồ',()=>base]]])
  let canSave=true
  const title=spi?'ST7789':scan?'Bus I2C':'OLED SSD1306'
  const detail=spi?'240 × 240 · SPI_MODE'+cfg.mode:scan?'Thiết bị ảo':'128 × '+(cfg.driver==='oled32'?32:64)+' · '+cfg.address
  document.querySelector('.mast').hidden=true
  $('configPage').hidden=true
  studio.hidden=false
  studio.innerHTML=`<div class="studioTop">
    <div class="brand"><img src="mark.svg" height="34" width="34" alt="">Pin<span>Lab</span></div>
    <h1>Viết &amp; chạy</h1>
    <nav><button id="wiring" aria-label="Nối dây" title="Quay lại sơ đồ nối dây">${icon('route')}<span>Nối dây</span></button>
    <button id="manual" class="subtle" aria-label="Hướng dẫn mô phỏng" title="Hướng dẫn mô phỏng">${icon('book')}<span>Hướng dẫn</span></button>
    <button id="halt" disabled>${icon('stop')}Dừng</button>
    <button class="primary" id="start" title="Chạy thử (Ctrl + Enter)">${icon('play')}Chạy thử</button></nav>
  </div>
  <div class="studioGrid">
    <section class="panel editor">
      <div class="editBar">
        <div class="tabs"><button id="sketch" class="tab current" aria-pressed="true">${icon('code')}PinLab.ino</button><button id="settingsTab" class="tab" aria-pressed="false">platformio.ini</button></div>
        <div class="actions">${button('copyDraft','copy','Sao chép mã')}${button('getDraft','download','Tải tệp')}</div>
      </div>
      <div class="editMenu">
        <span class="select"><select id="samples" aria-label="Chọn ví dụ"><option value="">Chọn ví dụ</option>${[...samples].map(([k,[v]])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></span>
        <button class="subtle" id="revert" title="Khôi phục mã trước khi đổi ví dụ" hidden>${icon('reset')}Hoàn tác</button>
        <span id="saveNote"></span>
      </div>
      <div class="textArea">
        <div id="gutter" aria-hidden="true"></div>
        <div class="editSurface">
          <pre id="highlight" aria-hidden="true"></pre>
          <textarea id="editorText" wrap="off" spellcheck="false" aria-label="Mã Arduino" autocomplete="off" autocapitalize="off" autocorrect="off" maxlength="170000"></textarea>
        </div>
      </div>
      <div class="editFoot"><span id="caret"></span><span id="fileStatus">Arduino C++</span><span>Ctrl + Enter</span></div>
    </section>
    <div class="results">
      <section class="panel previewPanel">
        <div class="resultTitle"><h2>${icon('display')}Mô phỏng</h2><span id="simState" role="status">Sẵn sàng</span></div>
        <div id="screenStage" class="${spi?'tft':scan?'scan':'oled'}">
          <div class="screenInfo"><strong>${title}</strong><span>${detail}</span></div>
          <div class="pcb" ${scan?'hidden':''}><canvas id="pixels" aria-label="Kết quả đồ họa mô phỏng"></canvas><i></i><i></i><i></i><i></i></div>
          ${scan?'<div class="virtualBus">'+icon('chip',54)+'<label>Địa chỉ thiết bị ảo <span class="select"><select id="i2cChip"><option value="60">0x3C</option><option value="61">0x3D</option><option value="39">0x27</option><option value="-1">Không có thiết bị</option></select></span></label></div><small>Đọc kết quả quét trong Serial Monitor</small>':''}
          <div class="screenFoot">${icon('chip',16)}${boards[cfg.board].name}</div>
        </div>
        <div id="pinLevels" hidden></div>
      </section>
      <section class="panel consolePane">
        <div class="resultTitle"><h2>${icon('terminal')}Serial Monitor</h2><span id="baud"></span>${button('clearSerial','trash','Xóa nhật ký')}</div>
        <div class="logArea"><div id="log" role="log"></div><button id="errorLine" hidden></button></div>
      </section>
      <div class="simNote">${icon('info',16)}<span>Mô phỏng một phần Arduino C++ trong trình duyệt. Không biên dịch firmware hoặc giao tiếp với bo thật.</span></div>
    </div>
  </div>
  <dialog id="guideStudio"><div class="resultTitle"><h2>${icon('book')}Hướng dẫn mô phỏng</h2>${button('guideClose','close','Đóng hướng dẫn')}</div>
    <div class="helpBody"><p>Chỉnh sửa <b>PinLab.ino</b> rồi bấm <b>Chạy thử</b> hoặc <b>Ctrl + Enter</b>. Mã chạy trong trình duyệt. Thẻ platformio.ini chỉ hiển thị cấu hình do sơ đồ sinh ra.</p>
    <h3>Các lệnh có thể thử</h3>
    <ul><li><code>setup()</code>, <code>loop()</code>, hàm tự tạo, biến số, mảng một chiều, if, for, while, delay, millis, random, sin, cos.</li>
    <li><code>Serial.print()</code>, println, printf, pinMode, digitalWrite và digitalRead. Đầu vào chưa được kích ở mức 0, INPUT_PULLUP ở mức 1.</li>
    <li><code>tft.fillScreen()</code>, setRotation, setCursor, setTextColor, setTextSize, print, drawLine, drawPixel, drawRect, fillRect, fillCircle, drawCircle, drawTriangle, fillTriangle, drawRGBBitmap.</li>
    <li><code>Wire.begin()</code>, beginTransmission và endTransmission trên bus ảo. Với SSD1306, gọi <code>oled.display()</code> sau khi vẽ. Địa chỉ ảo do bạn chọn, không phải kết quả dò bo thật.</li></ul>
    <h3>Phạm vi kiểm tra</h3>
    <p>PinLab đối chiếu chân trong mã với sơ đồ. Giả lập này không đo điện áp, tốc độ bus, tín hiệu BLK, bộ nhớ hay trạng thái khởi động. Phông chữ, phép tính và thời gian có thể khác phần cứng. Chưa hỗ trợ con trỏ tổng quát, lớp tự tạo, thư viện ngoài danh sách, Wi-Fi, Bluetooth hay FreeRTOS.</p>
    <p>Bản nháp được lưu trên trình duyệt này theo dự án. Khi đổi dây, mã tự viết được giữ lại. Dùng nút tải tệp để lưu lâu dài.</p></div>
  </dialog>`
  window.scrollTo(0,0)
  const input=$('editorText'),pre=$('highlight'),gutter=$('gutter'),log=$('log')
  let draft=cached??base,last=null
  let worker=null,timer,watchdog,ino=true,selection=[0,0,0,0],lastLine=0,error=0
  let display=makeDisplay($('pixels'),cfg)
  function save(){
    canSave=saveDraft(draft)
    $('saveNote').textContent=canSave?'Đã lưu trên máy':'Lưu tạm trong thẻ'
  }
  function sync(){
    gutter.scrollTop=pre.scrollTop=input.scrollTop;pre.scrollLeft=input.scrollLeft
  }
  function caret(){
    const a=input.value.slice(0,input.selectionStart)
    const row=a.split('\n').length
    $('caret').textContent='Dòng '+row+', cột '+(a.length-a.lastIndexOf('\n'))
    if(lastLine!==row){
      gutter.children[lastLine-1]?.classList.remove('active')
      gutter.children[row-1]?.classList.add('active');lastLine=row
    }
  }
  function paint(){
    const src=input.value
    pre.innerHTML=syntax(src)+'\n'
    gutter.innerHTML=src.split('\n').map((_,i)=>'<div'+(ino&&error===i+1?' class="bad"':'')+'>'+(i+1)+'</div>').join('')
    lastLine=0;caret();sync()
  }
  function selectTab(isCode){
    if(ino&&input.value!==''&&!isCode)selection=[input.selectionStart,input.selectionEnd,input.scrollTop,input.scrollLeft]
    ino=isCode
    $('sketch').classList.toggle('current',ino);$('settingsTab').classList.toggle('current',!ino)
    $('sketch').setAttribute('aria-pressed',ino);$('settingsTab').setAttribute('aria-pressed',!ino)
    input.readOnly=!ino;input.setAttribute('aria-label',ino?'Mã Arduino':'Cấu hình PlatformIO')
    $('fileStatus').textContent=ino?'Arduino C++':'Chỉ đọc'
    $('samples').disabled=!ino
    $('revert').hidden=!ino||last===null
    input.value=ino?draft:config
    const [a,b,top,left]=ino?selection:[0,0,0,0]
    input.setSelectionRange(a,b);paint();input.scrollTop=top;input.scrollLeft=left;sync()
  }
  function state(label,c=''){
    $('simState').textContent=label;$('simState').className=c
  }
  function end(){
    if(worker)worker.terminate()
    worker=null;clearInterval(watchdog)
    $('halt').disabled=true
    if($('i2cChip'))$('i2cChip').disabled=false
  }
  function stop(){end();state('Đã dừng')}
  function clearError(){error=0;$('errorLine').hidden=true;gutter.querySelector('.bad')?.classList.remove('bad')}
  function changed(){
    if(!ino)return
    if(worker)end()
    clearError()
    state('Chưa chạy lại');draft=input.value;paint()
    $('saveNote').textContent='Đang lưu…'
    clearTimeout(timer);timer=setTimeout(save,280)
  }
  input.oninput=changed
  input.onscroll=sync
  input.onkeyup=input.onclick=input.onselect=caret
  input.onkeydown=e=>{
    if(!ino)return
    if(e.key==='Tab'&&!e.shiftKey){
      e.preventDefault()
      input.setRangeText('  ',input.selectionStart,input.selectionEnd,'end')
      changed()
    }else if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&ino){
      e.preventDefault()
      const before=input.value.slice(0,input.selectionStart).split('\n').pop()
      const indent=before.match(/^\s*/)[0]+(before.trimEnd().endsWith('{')?'  ':'')
      const added='\n'+indent
      if(!document.execCommand('insertText',false,added)){
        input.setRangeText(added,input.selectionStart,input.selectionEnd,'end');changed()
      }
    }
  }
  function append(text,style=''){
    if(!text)return
    const last=log.lastElementChild
    if(last&&last.className===style&&last.textContent.length<2048)last.textContent+=text
    else {
      const el=document.createElement('span')
      el.className=style;el.textContent=text;log.append(el)
    }
    while(log.children.length>75||log.textContent.length>36000)log.firstElementChild?.remove()
    log.parentElement.scrollTop=log.parentElement.scrollHeight
  }
  function fail(line,msg){
    end();state('Lỗi mô phỏng','failed')
    error=line
    const el=$('errorLine')
    el.hidden=false;el.textContent=(line?'Dòng '+line+' · ':'')+msg
    if(line)gutter.children[line-1]?.classList.add('bad')
    el.scrollIntoView({block:'nearest'})
  }
  $('errorLine').onclick=()=>{
    if(!error)return
    if(!ino)selectTab(true)
    const parts=draft.split('\n'),a=parts.slice(0,error-1).reduce((a,s)=>a+s.length+1,0)
    input.focus();input.setSelectionRange(a,a+(parts[error-1]?.length||0))
    input.scrollTop=Math.max(0,(error-3)*parseFloat(getComputedStyle(input).lineHeight));sync();caret()
  }
  function pin(pin,value){
    $('pinLevels').hidden=false
    let el=$('live'+pin)
    if(!el){el=document.createElement('span');el.id='live'+pin;$('pinLevels').append(el)}
    el.className=value?'high':'low';el.textContent='GPIO '+pin+' · '+(value?'HIGH':'LOW')
  }
  function run(preview=false){
    if(!canRun){notify('V2 hỗ trợ mô phỏng một màn hình. Bạn có thể tải mã và chạy qua PlatformIO.');return}
    preview=preview===true
    end();clearError()
    if(!ino)selectTab(true)
    if(!preview)save()
    log.replaceChildren();$('pinLevels').hidden=true;$('pinLevels').replaceChildren()
    $('baud').textContent=''
    state('Đang chạy','live')
    display=makeDisplay($('pixels'),cfg)
    const address=Number($('i2cChip')?.value??cfg.address)
    if(scan)append(address<0?'Bus ảo trống.\n':'Thiết bị ảo ở 0x'+address.toString(16).toUpperCase()+'.\n','runNote')
    try{
      worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
      const task=worker
      let seen=Date.now()
      watchdog=setInterval(()=>{if(Date.now()-seen>7000)fail(0,'Đã ngắt chương trình không phản hồi. Kiểm tra vòng lặp.')},1000)
      $('halt').disabled=false
      if($('i2cChip'))$('i2cChip').disabled=true
      worker.onmessage=({data})=>{
        if(worker!==task)return
        seen=Date.now()
        if(data.state==='alive')return
        try{
          for(const [kind,...a] of data.list){
            if(kind==='serial')append(a[0])
            if(kind==='baud')$('baud').textContent=a[0]+' baud'
            if(kind==='note')append(a[0]+'\n','runNote')
            if(kind==='draw')display.draw(...a)
            if(kind==='pin')pin(...a)
          }
          display.flush()
          if(data.state==='done'){
            end();state(preview?'Xem trước':'Đã chạy xong',preview?'':'live')
            if(preview){
              append('Bấm Chạy thử để xem dữ liệu Serial.','runNote')
              if(generated.issues.length)append('\n'+generated.issues.map(i=>i.title).join(' · '),'runNote')
            }
            if(!log.textContent)append('Đã thực hiện setup(). Không có dữ liệu Serial.','runNote')
          }
          if(data.error)fail(data.error.line,data.error.message)
        }catch(e){fail(0,e.message)}
      }
      worker.onerror=e=>{if(worker===task)fail(0,e.message||'Không thể mở trình mô phỏng. Thử tải lại trang.')}
      worker.postMessage({text:draft,cfg,revision,address})
    }catch(e){fail(0,e.message)}
    if(!preview&&matchMedia('(max-width:850px)').matches)$('screenStage').parentElement.scrollIntoView({block:'start'})
  }
  function replaceCode(s){
    last=draft
    selection=[0,0,0,0];draft=s;selectTab(true);changed();save();input.focus({preventScroll:true})
  }
  $('samples').onchange=e=>{
    const row=samples.get(e.target.value)
    if(!row)return
    e.target.value=''
    if(draft!==base && draft!==row[1]() && !confirm('Thay bản nháp bằng ví dụ đã chọn? Có thể hoàn tác ngay trong trình soạn thảo.'))return
    replaceCode(row[1]())
    notify('Đã mở ví dụ “'+row[0]+'”')
  }
  $('revert').onclick=()=>{if(last!==null){replaceCode(last);last=null;$('revert').hidden=true}}
  $('halt').onclick=stop
  $('start').onclick=run
  $('sketch').onclick=()=>{if(!ino)selectTab(true)}
  $('settingsTab').onclick=()=>{if(ino)selectTab(false)}
  $('wiring').onclick=onExit
  $('getDraft').onclick=()=>download(ino?'PinLab.ino':'platformio.ini',input.value,'text/plain;charset=utf-8')
  $('copyDraft').onclick=async()=>{
    let ok=false
    try{await navigator.clipboard.writeText(input.value);ok=true}catch{
      input.focus();input.select()
      try{ok=document.execCommand('copy')}catch{}
    }
    notify(ok?'Đã sao chép '+(ino?'PinLab.ino':'platformio.ini'):'Đã chọn mã. Nhấn Ctrl+C để sao chép.')
  }
  $('manual').onclick=()=>$('guideStudio').showModal()
  $('guideClose').onclick=()=>$('guideStudio').close()
  $('clearSerial').onclick=()=>{log.replaceChildren();clearError()}
  if($('i2cChip'))$('i2cChip').onchange=()=>state('Chưa chạy lại')
  const shortcut=e=>{
    if($('guideStudio').open)return
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}
    if(e.key==='Escape'&&worker)stop()
    if(e.key.toLowerCase()==='s'&&(e.ctrlKey||e.metaKey)){e.preventDefault();save();notify(canSave?'Đã lưu bản nháp trên trình duyệt':'Đang lưu tạm. Hãy tải mã trước khi đóng thẻ.')}
  }
  window.addEventListener('keydown',shortcut)
  window.addEventListener('pagehide',save)
  dispose=()=>{
    clearTimeout(timer);save();end()
    window.removeEventListener('pagehide',save)
    window.removeEventListener('keydown',shortcut)
  }
  selectTab(true)
  $('saveNote').textContent=cached!=null?'Đã mở bản nháp':'Mã từ sơ đồ'
  append('Bấm Chạy thử để xem dữ liệu Serial.','runNote')
  if(generated.issues.length)append('\n'+generated.issues.map(i=>i.title).join(' · '),'runNote')
  if(!canRun){
    $('start').disabled=true
    $('start').title='Mô phỏng chỉ hỗ trợ một màn hình'
    $('screenStage').className='offline'
    $('screenStage').innerHTML='<div>'+icon('layers',36)+'<h3>Mạch '+project.modules.length+' module</h3><p>V2 hỗ trợ viết và xuất mã cho mạch này. Mô phỏng hiện dùng được với một màn hình SPI hoặc I2C.</p></div>'
    state('Chỉ soạn mã')
    $('log').textContent='Dùng Xuất mã ở sơ đồ để tải dự án PlatformIO.'
  }else if(preview)run()
  else if(spi&&cached===null)run(true)
  return true
}
