import {workspace,entrypoint} from '../import/workspace.mjs'
import {draft} from '../import/saved.mjs'
import {icon} from '../icons.mjs'
import {makeDisplay} from '../screen.mjs'
import {asLegacy} from '../core/project.mjs'
import {bareBoard} from '../sim/bare.mjs'
import {sketchRunner} from './run.mjs'
import {$,esc,opt,modal,download,popup} from './common.mjs'

const name=path=>path.split('/').pop()
const numberLines=text=>Array.from({length:Math.min(20000,text.split('\n').length)},(_,i)=>i+1).join('\n')
const position=loc=>esc(name(loc.path))+' · '+loc.line
export function workbench({entries,item,target,back,create}){
  const ws=workspace(entries)
  let path=entrypoint(item,ws.paths),dirty=false,alive=true,editor,review,analyzer,timer,deadline,errorLoc,screen,version=0
  popup('Xưởng mã','code',`<div class="wbBar">
    <button id="wbBack">${icon('folder')}Báo cáo</button>
    <span class="wbProject">${esc(item.type)}${item.env?' · '+esc(item.env.name):''}</span>
    <span class="select"><select id="wbTarget" aria-label="Chip cho mã nguồn">${opt('','Chọn chip',target)}${opt('s3','ESP32-S3',target)}${opt('c3','ESP32-C3',target)}</select></span>
    <button id="wbSave">${icon('sd')}Lưu bản sao</button>
    <button id="wbExport">${icon('download')}Tải ZIP</button>
    <button class="primary" id="wbRun" disabled>${icon('play')}Chạy nhanh</button>
    <button id="wbStop" hidden>${icon('stop')}Dừng</button>
  </div>
  <div class="wbBody">
    <section class="wbSource">
      <div class="wbFile"><span class="select"><select id="wbPath" aria-label="Tệp đang mở"></select></span>
      <button id="wbRestore" class="square" aria-label="Khôi phục tệp gốc" title="Khôi phục tệp gốc">${icon('undo')}</button></div>
      <div class="wbTabs" id="wbTabs"></div>
      <div class="wbEdit"><pre aria-hidden="true" id="wbNums"></pre><textarea id="wbText" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Mã nguồn tệp"></textarea></div>
      <div class="wbFoot"><span id="wbCursor"></span><span id="wbStatus" role="status"></span></div>
    </section>
    <section class="wbInspect">
      <div class="wbSwitch"><button id="wbGPIO" aria-pressed="true">${icon('connector')}Chân GPIO</button><button id="wbResult" aria-pressed="false">${icon('terminal')}Kết quả</button></div>
      <div id="wbEvidence"></div>
      <div id="wbOutput" hidden>
        <div class="fwTop"><b>Mô phỏng Arduino</b><span id="wbTime"></span></div>
        <canvas id="wbCanvas" hidden aria-label="Màn hình mô phỏng"></canvas>
        <div id="wbLevels"></div>
        <div class="wbTermTitle">Serial Monitor</div>
        <pre class="fwConsole" id="wbLog" tabindex="0"></pre>
        <button id="wbLocate" hidden>Đến dòng lỗi</button>
        <p class="smallNote">Chạy tập con C++ bằng trình thông dịch. Kết quả chỉ áp dụng cho lần mô phỏng này.</p>
      </div>
    </section>
  </div><div id="wbMessage" role="status"></div>`,'firmwareModal wbModal')
  editor=$('wbText')
  target=$('wbTarget').value
  const runner=sketchRunner(frame,failed)
  const tabs=new Set()
  const status=text=>{$('wbStatus').textContent=text}
  const message=text=>{$('wbMessage').textContent=text}
  function panel(output){
    $('wbOutput').hidden=!output
    $('wbEvidence').hidden=output
    $('wbGPIO').setAttribute('aria-pressed',!output)
    $('wbResult').setAttribute('aria-pressed',output)
  }
  function cursor(){
    const head=editor.value.slice(0,editor.selectionStart)
    $('wbCursor').textContent='Dòng '+head.split('\n').length+' · Cột '+(head.length-head.lastIndexOf('\n'))
  }
  function refresh(){
    $('wbPath').innerHTML=ws.paths.map(p=>opt(p,(ws.changed(p)?'● ':'')+p,path)).join('')
    $('wbTabs').innerHTML=[...tabs].map(p=>`<button data-file="${esc(p)}" aria-pressed="${p===path}" title="${esc(p)}">${esc(name(p))}${ws.changed(p)?' ●':''}</button>`).join('')
    for(const b of $('wbTabs').querySelectorAll('button'))b.onclick=()=>open(b.dataset.file)
    $('wbRestore').disabled=!ws.changed(path)
    status(dirty?'Chưa lưu · '+ws.changes+' tệp đã sửa':'Bản sao trong phiên này')
  }
  function open(next,line=0){
    if(!ws.paths.includes(next))return
    path=next;tabs.add(path)
    const text=ws.read(path)
    editor.readOnly=text===null
    editor.value=text??'Chỉ giữ lại trong ZIP · tệp nhị phân, không hỗ trợ hoặc vượt 2 MiB.'
    editor.scrollTop=0;editor.scrollLeft=0
    $('wbNums').textContent=numberLines(editor.value)
    refresh()
    editor.setSelectionRange(0,0)
    if(line){
      const rows=editor.value.split('\n')
      const start=rows.slice(0,line-1).reduce((n,s)=>n+s.length+1,0)
      editor.focus()
      editor.setSelectionRange(start,start+(rows[line-1]?.length||0))
      editor.scrollTop=Math.max(0,line-4)*parseFloat(getComputedStyle(editor).lineHeight)
    }
    cursor()
  }
  function append(text){
    const log=$('wbLog')
    log.textContent=(log.textContent+text).slice(-24000)
    log.scrollTop=log.scrollHeight
  }
  function stop(){
    runner.stop()
    $('wbRun').hidden=false
    $('wbStop').hidden=true
  }
  function failed(line,reason){
    stop()
    errorLoc=review?.map?.[line-1]
    $('wbLocate').hidden=!errorLoc
    append('\n'+(errorLoc?errorLoc.path+' · '+errorLoc.line+' · ':'')+reason+'\n')
    message('Đã dừng vì lỗi mô phỏng.')
  }
  function frame(data){
    $('wbTime').textContent=(data.ms/1000).toFixed(1)+' s'
    let serial=''
    for(const [kind,,...args] of data.list){
      if(kind==='serial')serial+=args[0]
      if(kind==='note')serial+=args[0]+'\n'
      if(kind==='draw')screen?.draw(...args)
      if(kind==='pin')$('wbLevels').textContent='GPIO '+args[0]+' · '+(args[1]?'HIGH':'LOW')
    }
    if(data.list.some(([op])=>op==='draw'))screen?.flush()
    if(serial)append(serial)
    if(data.error)return failed(data.error.line,data.error.message)
    if(data.state==='done'){stop();message('Đã kết thúc mô phỏng.')}
  }
  function run(){
    if(!review||review.issues.length)return
    panel(true)
    $('wbStop').hidden=false
    $('wbRun').hidden=true
    $('wbLog').textContent=$('wbLevels').textContent=''
    $('wbLocate').hidden=true
    const p=review.project||bareBoard(target)
    const display=p.modules.find(m=>['st7789','ssd1306'].includes(m.type))
    $('wbCanvas').hidden=!display
    screen=display?makeDisplay($('wbCanvas'),asLegacy(p,display)):null
    message('Đang mô phỏng bản sao · Sửa mã hoặc đổi chip để dừng.')
    try{runner.start(review.code,p)}catch(e){failed(0,e.message)}
  }
  function evidence(data){
    review=data
    $('wbRun').disabled=!!review.issues.length
    const locs=[]
    function link(loc){
      if(!loc?.path)return ''
      return `<button class="wbLink" data-loc="${locs.push(loc)-1}" title="${esc(loc.path)}">${position(loc)}</button>`
    }
    const rows=data.rows.map(r=>{
      const label=r.value===undefined?'Chưa rõ':r.key==='TFT.MODE'?'SPI_MODE'+r.value:r.value===-1?'−1':r.signal?'GPIO '+r.value:r.value
      return `<div class="wbRow"><div><span>${esc(r.key)}</span><b>${esc(label)}</b></div>
      <div>${link(r)} ${r.declarations.map(link).join('')}</div>
      ${r.reason?`<small>${esc(r.reason)}</small>`:''}</div>`
    }).join('')
    $('wbEvidence').innerHTML=`<div class="wbCheck ${data.issues.length?'warn':''}">${data.issues.length?'Cần kiểm tra trước khi chạy':'Sẵn sàng mô phỏng'}</div>
      ${data.issues.slice(0,15).map(i=>`<div class="wbIssue">${esc(i.message)} ${link(i)}</div>`).join('')}
      ${data.project&&!data.issues.length?`<div class="wbCreate"><label><input id="wbConfirm" type="checkbox">Tôi đã kiểm tra chân, module và nguồn 3,3 V của mạch tham chiếu.</label>
      <button id="wbMake" disabled>${icon('route')}Tạo mạch mới</button></div>`:''}
      ${rows||'<p>Chưa tìm thấy chân được khai báo trực tiếp.</p>'}
      ${data.notices.map(n=>`<p class="smallNote">${esc(n)}</p>`).join('')}`
    for(const b of $('wbEvidence').querySelectorAll('[data-loc]'))b.onclick=()=>{
      const loc=locs[b.dataset.loc];open(loc.path,loc.line)
    }
    if(data.project&&!data.issues.length){
      $('wbConfirm').onchange=e=>$('wbMake').disabled=!e.target.checked
      $('wbMake').onclick=()=>{
        if(!$('wbConfirm').checked||review!==data||!allowClose())return
        const p=structuredClone(data.project)
        if(!data.issues.length)p.code={source:'user',text:data.code,baseHash:null}
        if(create(p)){dirty=false;modal.close()}else message('Hãy lưu dự án đang mở trước khi tạo mạch mới.')
      }
    }
    message(data.issues.length?'Chọn vị trí tệp để xem dòng cần kiểm tra.':'Chọn Chạy nhanh để thử mã. Chỉ tạo mạch mới sau khi xác nhận các chân.')
  }
  function analyze(){
    stop()
    review=null
    analyzer?.terminate();analyzer=null
    clearTimeout(timer);clearTimeout(deadline)
    panel(false)
    $('wbRun').disabled=true
    $('wbEvidence').textContent='Đang đọc mã…'
    $('wbLog').textContent='Chưa có kết quả cho bản này.'
    $('wbLevels').textContent=$('wbTime').textContent=''
    $('wbCanvas').hidden=$('wbLocate').hidden=true
    message('')
    timer=setTimeout(()=>{
      const fail=message=>evidence({rows:[],notices:[],issues:[{message}]})
      try{
        const sources=ws.sources()
        const worker=analyzer=new Worker(new URL('../analysis/worker.mjs',import.meta.url),{type:'module'})
        function done(result){
          if(!alive||analyzer!==worker)return
          clearTimeout(deadline)
          worker.terminate();analyzer=null
          if(typeof result==='string')fail(result)
          else evidence(result)
        }
        worker.onmessage=e=>done(e.data)
        worker.onerror=()=>done('Không mở được bộ phân tích.')
        deadline=setTimeout(()=>done('Đã dừng phân tích do quá thời gian.'),4000)
        worker.postMessage({sources,item,target})
      }catch(e){fail(e.message)}
    },220)
  }
  function allowClose(){return !dirty||confirm('Bản sao có sửa đổi chưa lưu. Bỏ các thay đổi và rời xưởng mã?')}
  function guard(e){
    if(e.target!==$('close')&&e.target!==modal)return
    if(e.type==='click'&&e.target===modal){
      const b=modal.getBoundingClientRect()
      if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom)return
    }
    if(!allowClose()){e.preventDefault();e.stopImmediatePropagation()}
  }
  const unload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
  function dispose(){
    alive=false
    clearTimeout(timer);clearTimeout(deadline);analyzer?.terminate();runner.stop()
    modal.removeEventListener('cancel',guard,true)
    modal.removeEventListener('click',guard,true)
    window.removeEventListener('beforeunload',unload)
  }
  modal.addEventListener('click',guard,true)
  modal.addEventListener('cancel',guard,true)
  window.addEventListener('beforeunload',unload)
  editor.oninput=()=>{
    try{ws.change(path,editor.value)}catch(e){open(path);message(e.message);return}
    dirty=true;version++
    $('wbNums').textContent=numberLines(editor.value)
    refresh();cursor();analyze()
  }
  editor.onkeyup=editor.onclick=cursor
  editor.onscroll=()=>$('wbNums').scrollTop=editor.scrollTop
  editor.onkeydown=e=>{
    if(e.key==='Tab'&&!e.shiftKey){
      e.preventDefault()
      editor.setRangeText('  ',editor.selectionStart,editor.selectionEnd,'end')
      editor.oninput()
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('wbSave').click()}
  }
  $('wbPath').onchange=e=>open(e.target.value)
  $('wbRestore').onclick=()=>{
    if(!confirm('Bỏ sửa đổi của tệp này và mở lại nội dung gốc?'))return
    ws.revert(path);dirty=true;version++;open(path);analyze()
  }
  $('wbTarget').onchange=e=>{target=e.target.value;analyze()}
  $('wbGPIO').onclick=()=>panel(false)
  $('wbResult').onclick=()=>panel(true)
  $('wbRun').onclick=run
  $('wbStop').onclick=()=>{stop();message('Đã dừng mô phỏng.')}
  $('wbLocate').onclick=()=>open(errorLoc.path,errorLoc.line)
  $('wbBack').onclick=()=>{if(allowClose()){dispose();back()}}
  $('wbExport').onclick=()=>{
    try{download('PinLab-source.zip',ws.snapshot(),'application/zip');status('Đã xuất bản sao ZIP')}
    catch(e){message(e.message)}
  }
  $('wbSave').onclick=async()=>{
    const saving=version
    $('wbSave').disabled=true
    try{
      const file=ws.snapshot()
      const previous=await draft()
      if(!alive)return
      if(previous&&!confirm('Thay thế bản sao firmware đã lưu trên trình duyệt này?'))return
      if(!alive)return
      await draft('put',{file,name:name(item.path),target})
      if(!alive||version!==saving)return
      dirty=false;status('Đã lưu trên trình duyệt')
    }catch(e){if(alive)message('Không lưu được. Hãy tải ZIP. '+e.message)}
    finally{if(alive)$('wbSave').disabled=false}
  }
  for(const p of ws.paths.filter(p=>/\.(ino|cpp|hpp|h|ini)$/i.test(p)).slice(0,6))tabs.add(p)
  open(path);analyze()
  return {dispose}
}
