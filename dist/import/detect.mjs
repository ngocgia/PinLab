import {limits} from './session.mjs'
import {inspectImage} from './image.mjs'
import {inspectManifest} from './manifest.mjs'

const decoder=new TextDecoder('utf-8',{fatal:true})
export const dirname=path=>path.slice(0,path.lastIndexOf('/')+1)
export function readText(bytes){
  if(!bytes||bytes.length>limits.text||bytes.includes(0))return null
  try{return decoder.decode(bytes)}catch{return null}
}
const knownBoards=new Map([['esp32-s3-devkitc-1','s3'],['esp32-c3-devkitm-1','c3']])
export function parseIni(text){
  const common={},envs=[],warnings=[]
  let current=null
  if(!text)return {envs,warnings:['Không đọc được platformio.ini.']}
  for(const raw of text.split(/\r?\n/)){
    const line=raw.replace(/\s+;.*$/,'').trim()
    if(!line||/^[;#]/.test(line))continue
    if(line.startsWith('[')){
      const name=line.match(/^\[env:([^\]]{1,120})\]$/)?.[1]
      current=name?{name}:line==='[env]'?common:null
      if(name)envs.push(current)
      if(envs.length>100)throw Error('Quá 100 môi trường trong một tệp INI.')
      continue
    }
    const rule=line.match(/^([\w.]+)\s*=\s*(.*)$/)
    if(!rule)continue
    const [,key,value]=rule
    if(['extra_scripts','extends','extra_configs','platform_packages','lib_deps','build_flags','src_dir'].includes(key))
      warnings.push(key+' · '+(key==='extra_scripts'?'PinLab không chạy tập lệnh bổ sung.':key==='lib_deps'?'Chưa kiểm tra các thư viện khai báo.':'Chưa áp dụng thiết lập này.'))
    if(current&&['board','framework'].includes(key))current[key]=value.slice(0,140)
  }
  if(!envs.length)warnings.push('Thiếu mục [env:tên] trong platformio.ini.')
  return {warnings:[...new Set(warnings)],envs:envs.map(e=>{
    const {name,board,framework}={...common,...e}
    return {name,board,framework,chip:knownBoards.get(board)}
  })}
}

export async function detect(files,expected=''){
  const choices=[],warnings=new Set(),paths=[...files.keys()]
  let manifests=0,images=0
  for(const path of paths){
    const bytes=files.get(path),root=dirname(path),name=path.slice(root.length)
    if(name==='.gitmodules')warnings.add('Kho có submodule. ZIP có thể thiếu nội dung phụ thuộc.')
    if(bytes.length<1024&&readText(bytes)?.startsWith('version https://git-lfs.github.com/spec/'))warnings.add('Có con trỏ Git LFS. Hãy bổ sung tệp thật.')
    const add=(type,details={})=>choices.push({type,root,path,warnings:[],...details})
    if(/\.ino$/i.test(name)){
      const sketch=root.split('/').at(-2)+'.ino'
      if(name===sketch||!files.has(root+sketch))add('Arduino',{warnings:name===sketch?[]:['Tên sketch khác tên thư mục. Hãy kiểm tra tệp chính.']})
    }else if(name==='platformio.ini'){
      const details=parseIni(readText(bytes))
      if(!paths.some(p=>p.startsWith(root+'src/')))details.warnings.push('Không thấy src/ mặc định. Kiểm tra cấu hình thư mục nguồn.')
      add('PlatformIO',details)
    }else if(name==='CMakeLists.txt'&&paths.some(p=>p.startsWith(root+'main/'))){
      const config=readText(files.get(root+'sdkconfig'))||''
      const chip=config.match(/^CONFIG_IDF_TARGET="esp32(c3|s3)"\s*$/m)?.[1]
      add('ESP-IDF',{chip,evidence:chip?root+'sdkconfig · CONFIG_IDF_TARGET':undefined})
    }else if(name==='flasher_args.json'||name==='flash_args'){
      if(++manifests>8)throw Error('Hãy tách riêng từng gói flash (tối đa 8 bộ).')
      add('Bộ ảnh flash',await inspectManifest(path,files))
    }else if(/\.bin$/i.test(name)){
      if(++images>128)throw Error('Hãy chọn gói nhỏ hơn, tối đa 128 ảnh BIN.')
      add('BIN',await inspectImage(bytes,expected))
    }
    if(choices.length>300)throw Error('Quá nhiều cấu hình. Hãy nén riêng thư mục cần phân tích.')
  }
  if(choices.some(c=>c.type==='BIN')&&choices.some(c=>['Arduino','PlatformIO','ESP-IDF'].includes(c.type)))
    warnings.add('Có cả mã nguồn và BIN. Chưa xác minh chúng thuộc cùng một bản dựng.')
  if(!choices.length){
    warnings.add('Chưa nhận diện được dự án. Kiểm tra sketch, platformio.ini, dự án ESP-IDF hoặc tệp BIN.')
    choices.push({type:'Cây tệp',root:'',path:paths[0],warnings:[]})
  }
  return {choices,warnings:[...warnings]}
}
