// Only for the two approved probes. Each sample is [batch, GPIO_OUT, GPIO_ENABLE].
// High impedance says nothing about the voltage on a physical line.
export const lines={CS:10,SCK:6,MOSI:7,DC:4,SCL:5,SDA:1}
export function level([,out,en],pin){
  return en&(1<<pin)?(out>>>pin)&1:null
}
const word=bits=>bits.reduce((a,b)=>a*2+b,0)
const fail=reason=>({ok:false,reason})
function spi(samples,{mode,cs}){
  if(![0,3].includes(mode)||![10,7,4].includes(cs))return fail('Cấu hình đối chiếu không hợp lệ.')
  const selected=samples.map(s=>level(s,cs))
  const start=selected.indexOf(0),end=selected.lastIndexOf(0)
  if(start<1||end>=samples.length-1||selected.some((x,i)=>x!==(i>=start&&i<=end?0:1)))
    return fail('GPIO '+cs+' không có một khoảng CS thấp trọn vẹn. Thử CS của mẫu ở GPIO 10.')
  const clock=s=>level(s,lines.SCK)
  const idle=mode===3?1:0
  if(clock(samples[start-1])!==idle||clock(samples[start])!==idle||clock(samples[end+1])!==idle)
    return fail('Mức nghỉ SCK không khớp SPI_MODE'+mode+'. Kiểm tra chế độ và CS.')
  const bits=[],dc=[]
  for(let i=start+1;i<=end;i++){
    const a=samples[i-1],b=samples[i]
    if(clock(a)===null||clock(b)===null)return fail('SCK bị nhả trong khung SPI.')
    if(clock(a)!==0||clock(b)!==1)continue
    for(const [pin,values] of [[lines.MOSI,bits],[lines.DC,dc]]){
      const v=level(b,pin)
      if(v===null||level(a,pin)!==v)return fail('Dữ liệu SPI chưa ổn định tại cạnh lên.')
      values.push(v)
    }
  }
  if(bits.length!==16||dc.some((v,i)=>v!==Number(i>=8)))return fail('Cần 16 cạnh lên và DC tách lệnh khỏi dữ liệu.')
  const command=word(bits.slice(0,8)),data=word(bits.slice(8))
  if(command!==0x3a||data!==0x55)return {...fail('Dữ liệu khác mẫu 0x3A / 0x55.'),command,data}
  return {ok:true,command,data,bits,edges:bits.length}
}
function i2c(samples){
  // Low = actively driven. Released = intended one, never an observed ACK.
  const states=[]
  for(const sample of samples){
    const clk=level(sample,lines.SCL),data=level(sample,lines.SDA)
    if(clk===1||data===1)return fail('Mẫu I2C chỉ được kéo thấp hoặc nhả đường truyền.')
    const state=(clk===null?2:0)+(data===null?1:0)
    if(state!==states.at(-1))states.push(state)
  }
  if(states[0]!==3||states[1]!==2||states.at(-2)!==2||states.at(-1)!==3)
    return fail('Chưa đủ điều kiện START và STOP.')
  const bits=[]
  for(let i=2;i<states.length-1;i++){
    const a=states[i-1],b=states[i]
    if(a>=2&&b>=2)return fail('Có cạnh SDA bất thường khi SCL được nhả.')
    if(a<2&&b>=2){
      if((a&1)!==(b&1))return fail('SDA thay đổi ở cạnh lấy mẫu.')
      bits.push(b&1)
    }
  }
  // Last release of SCL prepares STOP, not a data clock.
  if(bits.length!==10||bits.pop()!==0||bits.pop()!==1)return fail('Thiếu xung hoặc chưa nhả SDA cho ACK.')
  const address=word(bits.slice(0,7)),rw=bits[7]
  if(address!==0x3c||rw!==0)return {...fail('Địa chỉ hoặc chiều truyền khác mẫu ghi 0x3C.'),address,rw}
  return {ok:true,address,rw,bits,ack:null}
}
export function inspectTrace(samples,{mode=3,cs=10}={}){
  if(!Array.isArray(samples)||samples.length<2||samples.length>512||
    samples.some((s,i)=>!Array.isArray(s)||s.length!==3||s.some(x=>!Number.isInteger(x)||x<0||x>0xffffffff)||
      s[0]>=10000||(i&&s[0]<=samples[i-1][0])))return fail('Thiếu dữ liệu GPIO hoặc thứ tự mẫu không hợp lệ.')
  const toggled=Object.entries(lines).filter(([,pin])=>new Set(samples.map(s=>level(s,pin))).size>1).map(([name])=>name)
  return {ok:true,toggled,spi:spi(samples,{mode,cs}),i2c:i2c(samples)}
}
