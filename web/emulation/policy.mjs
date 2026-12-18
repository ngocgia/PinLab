import {displays} from './display-samples.mjs'
import {demos,probes} from './samples.mjs'
const trusted=new Map([
  ...Object.entries(displays).map(([chip,{hash}])=>[hash,{chip,demo:true,display:true}]),
  ...Object.entries(probes).map(([chip,{hash}])=>[hash,{chip,demo:true,probe:true}]),
  [demos.c3.hash,{chip:'c3',demo:true}],[demos.s3.hash,{chip:'s3',demo:true}],
  ['a319541390ece83c7d33c04fc7528137c4e8027428266fcbf63153f3355396dd',{chip:'c3'}],
  ['1bc7e74dc5d233c27b8009d896c8200f0359a949b8bc3ded1a3da3e10cc34f9a',{chip:'s3'}]
])
export function decision(item,target){
  if(item?.type!=='BIN'||!item.integrity)return {reason:'Ảnh chưa qua kiểm tra toàn vẹn.'}
  if(!target||target!==item.chip)return {reason:'Cần chọn đúng chip đối chiếu.'}
  const profile=trusted.get(item.sha)
  if(!profile||profile.chip!==target)return {reason:'Ảnh này chưa có trong danh sách SHA-256 đã thử nghiệm. Mã băm tự nhập chỉ để đối chiếu.'}
  if(!profile.demo&&!item.appAt)return {reason:'Thiếu ứng dụng trong ảnh gộp.'}
  return {chip:target,demo:!!profile.demo,probe:!!profile.probe,display:!!profile.display,hash:item.sha}
}

export function uartTrace(chip){
  let history='',buffer='',app=false,step=0
  return function accept(chunk){
    history+=chunk
    if(history.length>32768)throw Error('Dừng vì nhật ký vượt 32 KiB.')
    const lines=(buffer+chunk).split('\n')
    buffer=lines.pop()
    const packets=[]
    for(const line of lines){
      const text=line.replace(/\r/g,'')
      if(/^rst:|^ESP-ROM/i.test(text)){app=false;step=0}
      if(text.startsWith('PINLAB_SETUP chip=ESP32-'+chip.toUpperCase())){
        app=true;step=0
      }
      if(app&&text==='PINLAB_TICK '+(step+1))step++
      packets.push({app,text})
    }
    return {packets,pass:app&&step>=3}
  }
}
