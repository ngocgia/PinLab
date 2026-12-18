import {icon} from '../icons.mjs'
import {boards,colors,label} from '../core/boards.mjs'
import {titleOf, hasSingleDisplay, addrHex, catalog,terminal} from '../core/catalog.mjs'
import {asLegacy,modulePins} from '../core/project.mjs'
import {defs,s3,c3,display,circuit} from '../diagram.mjs'
import {landscape, bitmap} from '../pattern.mjs'

const img=globalThis.document?bitmap(landscape()):''
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const text=(x,y,s,c='#d8e5f1',size=15)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${c}">${safe(s)}</text>`
const point=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="5" fill="${c}" stroke="#101722" stroke-width="2"/>`
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
const height=m=>Math.max(115,50+Object.values(m.pins).filter(v=>v!=='omit').length*21+(m.busId?42:0)+(catalog[m.type].requiresMiso?21:0))

export function layout(p){
  let y=25
  for(const m of p.modules){
    m.position={x:465,y}
    y+=height(m)+24
  }
}
// Map both board drawings to the actual header order. Power rails use the nearest displayed occurrence.
function padPosition(board,n,dy){
  const headers=boards[board].headers
  for(const col of [1,0]){
    const row=headers[col].indexOf(label(n)==='GND'?'GND':label(n)==='3V3'?'3V3':n)
    if(row<0)continue
    return board==='s3'?[col?221.5:53.5,dy+56+16.4*row,col]:[col?224:52,dy+125+30*row,col]
  }
}
function drawing(m,p){
  const def=catalog[m.type]
  if(def.emit){
    const y=height(m)/2-14
    return `<g transform="translate(220 ${y})">
      <rect width="72" height="58" rx="9" fill="#0b2e35" stroke="#397275"/>
      <g transform="translate(19 12)" color="#6ae4c4">${icon(def.icon||'chip',34)}</g></g>`
  }
  if(m.type==='dht22')return `<g transform="translate(218 44)">
    <rect width="66" height="63" fill="#cee4ed" rx="5" stroke="#89a9be" stroke-width="2"/>
    ${Array.from({length:6},(_,i)=>`<path d="M9 ${10+i*8}h48" stroke="#415971" stroke-width="4" stroke-dasharray="13 4"/>`).join('')}
    <circle cx="32" cy="56" r="3" fill="#829aa7"/></g>`
  if(m.type==='buzzer')return `<g transform="translate(250 74)">
    <rect x="-37" y="-32" width="74" height="63" rx="4" fill="#12624e" stroke="#349782"/>
    <circle r="28" fill="#14191f" stroke="#91abb7" stroke-width="2"/>
    <circle r="8" fill="#080b13" stroke="#414b58"/>
    <path d="M12 -13h8m-4 -4v8" stroke="#e1edf0" stroke-width="2"/></g>`
  if(m.type==='led') return `<g transform="translate(234 48)">
    <path d="M12 30v26m16-26v26" stroke="#b5bbc3" stroke-width="4"/>
    <path d="M3 34V17a17 17 0 0 1 34 0v17Z" fill="#ec4458" stroke="#ff8092" stroke-width="2"/>
    <rect y="32" width="40" height="6" rx="3" fill="#a3273b"/><ellipse cx="13" cy="12" rx="5" ry="8" fill="#ffb4b4"/>
    </g>`
  if(m.type==='button')return `<g transform="translate(225 47)">
    <rect width="60" height="55" rx="8" fill="url(#metal)"/>
    <circle cx="30" cy="27" r="21" fill="#161a21"/><circle cx="30" cy="25" r="17" fill="#46505d"/>
    </g>`
  return `<g transform="translate(202 ${height(m)/2+15}) scale(.35) translate(-589 -230)">${display(asLegacy(p,m),img)}</g>`
}
export function wiring(p,selected,issues,compact=false,bounds=null){
  if(hasSingleDisplay(p))return circuit(asLegacy(p),img,issues,compact)
  const board=p.board.id
  const h=bounds?.height??Math.max(487,...p.modules.map(m=>m.position.y+height(m)+30))
  const w=bounds?.width??Math.max(830,...p.modules.map(m=>m.position.x+350))
  const dy=(h-486)/2
  const wires=[],cards=[]
  for(const [i,m] of p.modules.entries()){
    const {x,y}=m.position,active=selected===m.id
    const pins=Object.entries(modulePins(p,m)).filter(([,v])=>v!=='omit')
    let rows=''
    for(const [j,[key,n]] of pins.entries()){
      const bad=issues.some(t=>t.level==='error'&&t.targets.some(z=>z.id===m.id&&z.key===key))
      const c=bad?'#ff6166':colors[key],mark=padPosition(board,n,dy)
      const v=y+53+j*21
      const attr=`class="line" data-id="${m.id}" data-line="${key}"`
      if(mark){
        const [sx,sy,right]=mark
        const turn=263+(i*35+j*14)%Math.max(20,x-292)
        const via=dy+10-(j%4)*5
        const d=right?`M${sx} ${sy} H${turn}`:`M${sx} ${sy} H${25-j*2} V${via} H${turn}`
        const path=`${d} V${v} H${x}`
        wires.push(`<g ${attr} role="button" tabindex="0" aria-label="${safe(titleOf(p,m))} · ${terminal(m,key)} · ${label(n)}">
          <path d="${path}" fill="none" stroke="transparent" stroke-width="12"/>
          <path d="${path}" fill="none" stroke="${c}" stroke-width="${active?3:2}" opacity="${active?1:.73}" ${bad?'stroke-dasharray="5 4"':''}/>
          ${point(sx,sy,c)}${point(x,v,c)}</g>`)
      }
      rows+=`<g ${attr}>${point(0,v-y,c)}${text(16,v-y+5,terminal(m,key),c)}${text(m.spec?105:82,v-y+5,label(n))}</g>`
    }
    const name=titleOf(p,m)
    const profile=catalog[m.type]
    if(profile.internal)rows=text(16,81,'Không cần GPIO','#a9bdd2',15)
    if(profile.requiresDriver&&profile.emit)rows+=text(190,height(m)-7,m.type==='ds1307'?'Qua chuyển mức':'Logic · VMOT rời','#ffbd70',12)
    const badge=profile.badge|| (m.params.address?addrHex(m.params.address):m.type==='st7789'?'SPI · M'+m.params.mode:m.busId?'I2C':'GPIO')
    cards.push(`<g class="unit" data-unit="${m.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${safe(name)}">
      <rect width="320" height="${height(m)}" rx="13" fill="#141d29" stroke="${active?'#52e3bd':'#3a495f'}" stroke-width="2"/>
      <path d="M1 36H319" stroke="#324051"/>${text(14,24,name.length>20?name.slice(0,19)+'…':name,'#fff',16)}${text(231,24,badge,'#74dbc6',14)}
      ${drawing(m,p)}${rows}</g>`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="group" aria-label="Sơ đồ nhiều module" font-family="Inter,Arial,sans-serif">
  ${defs}<g transform="translate(0 ${dy})">${board==='s3'?s3():c3()}${text(40,456,boards[board].name,'#ecf6ff',17)}</g>
  ${wires.join('')}${cards.join('')}</svg>`
}

