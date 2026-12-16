import {boards} from '../model.mjs'
import {asLegacy,newCode} from '../core/project.mjs'
import {generate} from '../core/generate.mjs'
import {archive} from '../core/archive.mjs'
import {blocking} from '../core/validate.mjs'
import {isSimulatable} from '../core/catalog.mjs'
import {patternCode,landscape} from '../pattern.mjs'
import {enterStudio,leaveStudio} from '../studio.mjs'
import {icon} from '../icons.mjs'
import {syntax} from './syntax.mjs'
import {$,popup,modal,notify,esc,download} from './common.mjs'

export function editorActions({read,save,backup,render}){
  function getCode(){
    const result=generate(read())
    const errors=result.issues.filter(i=>i.level==='error')
    if(!blocking(errors))return result
    popup('Cần sửa cấu hình','error',errors.map(i=>'<p>'+esc(i.title)+' · '+esc(i.message)+'</p>').join('')+
      '<div class="buttons"><button id="resolve">Xem lỗi đầu tiên</button></div>')
    $('resolve').onclick=()=>{modal.close();document.querySelector('[data-issue]')?.click()}
  }
  function openEditor(preview=false,keep=false){
    const p=read(),generated=getCode()
    if(!generated)return
    if(!keep&&p.code.text!==null&&p.code.baseHash!==generated.baseHash){
      popup('So sánh bản nháp và sơ đồ','code',`<p>Bản nháp có thể dùng chân cũ. Kiểm tra các dòng khác nhau trước khi chạy.</p>
        <div class="compare"><section><h3>Bản nháp</h3><pre>${esc(p.code.text)}</pre></section><section><h3>Mã theo sơ đồ</h3><pre>${esc(generated.ino)}</pre></section></div>
        <div class="buttons"><button id="keep">Giữ nháp</button><button id="accept" class="primary">Lưu bản sao và nhận mã mới</button></div>`,'codeModal')
      $('keep').onclick=()=>{modal.close();openEditor(false,true)}
      $('accept').onclick=()=>{
        modal.close()
        if(!backup())return
        p.code=newCode();save();openEditor(false,true)
      }
      return
    }
    const canRun=isSimulatable(p)
    const saveDraft=text=>{
      if(text===p.code.text || (text===generated.ino&&p.code.text===null))return save()
      p.code=text===generated.ino?newCode():{source:'user',text,baseHash:p.code.source==='user'?p.code.baseHash:generated.baseHash}
      return save()
    }
    enterStudio({cfg:asLegacy(p),revision:p.board.revision,project:p,generated,canRun,saveDraft,
      syntax,notify,download,preview,onExit(){
        leaveStudio()
        history.replaceState(null,'',location.pathname+location.search)
        render()
        $('openStudio').focus({preventScroll:true})
      }})
    if(location.hash!=='#code')history.pushState(null,'','#code')
  }
  function codeModal(){
    const p=read(),base=getCode()
    if(!base)return
    const hasDraft=p.code.text!==null,spi=p.modules.length===1&&p.modules[0].type==='st7789'
    popup('Xuất mã','code',`<p><b>${boards[p.board.id].name}</b> · ${p.modules.length} module</p>
      ${base.issues.map(i=>'<p class="caution">'+esc(i.title+' · '+i.message)+'</p>').join('')}
      ${hasDraft?'<label>Nguồn mã<span class="select"><select id="origin"><option value="generated">Từ sơ đồ</option><option value="draft">Bản nháp đã sửa</option></select></span></label>':''}
      <div class="codeBar"><div class="tabs"><button class="tab current" id="cpp">Arduino</button><button class="tab" id="pio">platformio.ini</button></div>
      <div class="actions"><button id="saveCode" class="square" title="Tải tệp" aria-label="Tải tệp">${icon('download')}</button><button id="copy" class="primary">${icon('copy')}Sao chép</button></div></div>
      ${spi?'<label id="artOption" class="check"><input type="checkbox" id="testArt">Thêm hình phong cảnh mẫu vào mã TFT</label>':''}
      <pre tabindex="0" id="source"></pre><p class="smallNote" id="how"></p>
      <div class="buttons"><button id="runCopy">${icon('code')}Mở trình soạn thảo</button><button id="zip">${icon('download')}Tải gói ZIP</button></div>
      <p id="copyStatus" role="status"></p>`,'codeModal')
    let cpp=true,source,ino
    function refresh(){
      const draft=$('origin')?.value==='draft'
      ino=draft?p.code.text:$('testArt')?.checked?generate(p,patternCode(landscape())).ino:base.ino
      source=cpp?ino:base.ini
      for(const id of ['cpp','pio']){
        $(id).classList.toggle('current',(id==='cpp')===cpp)
        $(id).setAttribute('aria-pressed',(id==='cpp')===cpp)
      }
      if(spi)$('artOption').hidden=draft||!cpp
      $('source').innerHTML=syntax(source)
      $('source').scrollTop=0
      $('copyStatus').textContent=''
      $('copy').innerHTML=icon('copy')+'Sao chép'
      $('how').textContent=draft?'Dùng bản nháp. Hãy đối chiếu chân và thư viện tự thêm với platformio.ini từ sơ đồ.':'Gói gồm Arduino/PinLab/PinLab.ino và dự án PlatformIO với src/main.cpp cùng platformio.ini.'
      $('runCopy').textContent=draft?'Mở bản nháp':hasDraft?'Mở mã này trong bản sao':isSimulatable(p)?'Chạy thử':'Mở trình soạn thảo'
    }
    $('cpp').onclick=()=>{cpp=true;refresh()}
    $('pio').onclick=()=>{cpp=false;refresh()}
    if(spi)$('testArt').onchange=refresh
    if(hasDraft)$('origin').onchange=refresh
    $('zip').onclick=()=>download('PinLab.zip',archive(ino,base.ini),'application/zip')
    $('saveCode').onclick=()=>download(cpp?'PinLab.ino':'platformio.ini',source)
    $('runCopy').onclick=()=>{
      const draft=$('origin')?.value==='draft'
      modal.close()
      if(draft)return openEditor()
      if(hasDraft&&!backup(true))return
      read().code=ino===base.ino?newCode():{source:'user',text:ino,baseHash:base.baseHash}
      save()
      openEditor(isSimulatable(read()))
    }
    $('copy').onclick=async()=>{
      const original=source
      try{await navigator.clipboard.writeText(original)}
      catch{
        if(!$('source')||original!==source)return
        window.getSelection().selectAllChildren($('source'))
        try{if(!document.execCommand('copy'))throw Error()}catch{
          $('copyStatus').textContent='Đã chọn mã. Dùng Ctrl+C hoặc tải tệp.';return
        }
      }
      if($('copy')&&source===original)$('copy').innerHTML=icon('check')+'Đã sao chép'
    }
    refresh()
  }
  $('export').onclick=codeModal
  $('openStudio').onclick=()=>openEditor()
  addEventListener('hashchange',()=>{
    if(location.hash==='#code')openEditor()
    else if(!$('studio').hidden){leaveStudio();render()}
  })
  if(location.hash==='#code')openEditor()
  return openEditor
}
