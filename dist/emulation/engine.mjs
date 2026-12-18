import {sha256} from '../import/session.mjs'

const files=[
  ['esp_emu.js',76800+4096,'dc5a37b2d5f5027619569488dc2e38ffd68e0f20a80fd2ffce4c3cec1f1f6f2f'],
  ['esp_emu_bg.wasm',7447561,'a254c096b60098d23ca346f16eb87f1896b5b33eb557957eb4c6d0187e47d4d5']
]
let cache
export async function verifyEngine(bytes,index){
  const [name,max,digest]=files[index]
  if(bytes.byteLength>max||await sha256(bytes)!==digest)throw Error('Không khớp phiên bản ESP-EMU 1.6.0 · '+name+'. Hãy chọn hai tệp chính thức của bản này.')
  return bytes
}
export async function acquire(signal,manual){
  if(cache&&!manual)return cache
  const result=await Promise.all(files.map(async([name,max],index)=>{
    if(manual){
      const file=[...manual].find(f=>f.name===name)
      if(!file||file.size>max)throw Error('Hãy chọn đúng hai tệp esp_emu.js và esp_emu_bg.wasm trong www/pkg.')
      return verifyEngine(await file.arrayBuffer(),index)
    }
    const response=await fetch('https://espressif.github.io/esp-emulator/pkg/'+name,
      {signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
    if(!response.ok||!response.body)throw Error('Không tải được '+name)
    const reader=response.body.getReader(),parts=[]
    let total=0
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if((total+=value.byteLength)>max){await reader.cancel();throw Error('Bản ESP-EMU trên máy chủ đã thay đổi. Hãy chọn gói 1.6.0.')}
      parts.push(value)
    }
    return verifyEngine(await new Blob(parts).arrayBuffer(),index)
  }))
  if(signal.aborted)throw Error('Đã hủy.')
  return cache=result
}
