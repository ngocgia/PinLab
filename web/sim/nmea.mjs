const pad=(n,size=2)=>String(n).padStart(size,'0')
const checksum=s=>[...s].reduce((v,c)=>v^c.charCodeAt(0),0)
function coordinate(v,width){
  const scaled=Math.round(Math.abs(v)*600000)
  return pad(Math.floor(scaled/600000),width)+((scaled%600000)/10000).toFixed(4).padStart(7,'0')
}
export function sentence({latitude,longitude,fix,corrupt},ms){
  const t=new Date(Date.UTC(2026,0,1)+ms)
  const hhmmss=[t.getUTCHours(),t.getUTCMinutes(),t.getUTCSeconds()].map(n=>pad(n)).join('')
  const ddmmyy=[t.getUTCDate(),t.getUTCMonth()+1,t.getUTCFullYear()%100].map(n=>pad(n)).join('')
  const body=['GPRMC',hhmmss,fix?'A':'V',coordinate(latitude,2),latitude<0?'S':'N',coordinate(longitude,3),longitude<0?'W':'E','0.0','0.0',ddmmyy,'','','A'].join(',')
  return '$'+body+'*'+pad((checksum(body)^(corrupt?1:0)).toString(16).toUpperCase())+'\r\n'
}
export function decodeRMC(input){
  const parts=/^\$(G[PN]RMC,[^*\r\n]{1,100})\*([0-9a-f]{2})$/i.exec(input.trim())
  if(!parts||checksum(parts[1])!==parseInt(parts[2],16))return {error:'Sai checksum'}
  const [,,ok,lat,ns,lng,ew]=parts[1].split(',')
  if(ok!=='A')return {error:'Chưa định vị'}
  const decode=(s,dir)=>{
    const deg=Math.floor(Number(s)/100),min=Number(s)-100*deg
    return min<60?(deg+min/60)*(['W','S'].includes(dir)?-1:1):NaN
  }
  const latitude=decode(lat,ns),longitude=decode(lng,ew)
  if(!/^\d{4}\.\d+$/.test(lat)||!/^\d{5}\.\d+$/.test(lng)||!['N','S'].includes(ns)||!['E','W'].includes(ew)||!(Math.abs(latitude)<=90&&Math.abs(longitude)<=180))return {error:'Sai tọa độ'}
  return {latitude,longitude}
}
