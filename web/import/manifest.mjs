import {safePath} from './zip.mjs'
import {inspectImage,partitionRows} from './image.mjs'
import {sha256,limits} from './session.mjs'

function parse(path,bytes){
  if(bytes.length>256*1024)throw Error('Manifest quá 256 KiB.')
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
  if(path.endsWith('.json')){
    let json
    try{json=JSON.parse(text)}catch{throw Error('JSON không hợp lệ.')}
    if(!json?.flash_files||typeof json.flash_files!=='object'||Array.isArray(json.flash_files))
      throw Error('Thiếu flash_files trong flasher_args.json.')
    return {pairs:Object.entries(json.flash_files),target:json.extra_esptool_args?.chip,declared:json}
  }
  const pairs=[]
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim()
    if(!line||line.startsWith('#')||line.startsWith('--'))continue
    const pair=line.match(/^(0x[\da-f]+|\d+)\s+(\S+)$/i)
    if(!pair)throw Error('Chỉ đọc mỗi dòng gồm địa chỉ và đường dẫn của flash_args.')
    pairs.push(pair.slice(1))
  }
  return {pairs}
}

export async function inspectManifest(path,files){
  const result={kind:'Bộ ảnh rời',warnings:[],regions:[],evidence:path,valid:false}
  const {warnings,regions}=result
  try{
    const {pairs,target,declared}=parse(path,files.get(path))
    if(!pairs.length||pairs.length>128)throw Error('Cần từ 1 đến 128 vùng flash.')
    const chips=new Set(),root=path.slice(0,path.lastIndexOf('/')+1)
    let partitions=[],total=0
    for(const [addr,file] of pairs){
      if(!/^(0x[\da-f]+|\d+)$/i.test(addr)||typeof file!=='string')throw Error('Địa chỉ hoặc tên tệp không hợp lệ.')
      const name=root+safePath(file.replace(/^\.\//,'')),bytes=files.get(name),offset=Number(addr)
      if(!Number.isSafeInteger(offset)||offset>=limits.bin)throw Error('Địa chỉ vượt ngân sách 32 MiB.')
      if(!bytes?.length){warnings.push('Thiếu tệp hoặc tệp trống · '+name);continue}
      const end=offset+bytes.length
      if(end>limits.bin||(total+=bytes.length)>limits.bin)throw Error('Phạm vi vượt ngân sách 32 MiB.')
      if(regions.some(r=>offset<r.end&&r.offset<end))warnings.push('Vùng chồng lấn · '+name)
      const region={path:name,offset,end,size:bytes.length,sha:await sha256(bytes),role:'Dữ liệu chưa rõ'}
      regions.push(region)
      for(const role of ['bootloader','app','partition-table']){
        const entry=declared?.[role]
        if(entry?.file!==file)continue
        if(entry.offset!==undefined&&Number(entry.offset)!==offset)warnings.push('Địa chỉ không khớp manifest · '+name)
        if(entry.sha256!==undefined&&String(entry.sha256).toLowerCase()!==region.sha)warnings.push('SHA-256 không khớp manifest · '+name)
        if(entry.encrypted===true||entry.encrypted==='true')warnings.push('Vùng khai báo mã hóa · '+name)
      }
      if(bytes[0]===0xe9){
        const info=await inspectImage(bytes)
        if(!info.integrity||!info.chip)warnings.push('Ảnh ESP lỗi hoặc ngoài phạm vi · '+name)
        else{
          chips.add(info.chip)
          region.chip=info.chip
          region.role=info.app?'Ứng dụng':declared?.bootloader?.file===file?'Bootloader theo manifest':'Ảnh ESP'
        }
      }else if(bytes[0]===0xaa&&bytes[1]===0x50){
        const rows=partitionRows(bytes)
        if(!rows.length||partitions.length)warnings.push('Bảng phân vùng lỗi hoặc có nhiều bảng.')
        else {partitions=rows;region.role='Bảng phân vùng'}
      }
    }
    regions.sort((a,b)=>a.offset-b.offset)
    if(chips.size===1)result.chip=[...chips][0]
    if(chips.size>1||target&&result.chip&&target!=='esp32'+result.chip)warnings.push('Các ảnh hoặc manifest khai báo khác chip.')
    if(!partitions.length)warnings.push('Thiếu bảng phân vùng hợp lệ.')
    for(const role of ['bootloader','app','partition-table']){
      const entry=declared?.[role]
      if(entry?.file&&!pairs.some(([,file])=>file===entry.file))warnings.push('Thiếu vùng khai báo trong flash_files · '+role)
    }
    if(!regions.some(r=>r.role==='Bootloader theo manifest'))warnings.push('Chưa xác định bootloader từ manifest.')
    const apps=regions.filter(r=>r.role==='Ứng dụng')
    if(!apps.length)warnings.push('Thiếu ảnh ứng dụng có mô tả ESP-IDF.')
    for(const app of apps){
      if(!partitions.some(p=>p.type===0&&p.offset===app.offset&&app.size<=p.size))warnings.push('Ứng dụng không khớp phân vùng · '+app.path)
    }
    warnings.push('Cần đối chiếu phân vùng khởi động, dữ liệu bắt buộc và nguồn gốc cùng lần build. Chưa ghép ảnh.')
  }catch(e){warnings.push(e.message)}
  return result
}
