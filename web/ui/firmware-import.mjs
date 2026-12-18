import {displayFile} from '../emulation/display-samples.mjs'
import {workbench} from './workbench.mjs'
import {draft} from '../import/saved.mjs'
import {diagnostic} from '../emulation/samples.mjs'
import {chipPanel} from './chip.mjs'
import {storedArchive} from '../core/archive.mjs'
import {$,popup,modal,content,esc,opt,download} from './common.mjs'
import {icon} from '../icons.mjs'
import {archive} from '../core/archive.mjs'
import {preset,sketch,ini} from '../model.mjs'
import {importSession,checkSize} from '../import/session.mjs'
import {report} from '../import/report.mjs'

const sizes=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB'
const targets=[['','Chưa chọn'],['s3','ESP32-S3'],['c3','ESP32-C3']]
const select=(id,label,items,value)=>`<label>${label}<span class="select"><select id="${id}">${items.map(([k,t])=>opt(k,t,value)).join('')}</select></span></label>`
const line=(k,v)=>v===undefined||v===''?'':`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`
const sources=[['bin','chip','BIN'],['github','branch','GitHub'],['zip','folder','ZIP']]
const sourcePage=kind=>`<div class="fwTabs" role="group" aria-label="Nguồn firmware">
  ${sources.map(([k,i,t])=>`<button data-kind="${k}" aria-pressed="${k===kind}">${icon(i,20)}${t}</button>`).join('')}
</div>
<form id="fwForm">
${kind==='github'?`
  <label>Kho GitHub công khai<input type="url" id="fwURL" placeholder="https://github.com/owner/repo" autocomplete="off" required></label>
  <label>Nhánh, tag hoặc SHA (tùy chọn)<input id="fwRef" placeholder="Mặc định của kho" autocomplete="off"></label>
  <p>Khi bạn chọn phân tích, PinLab lấy ZIP từ GitHub. Nếu cần, ứng dụng sẽ đọc từng tệp với kho nhỏ. Không nhập token hoặc thông tin riêng tư.</p>
`:`
  <input id="fwFile" type="file" accept=".${kind}" hidden>
  <button id="fwDrop" type="button">${icon('upload',28)}<strong id="fwFilename">Chọn hoặc thả tệp .${kind}</strong>
  <span id="fwLimit">${kind==='bin'?'Ảnh firmware ESP32 · Tối đa 32 MiB':'Arduino, PlatformIO, ESP-IDF hoặc bộ ảnh flash · Tối đa 25 MiB'}</span></button>
  ${kind==='bin'?`<label>SHA-256 từ tác giả (tùy chọn)<input id="fwHash" pattern="[A-Fa-f0-9]{64}" title="64 ký tự hệ 16" placeholder="Dán mã băm để đối chiếu" autocomplete="off"></label>`:'<p>Giới hạn sau giải nén là 100 MiB và 2.000 mục. Mỗi tệp văn bản xem được tối đa 2 MiB.</p>'}
`}
<div id="fwError" role="alert" hidden></div>
<div id="fwProgress" role="status" hidden></div>
<div class="fwActions"><button id="fwDemo" class="subtle" type="button">${icon('layers')}Thử ZIP mẫu</button>
<button id="fwCancel" type="button">Hủy</button><button class="primary" id="fwAnalyze" ${kind==='github'?'':'disabled'}>Phân tích</button></div>
</form>
<div class="fwSamples">
  <button id="fwCodeDemo">${icon('code')}Sửa mã ST7789</button>
  <button id="fwC3">${icon('chip')}Thử BIN C3</button>
  <button id="fwS3">${icon('chip')}Thử BIN S3</button>
</div>
<div class="fwSamples fwProbes">
  <b>ST7789 · 240 × 240</b>
  <button id="fwTftC3">Vẽ bằng C3</button>
  <button id="fwTftS3">Vẽ bằng S3</button>
</div>
<div class="fwSamples fwProbes">
  <b>Đo GPIO · SPI · I2C</b>
  <button id="fwProbeC3">Đo trên C3</button>
  <button id="fwProbeS3">Đo trên S3</button>
</div>
<div id="fwResume" class="fwTop" hidden><button id="fwReopen">Mở bản sao đã lưu</button><button class="subtle" id="fwForget">Xóa bản sao</button></div>
<div class="fwHint">${icon('lock')}<span>Tệp trên máy được đọc tại chỗ. Bạn có thể sửa trên bản sao. Mạch hiện tại và tệp gốc vẫn được giữ nguyên.</span></div>`

