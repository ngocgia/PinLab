import {limits,MiB} from './session.mjs'
import {readText,dirname} from './detect.mjs'
import {storedArchive} from '../core/archive.mjs'
import {safePath} from './zip.mjs'

const editable=/\.(?:ino|[ch]|cpp|hpp|cxx|cc|hh|inl|txt|md|json|ini|csv|cmake|cfg)$/i
const encoder=new TextEncoder()
export function workspace(entries){
  const original=new Map(entries),edits=new Map()
  const paths=[...original.keys()].sort()
  if(!paths.length||paths.length>limits.files)throw Error('Cây tệp trống hoặc vượt giới hạn.')
  let total=0
  for(const [path,data] of original){
    safePath(path)
    total+=data.length+76+2*encoder.encode(path).length
  }
  if(total+22>limits.zip)throw Error('Thư mục quá lớn để xuất ZIP bản sao. Hãy chọn gói nhỏ hơn 25 MiB sau giải nén.')
  function base(path){
    if(!editable.test(path)||!original.has(path))return null
    return readText(original.get(path))
  }
  function read(path){return edits.get(path)??base(path)}
  function change(path,text){
    const before=base(path)
    if(before===null)throw Error('Chỉ sửa tệp văn bản UTF-8 được hỗ trợ.')
    if(typeof text!=='string'||text.includes('\0')||encoder.encode(text).length>limits.text)throw Error('Tệp sửa vượt 2 MiB hoặc chứa byte 0.')
    if(text===before)edits.delete(path)
    else edits.set(path,text)
  }
  function snapshot(){
    const rows=paths.map(path=>[path,edits.has(path)?encoder.encode(edits.get(path)):original.get(path)])
    const blob=storedArchive(rows)
    if(blob.size>limits.zip)throw Error('ZIP bản sao vượt 25 MiB.')
    return blob
  }
  function sources(){
    let size=0
    const result=new Map()
    for(const path of paths){
      if(!/\.(?:ino|[ch]|cpp|hpp|cc|cxx|hh|inl|ini)$/i.test(path))continue
      const text=read(path)
      if(text===null)throw Error(path+' không phải mã nguồn UTF-8 hoặc quá lớn.')
      size+=text.length
      if(size>2*MiB||result.size>=300)throw Error('Phân tích giới hạn 300 tệp và 2 triệu ký tự. Vẫn có thể sửa và xuất bản sao.')
      result.set(path,text)
    }
    return result
  }
  return {paths,read,change,snapshot,sources,revert:path=>edits.delete(path),changed:path=>edits.has(path),get changes(){return edits.size}}
}

export function entrypoint(item,paths){
  if(item.type==='Arduino')return item.path
  if(item.type==='PlatformIO')return paths.find(p=>p===item.root+'src/main.cpp')||paths.find(p=>p.startsWith(item.root+'src/')&&/\.(cpp|ino)$/i.test(p))||item.path
  return paths.find(p=>p.startsWith(item.root+'main/')&&/\.(cpp|c)$/i.test(p))||item.path
}

// Keep every logical source line paired with its original path, even across includes.
export function collect(sources,item){
  const entry=entrypoint(item,[...sources.keys()])
  const folder=dirname(entry),lines=[],map=[],issues=[],visiting=new Set(),once=new Set()
  let total=0
  const issue=(message,path=entry,line=1)=>issues.push({message,path,line})
  function visit(path){
    if(once.has(path))return
    if(visiting.has(path)||visiting.size>24)throw Error('Vòng lặp hoặc quá nhiều lớp #include.')
    visiting.add(path)
    const parts=sources.get(path).replace(/\r\n?/g,'\n').split('\n')
    for(let i=0;i<parts.length;i++){
      const text=parts[i]
      total+=text.length+1
      if(total>170000||lines.length>20000)throw Error('Sketch sau khi đọc header vượt 170.000 ký tự hoặc 20.000 dòng.')
      if(/^\s*#\s*pragma\s+once\s*$/.test(text)){once.add(path);continue}
      const local=text.match(/^\s*#\s*include\s+"([^"]+)"/)?.[1]
      if(local){
        const target=[dirname(path)+local,item.root+'include/'+local].find(p=>sources.has(p))
        if(target){visit(target);continue}
      }
      map.push({path,line:i+1})
      lines.push(text)
    }
    visiting.delete(path)
  }
  if(!sources.has(entry))throw Error('Chưa tìm thấy chương trình chính.')
  if(!['Arduino','PlatformIO'].includes(item.type))issue('Dự án này chỉ hỗ trợ sửa và xem GPIO.')
  if(item.type==='PlatformIO'){
    const ini=sources.get(item.path)||''
    if(!item.env||item.env.framework!=='arduino'||!item.env.chip)issue('Cần môi trường Arduino có board được nhận diện.',item.path)
    if(/^\s*(?:extra_scripts|extra_configs|extends|src_dir|build_src_filter|build_unflags|platform_packages)\s*=/im.test(ini))issue('Dự án có cấu hình build nâng cao hoặc hook. Chỉ cho xem và chỉnh sửa.',item.path)
    const flags=ini.split(/\r?\n/).map(l=>l.split(';')[0].trim()).filter(Boolean)
    let reading=false
    for(const line of flags){
      if(/^\[|^[\w.]+\s*=/.test(line))reading=false
      if(/^build_flags\s*=/i.test(line))reading=true
      const value=line.replace(/^build_flags\s*=/i,'').trim()
      if(reading&&value&&value!=='-DBOARD_HAS_PSRAM'){
        issue('Chưa mô phỏng cờ build tùy chỉnh.',item.path)
        break
      }
    }
  }
  visit(entry)
  for(const path of sources.keys()){
    if(path===entry||!path.startsWith(folder))continue
    if(path.endsWith('.ino')&&dirname(path)===folder&&item.type==='Arduino')visit(path)
    else if(/\.(?:cpp|cc|cxx|ino|c)$/i.test(path))issue('Chưa liên kết nhiều đơn vị biên dịch. Vẫn có thể sửa và xuất ZIP.',path)
  }
  return {entry,lines,map,issues}
}