export function bindCanvas({art,stage,read,select,commit,draw}){
  let drag
  stage.addEventListener('pointerdown',e=>{
    const card=e.target.closest('[data-unit]')
    if(!card||e.target.closest('.line'))return
    e.stopImmediatePropagation()
    const svg=art.firstElementChild
    const position=read().modules.find(m=>m.id===card.dataset.unit).position
    drag={id:card.dataset.unit,start:[e.clientX,e.clientY],position,scale:svg.getScreenCTM().a,
      p:structuredClone(read()),bounds:{width:svg.viewBox.baseVal.width,height:svg.viewBox.baseVal.height}}
    stage.setPointerCapture(e.pointerId)
  },true)
  stage.addEventListener('pointermove',e=>{
    if(!drag)return
    const {id,start,position,scale,p,bounds}=drag
    const [dx,dy]=[e.clientX-start[0],e.clientY-start[1]]
    if(!drag.moved&&Math.hypot(dx,dy)<4)return
    drag.moved=true
    const m=p.modules.find(m=>m.id===id)
    m.position={x:Math.round(clamp(position.x+dx/scale,315,Math.min(5000,bounds.width-320))),
      y:Math.round(clamp(position.y+dy/scale,0,Math.min(5000,bounds.height-height(m))))}
    draw(p,bounds)
  })
  stage.addEventListener('pointerup',()=>{
    if(!drag)return
    const {id,moved,p}=drag
    drag=null
    if(moved)commit(p,id)
    else select(id)
  })
  stage.addEventListener('lostpointercapture',()=>{if(drag){drag=null;draw()}})
  art.addEventListener('keydown',e=>{
    const unit=e.target.closest('[data-unit]')
    if(!unit)return
    const id=unit.dataset.unit
    if(e.key==='Enter'||e.key===' ')select(id)
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      const p=structuredClone(read()),{position}=p.modules.find(m=>m.id===id)
      position.x=clamp(position.x+({ArrowLeft:-10,ArrowRight:10}[e.key]||0),315,5000)
      position.y=clamp(position.y+({ArrowUp:-10,ArrowDown:10}[e.key]||0),0,5000)
      commit(p,id)
    }else return
    e.preventDefault()
    art.querySelector('[data-unit="'+id+'"]')?.focus()
  })
}