// A dialog's close event may arrive after the next route has reopened it.
const sessions=new WeakMap()
export function manageFirmwareDialog(dialog,exit){
  sessions.get(dialog)?.()
  function dispose(){
    dialog.removeEventListener('close',closed)
    sessions.delete(dialog)
    exit()
  }
  function closed(){
    if(!dialog.open||!dialog.classList.contains('firmwareModal'))dispose()
  }
  sessions.set(dialog,dispose)
  dialog.addEventListener('close',closed)
}

export function openFirmware(create,demo){
  let bench,chip,auto=false,chosenTarget
  function sourceDemo(){
    const p=preset($('board').value),source=sketch(p)
    const constants=source.match(/^constexpr .*$/gm).join('\n')
    const ino='#include "pins.h"\n'+source.replace(/^constexpr .*\n/gm,'')
    const zip=storedArchive([['PinLab/PinLab.ino',ino],['PinLab/pins.h','#pragma once\n'+constants+'\n']])
    auto=true
    launch({kind:'zip',file:new File([zip],'PinLab-ST7789.zip')})
  }
  function binDemo(id,kind='uart'){
    chosenTarget=id
    launch({kind:'bin',file:kind==='tft'?displayFile(id):diagnostic(id,kind==='scope')})
  }
  function extracted(entries){
    if(chip)return chip.load(entries)
    if(bench)return
    try{
      bench=workbench({entries,item:view.selected,target,create,back:()=>{bench=null;renderReport()}})
    }catch(e){$('fwProblem').textContent=e.message}
  }
  let sourceKind='bin',pinned,summary,choice,environment,target,view,selectedFile
  const session=importSession(event=>{
    if(!modal.open||!modal.classList.contains('firmwareModal'))return
    if(event.type==='entries'&&event.index===choice)extracted(event.entries)
    if(event.type==='limit'&&$('fwProblem'))$('fwProblem').textContent=event.message
    if(event.type==='error'){
      if($('fwForm'))fail(event.message)
      else if($('fwProblem'))$('fwProblem').textContent=event.message
    }
    if(event.type==='commit'){
      pinned=event.source
      $('fwProgress').textContent=pinned.count?'Đang kiểm tra cây tệp · '+pinned.loaded+'/'+pinned.count+' · '+pinned.commit.slice(0,10):'Đang tải ZIP tại '+pinned.commit
    }
    if(event.type==='ready'){
      summary=event.summary
      choice=summary.choices.length===1?0:-1
      target=chosenTarget||$('board').value
      chooseEnv()
      renderReport()
      if(auto&&choice>=0){auto=false;session.extract(choice)}
    }
    if(event.type==='text'&&selectedFile===event.path&&$('fwCode')){
      $('fwCode').textContent=event.text??'Tệp nhị phân, vượt 2 MiB hoặc không phải văn bản UTF-8.'
    }
  })
  function clear(){
    bench?.dispose();chip?.stop();bench=chip=null;auto=false;chosenTarget=null
    session.cancel()
    pinned=summary=view=selectedFile=null
  }
  function exit(){
    clear()
    if(modal.classList.contains('firmwareModal'))content.replaceChildren()
  }
  function busy(active){
    for(const b of content.querySelectorAll('.fwSamples button,#fwResume button'))b.disabled=active
    $('fwAnalyze').disabled=active||sourceKind!=='github'&&!selectedFile
    $('fwProgress').hidden=!active
    for(const input of $('fwForm').querySelectorAll('input,#fwDrop,#fwDemo'))input.disabled=active
  }
  function fail(message){
    busy(false)
    const node=$('fwError')
    node.hidden=false
    node.textContent=message
    if(pinned){
      const a=document.createElement('a')
      a.href=pinned.link
      a.target='_blank'
      a.rel='noopener noreferrer'
      a.textContent='Tải ZIP · '+pinned.commit
      node.append(document.createElement('br'),a)
    }
  }
  function launch(request){
    pinned=null
    $('fwError').hidden=true
    $('fwProgress').textContent='Đang kiểm tra dữ liệu…'
    busy(true)
    try{session.start(request)}catch{fail('Trình duyệt chưa thể mở Worker. Hãy thử tải lại trang.')}
  }
  function page(kind){
    clear()
    sourceKind=kind
    popup('Nhập firmware','upload',sourcePage(kind),'firmwareModal')
    content.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>page(b.dataset.kind))
    $('fwC3').onclick=()=>binDemo('c3')
    $('fwS3').onclick=()=>binDemo('s3')
    $('fwProbeC3').onclick=()=>binDemo('c3','scope')
    $('fwProbeS3').onclick=()=>binDemo('s3','scope')
    $('fwTftC3').onclick=()=>binDemo('c3','tft')
    $('fwTftS3').onclick=()=>binDemo('s3','tft')
    $('fwCodeDemo').onclick=sourceDemo
    const resume=$('fwResume')
    draft().then(saved=>{
      if(!saved||!resume.isConnected)return
      resume.hidden=false
      $('fwReopen').textContent='Mở bản sao · '+saved.name
      $('fwReopen').onclick=()=>{
        chosenTarget=saved.target
        launch({kind:'zip',file:new File([saved.file],'PinLab-source.zip')})
      }
      $('fwForget').onclick=async()=>{
        if(!confirm('Xóa bản sao firmware trên trình duyệt này?'))return
        try{await draft('clear');resume.hidden=true}catch{fail('Không xóa được bản sao.')}
      }
    }).catch(()=>{})
    $('fwCancel').onclick=()=>{clear();modal.close()}
    $('fwDemo').onclick=()=>{
      const p=preset()
      const file=new File([archive(sketch(p),ini(p))],'PinLab-ST7789.zip')
      launch({kind:'zip',file})
    }
    if(kind!=='github'){
      const input=$('fwFile'),drop=$('fwDrop')
      function choose(files){
        selectedFile=null
        $('fwError').hidden=true
        $('fwFilename').textContent='Chọn hoặc thả tệp .'+kind
        try{
          if(files.length!==1||!files[0].name.toLowerCase().endsWith('.'+kind))throw Error('Hãy chọn một tệp .'+kind+'.')
          checkSize(kind,files[0].size)
          selectedFile=files[0]
          $('fwFilename').textContent=selectedFile.name+' · '+sizes(selectedFile.size)
          busy(false)
        }catch(e){fail(e.message)}
      }
      input.onchange=()=>choose(input.files)
      drop.onclick=()=>input.click()
      drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
      drop.ondragleave=()=>drop.classList.remove('over')
      drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(!drop.disabled)choose(e.dataTransfer.files)}
    }
    $('fwForm').onsubmit=e=>{
      e.preventDefault()
      if(!$('fwAnalyze').disabled)launch(kind==='github'?{kind,url:$('fwURL').value,ref:$('fwRef').value}:{kind,file:selectedFile,expected:$('fwHash')?.value})
    }
  }
  function chooseEnv(){
    environment=summary.choices[choice]?.envs?.length===1?0:-1
  }
  function renderReport(){
    chip?.stop();chip=null
    view=report(summary,choice,environment,target)
    const item=view.selected,env=item?.env,envs=summary.choices[choice]?.envs
    const {source}=summary
    const multi=summary.choices.length>1
    const chipLabel=targets.find(([k])=>k===view.chip)?.[1]||'Chưa rõ'
    const entries=summary.files.filter(f=>!item||f.path.startsWith(item.root))
    selectedFile=item?.path??entries[0].path
    popup('Báo cáo firmware','chip',`
      <div class="fwTop"><div>${icon('folder',23)}<strong>${esc(summary.name)}</strong></div>
      <span>${sizes(summary.size)} · ${view.count} tệp</span></div>
      <div class="fwPick">
      ${multi?select('fwChoice','Thư mục hoặc ảnh',[[-1,'Chọn một cấu hình'],...summary.choices.map((c,i)=>[i,c.type+' · '+c.path])],choice):''}
      ${envs?.length?select('fwEnv','Môi trường',[[-1,'Chọn môi trường'],...envs.map((e,i)=>[i,e.name])],environment):''}
      ${select('fwTarget','Chip đối chiếu',targets,target)}
      </div>
      <div id="fwProblem" role="alert"></div>
      ${item?.type==='BIN'?'<div id="fwChip"></div>':item&&!item.regions?`<div class="fwTop fwEditCall"><span>Giữ nguyên tệp gốc</span><button id="fwEdit" class="primary" ${item.envs?.length&&!env?'disabled':''}>${icon('code')}Sửa bản sao</button></div>`:''}
      <dl class="fwFacts">
      ${line('Phân loại',item?.kind||item?.type||'Chờ chọn cấu hình')}
      ${line('Chip trong tệp',chipLabel)}
      ${line('Căn cứ',env?item.path+' · [env:'+env.name+']':item?.evidence)}
      ${line('Board khai báo',env?.board)}${line('Framework',env?.framework)}
      ${line('Ứng dụng',item?.appName)}${line('Phiên bản',item?.version)}
      ${line('SHA-256 đối chiếu',item?.comparison)}${line('Số đoạn',item?.segments)}${line('Toàn vẹn',item?.checksum)}${line('Bố cục',item?.layout)}
      ${line('Commit',source.commit)}
      </dl>
      ${view.warnings.length?`<div class="fwIssues"><strong>${icon('warn')}Cần kiểm tra</strong><ul>${view.warnings.map(m=>'<li>'+esc(m)+'</li>').join('')}</ul></div>`:''}
      ${item?.regions?.length?`<details open><summary>Vùng flash theo khai báo</summary><dl class="fwFacts">${item.regions.map(r=>line('0x'+r.offset.toString(16),r.path+' · '+sizes(r.size)+' · '+r.role)).join('')}</dl></details>`:''}
      <details><summary>Nguồn và mã SHA-256</summary><dl class="fwFacts">
      ${line('Nguồn',source.repo||'Tệp cục bộ')}${line('Ref',source.ref)}${line(source.transport==='tree'?'ZIP tạo tại máy':'SHA-256',summary.sha)}${line('Cây tệp',view.treeHash)}
      ${summary.treeHash?line('Ảnh đã chọn',item?.sha):''}
      </dl><p>Mã băm giúp đối chiếu nội dung. Hãy kiểm tra với giá trị từ nguồn đáng tin cậy.</p></details>
      ${view.virtualChip==='verified'?'':source.kind==='bin'?'<p>Chỉ thử ảnh gộp tin cậy trên <a href="https://espressif.github.io/esp-emulator/" target="_blank" rel="noopener noreferrer">ESP-EMU của Espressif</a>. Bạn tự chọn tệp tại đó.</p>':`
      <details id="fwBrowse"><summary>Xem tệp · ${entries.length} mục</summary>
      ${select('fwPath','Đường dẫn',entries.map(f=>[f.path,f.path+' · '+sizes(f.size)]),selectedFile)}
      <pre id="fwCode" tabindex="0"></pre></details>`}
      <details><summary>${icon('lock',16)} Giới hạn của phiên nhập</summary>
      <dl class="fwFacts">${Object.entries(view.blocked).map(([k,v])=>line(k,v)).join('')}</dl></details>
      <div class="fwActions"><button id="fwAgain">Nhập khác</button>
      <button id="fwSave">${icon('download')}Tải báo cáo</button><button class="primary" id="fwClose">Hoàn tất</button></div>`,'firmwareModal')
    if($('fwChip'))chip=chipPanel(item,target,()=>session.extract(choice))
    if($('fwEdit'))$('fwEdit').onclick=()=>session.extract(choice)
    if(multi)$('fwChoice').onchange=e=>{choice=Number(e.target.value);chooseEnv();renderReport();$('fwChoice').focus()}
    if($('fwEnv'))$('fwEnv').onchange=e=>{environment=Number(e.target.value);renderReport();$('fwEnv').focus()}
    $('fwTarget').onchange=e=>{target=e.target.value;renderReport();$('fwTarget').focus()}
    if($('fwBrowse')){
      const preview=()=>{
        selectedFile=$('fwPath').value
        $('fwCode').textContent='Đang đọc…'
        session.preview(selectedFile)
      }
      $('fwPath').onchange=preview
      $('fwBrowse').ontoggle=e=>{if(e.target.open)preview()}
    }
    $('fwAgain').onclick=()=>page(source.kind)
    $('fwSave').onclick=()=>download('PinLab-'+summary.sha.slice(0,12)+'.json',JSON.stringify(view,null,2),'application/json')
    $('fwClose').onclick=()=>modal.close()
    ;($('fwChoice')||$('fwEnv')||$('fwTarget')).focus()
  }
  manageFirmwareDialog(modal,exit)
  page('bin')
  if(['scope-c3','scope-s3','tft-c3','tft-s3'].includes(demo))binDemo(demo.slice(-2),demo.split('-')[0])
  if(demo==='code')sourceDemo()
  if(['s3','c3'].includes(demo))binDemo(demo)
}
