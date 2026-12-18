import {$,download} from './common.mjs'
import {render565} from '../emulation/parts/st7789.mjs'

export const tftMarkup=`<section class="vmTft">
  <canvas width="240" height="240" id="tftPixels" aria-label="Màn hình ST7789 từ firmware"></canvas>
  <div>
    <strong>ST7789 · 240 × 240</strong>
    <small>SPI_MODE3 · RGB565<br>SCK 6 · MOSI 7 · DC 4 · CS 10</small>
    <label for="tftTheme">GPIO 1 ảo lúc khởi động</label>
    <select id="tftTheme"><option value="sun">Hoàng hôn · LOW</option><option value="ice">Băng lam · HIGH</option></select>
    <small>Đổi màu rồi chạy lại chip ảo.</small>
    <progress id="tftProgress" max="57600" value="0" aria-label="Điểm ảnh đã ghi"></progress>
    <small id="tftCount"></small>
    <small id="tftCommands"></small>
    <button id="tftSave" disabled>Tải PNG</button>
  </div>
</section>`

export function tftPanel(chip){
  const canvas=$('tftPixels'),ctx=canvas.getContext('2d',{alpha:false})
  const image=ctx.createImageData(240,240),save=$('tftSave'),theme=$('tftTheme')
  const number=new Intl.NumberFormat('vi-VN')
  let palette
  function draw({visible,ram,pixels,bytes,commands}){
    if(visible){
      render565(ram,image.data)
      ctx.putImageData(image,0,0)
    }else ctx.fillRect(0,0,240,240)
    $('tftProgress').value=pixels
    $('tftCount').textContent=`${number.format(pixels)} / 57.600 điểm ảnh · ${number.format(bytes)} B`
    $('tftCommands').textContent=commands.length?'Lệnh '+commands.slice(-3).map(c=>'0x'+c.toString(16).toUpperCase().padStart(2,'0')).join(' · '):'Chờ lệnh SPI'
  }
  function reset(){
    palette=theme.value
    save.disabled=true
    draw({pixels:0,bytes:0,commands:[]})
  }
  reset()
  save.onclick=()=>{
    const name=`PinLab-ST7789-${chip}-${palette}.png`
    canvas.toBlob(blob=>{if(blob)download(name,blob,'image/png')})
  }
  return {draw,reset,theme:()=>palette,busy(on){theme.disabled=on},finish(state){save.disabled=state!=='done'}}
}
