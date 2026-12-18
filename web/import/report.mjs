import {decision} from '../emulation/policy.mjs'
import {checkSize,sha256} from './session.mjs'
import {readZip,safePath} from './zip.mjs'
import {detect,readText} from './detect.mjs'
import {github} from './github.mjs'

export async function analyze(request,progress=()=>{},fetcher){
  const {kind,file,expected}=request
  let source={kind},name,data,tree
  if(kind==='github'){
    const result=await github(request,progress,fetcher)
    data=result.data
    Object.assign(source,result.source)
    name=source.repo+' · '+source.commit.slice(0,10)
  }else{
    if(!file||!file.name.toLowerCase().endsWith('.'+kind))throw Error('Hãy chọn tệp .'+kind+' tương ứng.')
    checkSize(kind,file.size)
    name=safePath(file.name)
    data=new Uint8Array(await file.arrayBuffer())
    checkSize(kind,data.length)
  }
  if(kind==='bin')tree={files:new Map([[name,data]])}
  else tree=await readZip(data)
  const {files,treeHash,prefix}=tree
  const detection=await detect(files,kind==='bin'?expected:'')
  const summary={source,name,size:data.length,sha:await sha256(data),treeHash,prefix,
    files:[...files].map(([path,b])=>({path,size:b.length})),...detection}
  return {summary,files,preview(path){
    const bytes=files.get(path)
    if(!bytes||/\.bin$/i.test(path))return null
    return readText(bytes)
  }}
}

export function report(summary,choiceIndex,envIndex,target){
  const choice=summary.choices[choiceIndex],env=choice?.envs?.[envIndex]
  const gate=choice?.type==='BIN'?decision(choice,target):null
  const warnings=[...summary.warnings,...(gate?.demo?[]:choice?.warnings||[])]
  if(!choice)warnings.push('Hãy chọn một thư mục hoặc ảnh để kiểm tra.')
  if(choice?.envs?.length&&!env)warnings.push('Hãy chọn môi trường PlatformIO.')
  const chip=env?.chip||choice?.chip
  if(chip&&target&&chip!==target)warnings.push('Sai đích · chip trong tệp khác chip đang đối chiếu. Hãy lấy đúng bản cho bo của bạn.')
  if(choice&&!chip)warnings.push('Chưa xác định chip từ dữ liệu đã đọc.')
  const selected=choice&&{...choice,envs:undefined,env}
  if(gate?.demo){
    selected.kind=gate.display?'ST7789 · SPI_MODE3 · 240 × 240':gate.probe?'Đo GPIO · SPI và I2C bằng phần mềm':'Chẩn đoán UART PinLab · RAM'
    selected.warnings=[]
  }
  return {
    virtualChip:gate&&!gate.reason?'verified':'unavailable',
    format:'pinlab-report/2',source:summary.source,name:summary.name,bytes:summary.size,
    sha256:summary.sha,treeHash:summary.treeHash,wrapper:summary.prefix,count:summary.files.length,
    selected,chip,target,warnings,
    blocked:{
      ...(gate?.reason?{'Chip ảo':gate.reason}:{}),
      'Biên dịch':'Chưa có môi trường build cách ly.',
      'Nạp USB':'Chưa hỗ trợ ghi lên bo thật.'
    }
  }
}
