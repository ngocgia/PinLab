import {extraSamples} from './ui/peripheral-panel.mjs'
import {firmwareSummary} from './ui/firmware.mjs'
import {archive} from './core/archive.mjs'
import {icon} from './icons.mjs'
import {boards,sketch} from './model.mjs'
import {simulationPanel} from './ui/simulation.mjs'
import {sketchRunner} from './ui/run.mjs'
import {hasSingleDisplay,titleOf} from './core/catalog.mjs'
import {patternCode,landscape} from './pattern.mjs'

const $=id=>document.getElementById(id)
const button=(id,symbol,title)=>'<button class="square" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icon(symbol)+'</button>'
// Opening a file never executes its draft. Only a generated TFT can be previewed implicitly.
export function onEditorOpen(project,requested=false){
  if(requested)return 'run'
  if(project.code.text===null&&hasSingleDisplay(project)&&project.modules[0].type==='st7789')return 'preview'
  return 'idle'
}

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
  const single=hasSingleDisplay(project)
  const studio=$('studio'),spi=single&&cfg.screen==='spi',scan=single&&!spi&&cfg.driver==='wire'
  const {ino:base,ini:config}=generated
  const cached=project.code.text
  const samples=single?examples(cfg,revision):new Map([['base',['Mã từ sơ đồ',()=>base]]])
  if(canRun)extraSamples(project,base,samples)
  let canSave=true
  const title=spi?'ST7789':scan?'Bus I2C':'OLED SSD1306'
  const detail=spi?'240 × 240 · SPI_MODE'+cfg.mode:scan?'Thiết bị ảo':'128 × '+(cfg.driver==='oled32'?32:64)+' · '+cfg.address
  document.querySelector('.mast').hidden=true
  $('configPage').hidden=true
  studio.hidden=false
  studio.innerHTML=`<div class="studioTop">
    <div class="brand"><img src="mark.svg" height="34" width="34" alt="">Pin<span>Lab</span></div>
    <h1>${canRun?'Viết &amp; chạy':'Viết mã Arduino'}</h1>
    <nav><button id="wiring" aria-label="Nối dây" title="Quay lại sơ đồ nối dây">${icon('route')}<span>Nối dây</span></button>
    <button id="manual" class="subtle" aria-label="Hướng dẫn mô phỏng" title="Hướng dẫn mô phỏng">${icon('book')}<span>Hướng dẫn</span></button>
     ${canRun?'':'<button class="primary" id="firmwareZip">'+icon('download')+'Tải ZIP</button>'}
    <button id="halt" ${canRun?'':'hidden'} disabled>${icon('stop')}Dừng</button>
    <button class="primary" id="start" ${canRun?'':'hidden'} title="Chạy thử (Ctrl + Enter)">${icon('play')}Chạy thử</button></nav>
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
      <div class="editFoot"><span id="caret"></span><span id="fileStatus">Arduino C++</span><span>${canRun?'Ctrl + Enter':'Ctrl + S'}</span></div>
    </section>
     ${canRun?'':firmwareSummary(project)}
    <div class="results" ${canRun?'':'hidden'}>
      <section class="panel previewPanel">
        <div class="resultTitle"><h2>${icon('display')}Mô phỏng</h2><span id="simState" role="status">Sẵn sàng</span><time id="simTime">0,0 s</time>
          <button id="pause" disabled class="square" aria-label="Tạm dừng" title="Tạm dừng">${icon('pause')}</button></div>
        <div id="screenStage" class="${spi?'tft':scan?'scan':'oled'}">
          <div class="screenInfo"><strong>${title}</strong><span>${detail}</span></div>
          <div class="pcb" ${scan?'hidden':''}><canvas id="pixels" aria-label="Kết quả đồ họa mô phỏng"></canvas><i></i><i></i><i></i><i></i></div>
          ${scan?'<div class="virtualBus">'+icon('chip',54)+'<label>Địa chỉ thiết bị ảo <span class="select"><select id="i2cChip"><option value="60">0x3C</option><option value="61">0x3D</option><option value="39">0x27</option><option value="-1">Không có thiết bị</option></select></span></label></div><small>Đọc kết quả quét trong Serial Monitor</small>':''}
          <div class="screenFoot">${icon('chip',16)}${boards[cfg.board].name}</div>
        </div>
        <div id="pinLevels" hidden></div>
      </section>
      <section class="panel consolePane">
        <div class="resultTitle"><h2>${icon('terminal')}Serial Monitor</h2><span id="baud"></span>
          <span id="filterWrap" class="select"><select id="logFilter" aria-label="Lọc nhật ký"><option value="">Serial</option><option value="*">Tất cả</option></select></span>${button('clearSerial','trash','Xóa nhật ký')}</div>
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
    <h3>Thao tác trong V3</h3>
    <p>Nhấn Chạy thử để chạy lại từ đầu. Dùng nút tạm dừng cạnh đồng hồ để giữ nguyên thời gian. Chỉnh đầu vào khi tạm dừng sẽ có hiệu lực khi tiếp tục.</p>
    <p>Với DHT22, kéo thanh nhiệt độ, độ ẩm hoặc chọn Mất tín hiệu. Mẫu đọc mỗi 2 giây mô phỏng. Sửa LIMIT_C để đổi ngưỡng. Nhấn rồi nhả nút để tắt còi trong đợt nóng hiện tại. Âm thanh mặc định tắt.</p>
    <p>Đọc cảm biến bằng DHT(pin, DHT22), begin(), readTemperature(), readHumidity() và isnan(). Mỗi OLED dùng địa chỉ riêng, mỗi TFT trên bus chung cần CS riêng. Bộ lọc Serial cho phép xem sự kiện từng module.</p>
    <h3>Thử thiết bị trong V3.2</h3>
    <p>Các ô “Thử” tạo tín hiệu ảo riêng, không sửa mã xuất. GPS phát bản tin RMC tổng hợp. RTC dùng giờ UTC bạn đặt khi bắt đầu. Chọn lỗi trước khi chạy lại để kiểm tra setup().</p>
    <p>Với thẻ, chọn “Ghi và đọc thẻ ảo” trong Chọn ví dụ. Ví dụ ghi vào /pinlab-demo.txt nếu nạp lên bo thật. Dữ liệu mô phỏng chỉ tồn tại trong một lượt chạy.</p>
    <p>Servo dùng nhánh LEDC 3.x. A4988 đếm cạnh lên STEP theo DIR với EN thấp. Âm thanh hiển thị biên độ sóng tổng hợp ở từng đầu I2S. Để thử kết nối, bật mạng ảo hoặc chọn ví dụ SSID giả. Không nhập thông tin mạng thật.</p>
    <p>Giữ nguyên khối khởi tạo I2S và BLE do PinLab sinh. Bạn có thể đổi thông số trên sơ đồ. Mô phỏng chỉ hỗ trợ các API trong ví dụ và không truy cập mạng, Bluetooth, micro hay vị trí thực.</p>
    <h3>Phạm vi kiểm tra</h3>
    <p>PinLab đối chiếu chân trong mã với sơ đồ. Giả lập này không đo điện áp, tốc độ bus, tín hiệu BLK, bộ nhớ hay trạng thái khởi động. Phông chữ, phép tính và thời gian có thể khác phần cứng. Chưa hỗ trợ con trỏ tổng quát, lớp tự tạo, thư viện ngoài danh sách hay FreeRTOS.</p>
    <p>Bản nháp được lưu trên trình duyệt này theo dự án. Khi đổi dây, mã tự viết được giữ lại. Dùng nút tải tệp để lưu lâu dài.</p></div>
  </dialog>`
  window.scrollTo(0,0)
  const input=$('editorText'),pre=$('highlight'),gutter=$('gutter'),log=$('log')
  let draft=cached??base,last=null
  let timer,ino=true,selection=[0,0,0,0],lastLine=0,error=0
  let previewing=false,paused=false
  const runner=sketchRunner(receive,fail)
  const panel=canRun?simulationPanel(project,(id,values)=>runner.input(id,values)):null
  const names=new Map(project.modules.map(m=>[m.id,titleOf(project,m)]))
  const filter=$('logFilter')
  for(const [id,name] of names)filter.add(new Option(name,id))
  const records=[]
  let characters=0
  filter.onchange=()=>{
    log.replaceChildren()
    for(const entry of records)if(visible(entry))show(entry.text,entry.style)
  }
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
  function setPaused(flag){
    paused=flag
    panel?.pause(flag)
    const el=$('pause')
    el.title=flag?'Tiếp tục':'Tạm dừng'
    el.setAttribute('aria-label',el.title)
    el.innerHTML=icon(flag?'play':'pause')
  }
  function end(clear=true){
    runner.stop();panel?.finish(clear);setPaused(false)
    $('halt').disabled=$('pause').disabled=true
    if($('i2cChip'))$('i2cChip').disabled=false
  }
  $('pause').onclick=()=>{
    if(!runner.active)return
    runner.pause(!paused)
    setPaused(!paused)
    state(paused?'Tạm dừng':'Đang chạy',paused?'':'live')
  }
  function stop(){end();state('Đã dừng')}
  function clearError(){error=0;$('errorLine').hidden=true;gutter.querySelector('.bad')?.classList.remove('bad')}
  function changed(){
    if(!ino)return
    if(runner.active)end()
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
  function visible(entry){
    return filter.value==='*'||filter.value===(entry.id??'')
  }
  function clearLog(){
    records.length=0;characters=0;log.replaceChildren()
  }
  function append(text,style='',id=null){
    if(!text)return
    text=String(text).slice(-32000)
    const entry={text,style,id}
    records.push(entry)
    characters+=text.length
    while(records.length>500||characters>36000)characters-=records.shift().text.length
    if(visible(entry))show(text,style)
  }
  function event(id,text,ms){
    if(!id)return
    append('['+(ms/1000).toFixed(2)+' s] '+names.get(id)+' · '+text+'\n','runNote',id)
  }
  function show(text,style){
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
  function receive(data){
    $('simTime').textContent=(data.ms/1000).toFixed(1).replace('.',',')+' s'
    for(const [kind,id,...args] of data.list){
      if(kind==='serial')append(args[0])
      if(kind==='baud')$('baud').textContent=args[0]+' baud'
      if(kind==='note')append(args[0]+'\n','runNote',id)
      if(kind==='draw'){
        panel.draw(id,...args)
        if(args[0]==='print')event(id,'In '+String(args[1]).trim(),data.ms)
      }
      if(kind==='pin'){
        panel.pin(id,args[1])
        if(single||!id)pin(...args)
        event(id,'GPIO '+args[0]+(args[1]?' HIGH':' LOW'),data.ms)
      }
      if(kind==='device'){panel.device(id,...args);event(id,args[0],data.ms)}
      if(kind==='sample'){
        panel.sample(id,...args)
        event(id,args[0]===null?'Lỗi đọc':args[0]+' °C · '+args[1]+'%',data.ms)
      }
    }
    if(data.list.some(([op])=>op==='draw'))panel.flush()
    if(data.error){fail(data.error.line,data.error.message);return}
    if(data.state==='done'){
      end(false);state(previewing?'Xem trước':'Đã chạy xong',previewing?'':'live')
      if(previewing)append('Bấm Chạy thử để xem dữ liệu Serial.','runNote')
      if(!log.textContent)append('Đã thực hiện setup(). Không có dữ liệu Serial.','runNote')
    }
  }
  function run(preview=false){
    if(!canRun){notify('Dự án có module chưa hỗ trợ mô phỏng.');return}
    const invalid=$('screenStage').querySelector('input:invalid')
    if(invalid){invalid.reportValidity();return}
    previewing=preview===true
    if(runner.active)end()
    clearError()
    if(!ino)selectTab(true)
    if(!previewing)save()
    clearLog();$('pinLevels').hidden=true;$('pinLevels').replaceChildren()
    $('baud').textContent='';$('simTime').textContent='0,0 s'
    state('Đang chạy','live')
    const initial=panel.begin()
    if(scan){
      const address=Number($('i2cChip').value)
      append(address<0?'Bus ảo trống.\n':'Thiết bị ảo ở 0x'+address.toString(16).toUpperCase()+'.\n','runNote')
      $('i2cChip').disabled=true
    }
    try{
      $('halt').disabled=$('pause').disabled=false
      runner.start(draft,project,initial)
    }catch(e){fail(0,e.message)}
    if(!previewing&&matchMedia('(max-width:850px)').matches)$('screenStage').parentElement.scrollIntoView({block:'start'})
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
  $('clearSerial').onclick=()=>{clearLog();clearError()}
  if($('i2cChip'))$('i2cChip').onchange=()=>state('Chưa chạy lại')
  const shortcut=e=>{
    if($('guideStudio').open)return
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}
    if(e.key==='Escape'&&runner.active)stop()
    if(e.key.toLowerCase()==='s'&&(e.ctrlKey||e.metaKey)){e.preventDefault();save();notify(canSave?'Đã lưu bản nháp trên trình duyệt':'Đang lưu tạm. Hãy tải mã trước khi đóng thẻ.')}
  }
  window.addEventListener('keydown',shortcut)
  const onHide=()=>{save();if(runner.active)stop()}
  window.addEventListener('pagehide',onHide)
  dispose=()=>{
    clearTimeout(timer);save();end();panel?.dispose()
    window.removeEventListener('pagehide',onHide)
    window.removeEventListener('keydown',shortcut)
  }
  selectTab(true)
  $('saveNote').textContent=cached!=null?'Đã mở bản nháp':'Mã từ sơ đồ'
  if(!single)filter.value='*'
  append('Bấm Chạy thử để xem dữ liệu Serial.','runNote')
  if(generated.issues.length)append('\n'+generated.issues.map(i=>i.title).join(' · '),'runNote')
  if(!canRun){
    $('firmwareZip').onclick=()=>{
      save()
      download('PinLab.zip',archive(draft,config),'application/zip')
    }
    $('start').disabled=true
    state('Chưa hỗ trợ')
  }else{
    const mode=onEditorOpen(project,preview)
    if(mode!=='idle')run(mode==='preview')
  }
  return true
}
