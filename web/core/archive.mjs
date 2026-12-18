// ZIP stored entries (UTF-8, no compression) for a small offline Arduino/PIO bundle.
export function crc32(bytes){
  let crc=-1
  for(const byte of bytes){
    crc^=byte
    for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return ~crc>>>0
}
function record(...fields){
  const data=[]
  for(const [size,n] of fields)for(let i=0;i<size;i++)data.push(n>>>(i*8)&255)
  return new Uint8Array(data)
}
export function archive(ino,config){
  return storedArchive([['Arduino/PinLab/PinLab.ino',ino],['PlatformIO/src/main.cpp',ino],['PlatformIO/platformio.ini',config]])
}
export function storedArchive(entries){
  const encode=s=>new TextEncoder().encode(s)
  const body=[],directory=[]
  let offset=0
  for(const [path,text] of entries){
    const name=encode(path),data=typeof text==='string'?encode(text):text
    const meta=[[2,20],[2,2048],[2,0],[2,0],[2,33],[4,crc32(data)],[4,data.length],[4,data.length],[2,name.length],[2,0]]
    const header=record([4,0x04034b50],...meta)
    body.push(header,name,data)
    directory.push(record([4,0x02014b50],[2,20],...meta,[2,0],[2,0],[2,0],[4,0],[4,offset]),name)
    offset+=header.length+name.length+data.length
  }
  const length=directory.reduce((n,part)=>n+part.length,0)
  const footer=record([4,0x06054b50],[4,0],[2,entries.length],[2,entries.length],[4,length],[4,offset],[2,0])
  return new Blob([...body,...directory,footer],{type:'application/zip'})
}
