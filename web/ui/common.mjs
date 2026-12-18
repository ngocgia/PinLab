import {extensions} from '../modules/index.mjs'
import {icon} from '../icons.mjs'
export const $=id=>globalThis.document?.getElementById(id)
export const all=q=>[...document.querySelectorAll(q)]
export const modal=$('modal'),content=$('content')
export const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const opt=(v,t,selected)=>'<option value="'+esc(v)+'"'+(selected===v?' selected':'')+'>'+esc(t)+'</option>'
let timer
export function notify(message){
  clearTimeout(timer)
  $('toast').textContent=message;$('toast').hidden=false
  timer=setTimeout(()=>$('toast').hidden=true,3600)
}
export function popup(title,name,html,css=''){
  modal.className=css
  $('dialogTitle').innerHTML=icon(name)+esc(title)
  content.innerHTML=html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
if(modal)$('close').onclick=()=>modal.close()
if(modal)modal.onclick=e=>{
  const r=modal.getBoundingClientRect()
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
}
export function download(name,file,type='text/plain;charset=utf-8'){
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(new Blob([file],{type}))
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
export const glyph = type=>type.startsWith('user')?'chip':extensions[type]?.icon||({dht22:'thermometer',buzzer:'speaker',led:'led',button:'button','i2c-scan':'connector'})[type]||'display'
export function confirmChange(title,html,action,label='Áp dụng'){
  popup(title,'info',html+'<div class="buttons"><button id="cancel">Hủy</button><button id="apply" class="primary">'+esc(label)+'</button></div>')
  $('cancel').onclick=()=>modal.close()
  $('apply').onclick=()=>{modal.close();action()}
}
