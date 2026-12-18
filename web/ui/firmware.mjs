import {boards,label} from '../core/boards.mjs'
import {catalog,titleOf,terminal} from '../core/catalog.mjs'
import {modulePins} from '../core/project.mjs'
import {icon} from '../icons.mjs'
import {esc,glyph} from './common.mjs'

// Render the checked wiring separately from user edits. No worker or virtual state is created here.
export function firmwareSummary(p){
  const cards=p.modules.map(m=>{
    const def=catalog[m.type]
    const wires=Object.entries(modulePins(p,m)).filter(([,v])=>v!=='omit')
      .map(([k,v])=>`<span>${terminal(m,k)} <b>${esc(label(v))}</b></span>`).join('')
    return `<section class="hardwareCard"><h3>${icon(glyph(m.type),20)}${esc(titleOf(p,m))}</h3>
      <div class="wireTags">${wires||'<span>Tích hợp trên bo</span>'}</div>
      <p>${esc(def.note)}</p></section>`
  }).join('')
  return `<aside class="panel hardwareSummary">
    <div class="resultTitle"><h2>${icon('connector')}Sơ đồ đã cấu hình</h2></div>
    <div class="hardwareBody"><strong>${boards[p.board.id].name}</strong>
    <p>Chưa mô phỏng ${p.modules.filter(m=>!catalog[m.type].simulation).map(m=>esc(titleOf(p,m))).join(', ')}. Dùng Arduino IDE hoặc mở thư mục PlatformIO trong gói ZIP để biên dịch.</p>
    <p>Thông tin bên dưới theo sơ đồ. Khi sửa mã, hãy kiểm tra lại các GPIO và thư viện đã đổi.</p>
    ${cards}</div></aside>`
}
