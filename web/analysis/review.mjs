import {collect} from '../import/workspace.mjs'
import {parseIni} from '../import/detect.mjs'
import {inspectPins} from './pins.mjs'
import {parse} from '../language.mjs'
import {adaptHardware} from '../sim/adapter.mjs'
import {bareBoard} from '../sim/bare.mjs'

export function review(sources,selected,target){
  const item={...selected}
  if(item.type==='PlatformIO'){
    const envs=parseIni(sources.get(item.path)).envs.filter(e=>e.name===item.env?.name)
    item.env=envs.length===1?envs[0]:null
  }
  const bundle=collect(sources,item)
  if(item.env?.chip&&item.env.chip!==target)bundle.issues.push({path:item.path,line:1,message:'Chọn đúng chip cho môi trường '+item.env.name+'.'})
  if(item.type==='Arduino'&&!item.path.endsWith('/'+item.root.split('/').at(-2)+'.ino')&&item.root)bundle.issues.push({path:item.path,line:1,message:'Tên sketch chính chưa khớp thư mục.'})
  const result=inspectPins(bundle,target)
  result.map=bundle.map
  result.entry=bundle.entry
  if(result.issues.length)return result
  if(!result.project&&result.rows.some(r=>/^(SPI|I2C|UART1)\./.test(r.key))){
    result.issues.push({message:'Có khai báo bus nhưng chưa đủ dữ liệu xác định thiết bị.'})
    return result
  }
  try{
    const {funcs}=parse(adaptHardware(result.code,result.project||bareBoard(target)))
    if(!funcs.has('setup')||!funcs.has('loop'))throw Error('Cần đủ setup() và loop().')
  }catch(e){
    result.issues.push({...bundle.map[Math.max(0,(e.line||1)-1)],message:e.message})
  }
  return result
}
