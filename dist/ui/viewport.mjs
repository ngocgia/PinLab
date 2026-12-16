import {$,all,modal} from './common.mjs'
import {icon} from '../icons.mjs'
export function viewport(clear){
const stage=$('stage'),art=$('artboard')
let scale=100,dx=0,dy=0,pan=null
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
    else clear()
  }
})
stage.onpointerdown=e=>{
  if(scale<=100||e.target.closest('button'))return
  pan=[e.clientX-dx,e.clientY-dy];stage.setPointerCapture(e.pointerId);stage.classList.add('dragging')
}
stage.onpointermove=e=>{if(pan){dx=e.clientX-pan[0];dy=e.clientY-pan[1];position()}}
stage.onlostpointercapture=()=>{pan=null;stage.classList.remove('dragging')}
  return ()=>{zoom(100);setView('diagram')}
}
