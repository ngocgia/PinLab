import {checkSize,sha256} from './session.mjs'

const chips={5:'c3',9:'s3'}
const hex=v=>'0x'+v.toString(16)
const viewOf=b=>new DataView(b.buffer,b.byteOffset,b.byteLength)
const need=(ok,reason)=>{if(!ok)throw Error(reason)}

// Espressif firmware image format: extended header, segments, XOR, optional digest.
// Verifies integrity only. A digest embedded in an image is not a signature.
async function image(bytes){
  const view=viewOf(bytes),u32=i=>view.getUint32(i,true)
  need(bytes.length>=24,'Header ESP bị cắt.')
  need(bytes[0]===0xe9,'Không thấy header ảnh ESP ở đầu tệp.')
  const segments=bytes[1],chipId=view.getUint16(12,true)
  need(segments>0&&segments<=16&&bytes[23]<=1,'Số đoạn hoặc cờ SHA-256 không hợp lệ.')
  let cursor=24,xor=0xef
  for(let i=0;i<segments;i++){
    need(cursor+8<=bytes.length,'Thiếu header đoạn dữ liệu.')
    const size=u32(cursor+4)
    cursor+=8
    need(size%4===0&&cursor+size<=bytes.length,'Kích thước đoạn sai hoặc ảnh bị cắt.')
    for(const end=cursor+size;cursor<end;cursor++)xor^=bytes[cursor]
  }
  const checksum=cursor+(15-cursor%16),end=checksum+1+32*bytes[23]
  need(end<=bytes.length,'Thiếu checksum hoặc SHA-256 cuối ảnh.')
  need(bytes[checksum]===xor,'Checksum XOR sai.')
  if(bytes[23]){
    const actual=await sha256(bytes.subarray(0,checksum+1))
    need(actual===Array.from(bytes.subarray(checksum+1,end),b=>b.toString(16).padStart(2,'0')).join(''),'SHA-256 cuối ảnh sai.')
  }
  const app=u32(28)>=256&&u32(32)===0xabcd5432
  const info={chipId,chip:chips[chipId],segments,end,app,checksum:'XOR đạt'+(bytes[23]?' · SHA-256 nội bộ đạt':'')}
  if(app){
    const field=at=>new TextDecoder().decode(bytes.subarray(at,at+32)).split('\0')[0].replace(/[\x00-\x1f]/g,'')
    info.appName=field(80)
    info.version=field(48)
  }
  return info
}

// Read declared offsets only. An embedded table is a candidate until the base
// address, selected boot slot and required data are confirmed by a build.
export function partitionRows(bytes){
  const rows=[],view=viewOf(bytes)
  for(let i=0;i+32<=Math.min(bytes.length,4096);i+=32){
    const magic=view.getUint16(i,true)
    if(magic===0xebeb||magic===0xffff)break
    if(magic!==0x50aa)return []
    const offset=view.getUint32(i+4,true),size=view.getUint32(i+8,true)
    if(!size||offset%4096||offset+size>0x100000000||rows.some(r=>r.offset<offset+size&&offset<r.offset+r.size))return []
    rows.push({type:bytes[i+2],subtype:bytes[i+3],offset,size})
  }
  return rows
}
async function merged(bytes,info){
  if(info.app)return null
  for(let at=Math.ceil(info.end/4096)*4096;at+32<bytes.length;at+=4096){
    if(bytes[at]!==0xaa||bytes[at+1]!==0x50)continue
    const rows=partitionRows(bytes.subarray(at,at+4096))
    const apps=rows.filter(r=>r.type===0)
    if(!apps.length)continue
    for(const {offset,size} of apps){
      if(offset<at+4096||bytes[offset]!==0xe9)continue
      const part=await image(bytes.subarray(offset,offset+size))
      need(part.chipId===info.chipId,'Ảnh đầu và phân vùng ứng dụng khác chip.')
      if(part.app)return {tableAt:at,appAt:offset,appName:part.appName,version:part.version,partitions:rows.length}
    }
    throw Error('Có dấu hiệu bảng phân vùng nhưng thiếu app hợp lệ ở vị trí khai báo nếu ảnh bắt đầu tại 0.')
  }
  return null
}

export async function inspectImage(bytes,expected=''){
  checkSize('bin',bytes.length)
  const sha=await sha256(bytes),warnings=[]
  const comparison=expected?(expected.toLowerCase()===sha?'Khớp mã đã nhập':'Không khớp mã đã nhập'):undefined
  const result={sha,comparison,size:bytes.length,warnings,kind:'Chưa nhận dạng',integrity:false}
  if(expected&&expected.toLowerCase()!==sha)warnings.push('SHA-256 không khớp giá trị đối chiếu. Dừng sử dụng tệp này.')
  if(bytes[0]===0xaa&&bytes[1]===0x50){
    const rows=partitionRows(bytes)
    if(rows.length)return {...result,kind:'Bảng phân vùng',partitions:rows.length,evidence:'Các mục 0x50AA',warnings:[...warnings,'Cần bootloader, app và manifest cùng bản dựng.']}
  }
  try{
    const info=await image(bytes)
    Object.assign(result,info,{evidence:'Header ESP · chip ID '+info.chipId+' tại byte 12–13'})
    if(!info.chip)warnings.push('Chip ID nằm ngoài phạm vi C3 và S3.')
    const bundle=await merged(bytes,info)
    if(bundle){
      Object.assign(result,bundle,{kind:'Có dấu hiệu ảnh gộp',layout:`Bảng tại byte ${hex(bundle.tableAt)} · app tại byte ${hex(bundle.appAt)} nếu gốc là 0`})
      warnings.push('Cần xác nhận địa chỉ gốc, bootloader, phân vùng khởi động và dữ liệu bắt buộc với tác giả.')
    }else if(info.app){
      result.kind='Ảnh ứng dụng ESP-IDF'
      warnings.push('Thiếu bằng chứng về bootloader, bảng phân vùng và bố cục flash. Hãy lấy ảnh gộp hoặc bộ tệp cùng bản dựng.')
    }else{
      result.kind='Ảnh ESP · chưa rõ vai trò'
      warnings.push('Cần manifest để xác định vai trò ảnh, bootloader, bảng phân vùng và app.')
    }
    result.integrity=!!info.chip&&(!expected||expected.toLowerCase()===sha)
  }catch(e){
    warnings.push(e.message+' Cần bản rõ, đầy đủ và đúng chip từ tác giả.')
  }
  return result
}
