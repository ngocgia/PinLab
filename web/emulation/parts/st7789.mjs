// Executed inside the opaque worker and in the ESP-EMU integration test.
// Only the two display images hold each half-clock for >=10 instructions.
export function spiReader(cpu,ice){
  cpu.gpio_set_input(1,ice)
  let prev=null,count=0,value=0,dc=0,selected=false,closed=false,steps=0
  return function poll(){
    let chunk=''
    const words=[]
    for(let i=0;i<24000;i++){
      const msg=cpu.run_batch(10)
      if(msg)chunk+=msg
      const [out,,enable]=cpu.gpio_state()
      if(++steps>4500000)throw Error('Vượt giới hạn lấy mẫu SPI.')
      if((enable&0x4d0)===0x4d0){
        const cs=out&1024,clock=out&64
        if(cs){
          if(selected){
            if(count||!clock)throw Error('CS ngắt giữa byte SPI.')
            closed=true
            selected=false
          }
        }else if(!selected){
          if(closed||prev===null||!(prev&1024)||!(prev&64)||!clock)throw Error('Sai CS hoặc mức nghỉ SPI_MODE3.')
          selected=true
        }else if(clock&&!(prev&64)){
          if((out^prev)&0x90)throw Error('MOSI hoặc DC chưa ổn định.')
          if(!count)dc=out&16
          if(dc!==(out&16))throw Error('DC đổi giữa byte SPI.')
          value=(value<<1)|((out>>7)&1)
          if(++count===8){
            words.push(value|(dc?256:0))
            count=0;value=0
          }
        }
        prev=out
      }else if(selected)throw Error('Mất tín hiệu SPI khi đang truyền.')
      if(msg&&chunk.endsWith('\n'))break
    }
    if(cpu.needs_restart())throw Error('Chip yêu cầu đặt lại khi truyền SPI.')
    return {chunk,words:Uint16Array.from(words),closed}
  }
}

// Windowed RGB565 receiver. Bit 8 of each word is the sampled DC signal.
export function st7789(){
  const ram=new Uint8Array(240*240*2)
  let command,params=[],column,row,awake=false,on=false,format=false
  let remaining=0,high=null,x,y,pixels=0,bytes=0
  const commands=[]
  const sizes=new Map([[1,0],[0x11,0],[0x29,0],[0x28,0],[0x3a,1],[0x2a,4],[0x2b,4],[0x2c,0]])
  function complete(){
    if(remaining||high!==null||params.length!==(sizes.get(command)??0))throw Error('Khung ST7789 thiếu dữ liệu.')
  }
  function begin(v){
    if(!sizes.has(v))throw Error('Chưa hỗ trợ lệnh ST7789 0x'+v.toString(16))
    if(v!==1)complete()
    if(commands.length>=256)throw Error('Quá nhiều lệnh ST7789.')
    command=v;commands.push(v);params=[]
    if(v===1){
      ram.fill(0);column=row=undefined;awake=on=format=false
      remaining=pixels=0;high=null
    }
    if(v===0x11)awake=true
    if(v===0x29)on=true
    if(v===0x28)on=false
    if(v===0x2c){
      if(!format||!row||!column)throw Error('Thiếu định dạng màu hoặc vùng ghi ST7789.')
      x=column[0];y=row[0]
      remaining=(column[1]-x+1)*(row[1]-y+1)
    }
  }
  function write(v){
    if(command===0x2c){
      if(!remaining)throw Error('Ghi vượt cửa sổ ST7789.')
      if(high===null){high=v;return}
      const offset=(y*240+x)*2
      ram[offset]=high;ram[offset+1]=v
      high=null;pixels++;remaining--
      if(++x>column[1]){x=column[0];y++}
      return
    }
    if(params.length>=(sizes.get(command)??0))throw Error('Dữ liệu ST7789 không có lệnh hợp lệ.')
    params.push(v)
    if(command===0x3a){
      if(v!==0x55)throw Error('Chỉ hỗ trợ màu RGB565 (0x55).')
      format=true
    }
    if(params.length===4){
      const window=[params[0]*256+params[1],params[2]*256+params[3]]
      if(window[0]>window[1]||window[1]>=240)throw Error('Vùng ghi nằm ngoài màn hình 240 × 240.')
      if(command===0x2a)column=window
      else row=window
    }
  }
  function push(words){
    if(!(words instanceof Uint16Array)||bytes+words.length>130000)throw Error('Gói SPI không hợp lệ.')
    for(const word of words){
      if(word>511)throw Error('Sai định dạng DC.')
      if(word<256)begin(word)
      else write(word&255)
    }
    bytes+=words.length
    return {ram,pixels,bytes,visible:awake&&on,commands:commands.slice()}
  }
  function finish(closed){
    complete()
    if(!closed||!awake||!on||pixels!==57600)throw Error('Chưa nhận đủ khung hình 240 × 240 hoặc CS chưa kết thúc.')
    return ram
  }
  return {push,finish}
}

export function render565(ram,rgba){
  for(let i=0,j=0;i<ram.length;i+=2,j+=4){
    const v=(ram[i]<<8)|ram[i+1],r=v>>11,g=(v>>5)&63,b=v&31
    rgba[j]=(r<<3)|(r>>2)
    rgba[j+1]=(g<<2)|(g>>4)
    rgba[j+2]=(b<<3)|(b>>2)
    rgba[j+3]=255
  }
}
