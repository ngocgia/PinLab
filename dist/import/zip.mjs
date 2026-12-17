import {crc32} from '../core/archive.mjs'
import {limits,checkSize,sha256} from './session.mjs'

const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const fail=message=>{throw Error('ZIP · '+message)}
export function safePath(raw){
  const path=raw.normalize('NFC')
  if(!path||path.length>512||/[\\:\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(path)||
    path.split('/').some(part=>!part||part==='.'||part==='..'||/[ .]$/.test(part)))
    fail('Đường dẫn không hợp lệ hoặc vượt thư mục gốc.')
  return path
}

function directory(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
  let end=bytes.length-22
  for(;end>=Math.max(0,bytes.length-65557);end--)
    if(u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length)break
  if(end<Math.max(0,bytes.length-65557))fail('Thiếu bản ghi kết thúc.')
  const count=u16(end+10),start=u32(end+16)
  if(u32(end+4)||u16(end+8)!==count||start+u32(end+12)!==end)fail('Không hỗ trợ ZIP nhiều phần, ZIP64 hoặc mục lục lỗi.')
  if(!count||count>limits.files)fail('Chỉ nhận từ 1 đến 2.000 mục.')
  let p=start,total=0
  const seen=new Set(),entries=[],ranges=[]
  for(let i=0;i<count;i++){
    if(p+46>end||u32(p)!==0x02014b50||u16(p+34))fail('Mục lục hỏng.')
    const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),size=u32(p+24)
    const nameLength=u16(p+28),mode=u32(p+38)>>>28,local=u32(p+42)
    if(flags&~0x80e||![0,8].includes(method))fail('Chỉ hỗ trợ Store và Deflate, không hỗ trợ mã hóa.')
    if(![0,4,8].includes(mode))fail('Không nhận liên kết tượng trưng hay tệp đặc biệt.')
    if((total+=size)>limits.expanded)fail('Tổng giải nén vượt 100 MiB.')
    const name=bytes.subarray(p+46,p+46+nameLength)
    p+=46+nameLength+u16(p+30)+u16(p+32)
    if(p>end||name.length>2048)fail('Tên mục quá dài hoặc bị cắt.')
    let raw
    try{raw=decoder.decode(name)}catch{fail('Tên tệp phải là UTF-8.')}
    const folder=raw.endsWith('/'),path=safePath(folder?raw.slice(0,-1):raw)
    const key=path.toLowerCase()
    if(seen.has(key))fail('Trùng đường dẫn sau chuẩn hóa.')
    seen.add(key)
    if(local+30>start||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method||
      u16(local+26)!==nameLength||!name.every((b,j)=>bytes[local+30+j]===b))fail('Thông tin tệp không khớp mục lục.')
    if(!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==packed||u32(local+22)!==size))fail('Kích thước hoặc CRC không khớp.')
    const pos=local+30+nameLength+u16(local+28)
    if(pos+packed>start||(!method&&packed!==size))fail('Dữ liệu vượt phạm vi.')
    ranges.push([local,pos+packed])
    if(folder){
      if(size)fail('Thư mục chứa dữ liệu bất thường.')
    }else{
      if(/\.zip$/i.test(path))fail('Hãy tách ZIP lồng nhau rồi nhập từng gói.')
      entries.push({path,method,crc,size,pos,packed})
    }
  }
  if(p!==end||!entries.length)fail('Không có cây tệp hợp lệ.')
  ranges.sort((a,b)=>a[0]-b[0])
  if(ranges[0][0]||ranges.some(([a],i)=>i&&a<ranges[i-1][1]))fail('Vị trí các mục không hợp lệ hoặc chồng lấn.')
  return entries
}

async function inflate(data,size){
  const output=new Uint8Array(size)
  let n=0
  try{
    const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(n+value.length>size){
        await reader.cancel()
        fail('Dữ liệu thực vượt khai báo.')
      }
      output.set(value,n)
      n+=value.length
    }
  }catch(e){
    if(e.message.startsWith('ZIP'))throw e
    fail('Không giải nén được Deflate. Kiểm tra tệp hoặc thử trình duyệt mới.')
  }
  if(n!==size)fail('Độ dài thực không khớp.')
  return output
}

export async function readZip(bytes){
  checkSize('zip',bytes.length)
  const entries=directory(bytes)
  const first=entries[0].path.split('/')[0]+'/'
  // Ignore the generated repository wrapper in tree hashes, retain original paths.
  const prefix=entries.every(e=>e.path.startsWith(first))?first:''
  const files=new Map(),identity=[]
  for(const {path,pos,packed,method,size,crc} of entries){
    const raw=bytes.subarray(pos,pos+packed)
    const data=method?await inflate(raw,size):raw
    if(crc32(data)!==crc)fail('Sai CRC của '+path)
    if(data[0]===80&&data[1]===75&&data[2]===3&&data[3]===4)fail('Phát hiện ZIP lồng nhau.')
    files.set(path,data)
    identity.push([path.slice(prefix.length),await sha256(data)])
  }
  identity.sort(([a],[b])=>a<b?-1:a>b?1:0)
  const treeHash=await sha256(new TextEncoder().encode(JSON.stringify(identity)))
  return {files,treeHash,prefix}
}
