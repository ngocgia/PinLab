import {boards,colors,label,activeWires} from './model.mjs'
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const r=(x,y,w,h,c,r=0,s='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${sw}"/>`
const dot=(x,y,a,c,s='none',sw=1)=>`<circle cx="${x}" cy="${y}" r="${a}" fill="${c}" stroke="${s}" stroke-width="${sw}"/>`
const path=(d,s,w=1,fill='none')=>`<path d="${d}" stroke="${s}" stroke-width="${w}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round"/>`
const txt=(x,y,text,font=12,c='#f3f6fb',weight=600,mono=false)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${font}" font-weight="${weight}" fill="${c}" ${mono?'font-family="Consolas, monospace"':''}>${text}</text>`
const grad=(name,colors,direction='x')=>`<linearGradient id="${name}" x2="${direction==='y'?0:1}" y2="${direction==='x'?0:1}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const defs=`<defs>
${grad('metal',['#838b94','#e8eaeb','#a5afb6','#f2f5f8','#7a868f'])}
${grad('shield',['#d0d4d5','#b8bec1','#919ca3','#c5cacc','#a6adb2'],'xy')}
${grad('pad',['#ffe4a2','#d7a34e','#ae7524','#f8cb6e'],'xy')}
${grad('board',['#323940','#171b20','#252a31','#10151b'],'xy')}
${grad('blue',['#225cd2','#1440aa','#0d3191','#1744b5'],'xy')}
${grad('glass',['#474d57','#151923','#05080b','#222833'],'xy')}
<filter id="shadow" x="-40%" y="-40%" width="190%" height="210%"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="light" x="-250%" width="600%" y="-250%" height="600%"><feGaussianBlur stdDeviation="4"/></filter>
<pattern id="mesh" width="4" height="4" patternUnits="userSpaceOnUse"><path stroke="#fff" stroke-width=".5" d="M0 0H4M0 2H4" opacity=".2"/></pattern>
</defs>`
function pad(x,y,n=5){
  return dot(x,y,n+1.25,'#080b10','#55565a',.7)+dot(x,y,n,'url(#pad)')+dot(x,y,n*.54,'#111419','#735222',.55)
}
function part(x,y,v=0,body='#494c50',w=12,h=6){
  return `<g transform="translate(${x} ${y}) rotate(${v})">`+r(0,1,w,h,'#090b0e',.7)+r(0,0,w,h,'#bcc3c8',.7)+r(2,0,w-4,h,body,.3)+r(3,.5,w-6,1,'#ffffff25')+'</g>'
}
function chip(x,y,w,pins,angle,name=''){
  return `<g transform="translate(${x} ${y}) rotate(${angle})">`+range(4,n=>`<g transform="rotate(${n*90})">`+range(pins,j=>r(-w*.425+(j+.25)*w*.85/pins,-w/2-4,w*.43/pins,6,'#a8a59c',.3))+'</g>')+r(-w/2,-w/2,w,w,'#101318',2,'#484b4e')+dot(-w*.33,-w*.33,w*.044,'#45474a')+txt(0,3,name,Math.max(7,w*.155),'#a2a6aa',500,true)+'</g>'
}
function usb(x,y,angle=0){
  return `<g transform="translate(${x} ${y}) rotate(${angle})">`+range(10,i=>r(-13+i*2.8,-3,1.8,6,'#b4a68e'))+r(-21,0,42,29,'url(#metal)',3,'#c4c8cb')+r(-19,3,38,24,'#1118272e',1)+r(-20,22,40,5,'#27292d',2)+r(-15,23.4,30,2,'#a6a5a3',1)+r(-9,6,18,4,'#8a9097',1)+r(-13,12,3,6,'#4b535a',.8)+r(10,12,3,6,'#4b535a',.8)+r(-22,27,44,4,'url(#metal)',1,'#d9d9d9',.5)+'</g>'
}
function button(x,y,title){
  return r(x-12,y-10,24,20,'url(#metal)',2,'#44494f')+dot(x,y,8.5,'#16191e','#636567')+dot(x,y-1,6.3,'#30343b','#50555a')+txt(x,y+21,title,7.2,'#d7dce1',500,true)
}
function led(x,y,c){
  return r(x-4,y-5,8,10,'#b2b4a0',1)+r(x-3,y-3,6,6,c,1)+`<circle cx="${x}" cy="${y}" r="6" fill="${c}" filter="url(#light)"/>`+dot(x,y,1.7,'#fff')
}
function s3(){
  return `<g transform="translate(42 24)" filter="url(#shadow)">`+
    r(0,24,191,369,'#080a0d',10,'#3f4246')+r(0,20,191,369,'url(#board)',9,'#545a61',1.4)+
    range(2,i=>`<g transform="translate(${i?191:0},0) scale(${i?-1:1} 1)">`+
      range(18,j=>path('M17 '+(32+j*16)+'h'+(10+(j%4)*3)+'l19 19h37','#3e454e',.85))+
      range(22,j=>pad(11.5,32+j*16.4,5.6))+
      range(14,j=>r(33,61+j*8.2,8,4.4,'url(#pad)',1))+
    '</g>')+
    r(38,0,115,175,'#191c20',3,'#4d5052')+
    path('M48 39V10H62V32H75V10H88V32H101V10H114V32H127V10H141V40M142 10H147V41','#9b7e46',3.8)+
    path('M48 38V9H62V31H75V9H88V31H101V9H114V31H127V9H141V39','#d2b05d',1.5)+
    r(40,46,111,125,'#060a10',7)+r(41,43,109,125,'url(#shield)',6,'#eef2f2',1.5)+r(43,45,105,121,'url(#mesh)',5,'#81898b',1)+
    `<g transform="translate(96 74)" stroke="#4a4f52" stroke-width="3.7" fill="none"><circle r="14"/><path d="M-11 -7 Q3 -5 6 12 M-14 0 Q-5 1 -2 13 M-6 -13 Q9 -9 13 5"/></g>`+
    txt(95.5,110,'ESP32-S3',17,'#30363a',750)+txt(95.5,125,'WROOM-1',10,'#484e50',650,true)+
    txt(95.5,149,'N16R8',11,'#51585f',700,true)+
    range(12,i=>r(48+i*8,174,4,7,'url(#pad)',1))+
    range(5,i=>part(31,195+i*10,0,i%2?'#a78c67':'#2a2f30'))+
    range(5,i=>part(147,195+i*10,0,i%2?'#2a2f30':'#967553'))+
    part(53,192,0,'#615e53',15,9)+part(53,206,0,'#aca288',15,8)+part(56,233,0)+part(56,243,0,'#bea06b')+
    chip(98,221,42,8,45)+chip(61,278,23,5,0)+chip(122,281,23,5,0)+
    range(4,i=>part(83,264+i*8,0,i%2?'#a7865b':'#323739',10,5))+
    part(143,267,0,'#c49d65',16,9)+part(143,281,0)+part(45,259,90)+
    part(147,301,0,'#b89e7c')+part(32,288,0)+
    led(133,206,'#41ffc4')+led(41,313,'#fc3349')+r(125,229,13,13,'#f6eee2',2)+dot(131.5,235.5,4.6,'#a0aa96','#9e9b8c')+
    button(71,320,'BOOT')+button(122,320,'RST')+
    range(3,i=>part(152,319+i*10,0,'#3a4044',9,5))+
    usb(60,367)+usb(132,367)+txt(60,360,'UART',8,'#c3c9ce',500,true)+txt(132,360,'USB',8,'#c3c9ce',500,true)+
    '</g>'
}
function c3(){
  return '<g transform="translate(37 106)" filter="url(#shadow)">'+r(0,0,202,248,'url(#board)',10,'#535b64',1.6)+
    range(8,j=>[15,187].map((x,i)=>r(x-12,11+30*j,24,16,'url(#pad)',5)+pad(x,19+30*j,6.5)+
      txt(i?164:38,23+30*j,({GND:'G','3V3':'3.3'})[boards.c3.headers[i][j]]||boards.c3.headers[i][j],10,'#d8dde0',550,true)).join(''))+
    usb(101,27,180)+button(59,49,'RST')+button(141,49,'BOOT')+led(51,82,'#ff4551')+led(151,81,'#437cff')+
    chip(101,124,64,12,0,'ESP32-C3')+range(7,i=>part(49,98+i*10,0,i%2?'#a87d57':'#494f52'))+
    range(6,i=>part(142,97+i*10,0,i%2?'#464749':'#b58958'))+
    r(60,169,28,19,'url(#metal)',4)+part(101,168,0)+part(101,179,0,'#aa986d')+part(123,179,0)+
    r(70,210,62,24,'url(#metal)',3)+r(77,209,48,26,'#ae392e',2)+txt(101,226,'2.4G',10,'#ffe4d8',600,true)+'</g>'
}
function display(cfg,img){
  const spi=cfg.screen==='spi'
  const y=spi?90:128,h=spi?280:204
  const face=spi?
    r(627,111,227,237,'url(#glass)',5,'#061623',3)+r(631,115,219,228,'#060b14',3)+
    r(691,347,99,13,'#ad5f29',1)+range(19,i=>r(695+i*5,348,2.5,12,'#fba351'))+
    `<image x="636" y="120" width="209" height="209" href="${img}" style="image-rendering:pixelated"/>`+r(636,120,209,209,'none',0,'#a8ccee60')+
    path('M632 341H848','#393c42',1):
    r(621,153,235,154,'url(#glass)',4,'#111725',2)+r(632,165,213,130,'#040c17',2)+
    (cfg.driver==='wire'?txt(738,225,'I2C',35,'#65e6ff',750,true)+txt(738,249,'SCL  ·  SDA',15,'#69cdeb',500,true):
     txt(738,242,'PinLab',34,'#9cf5ff',700,true))+
    range(12,i=>r(696+i*7,309,4,16,'#da9f56'))
  return '<g filter="url(#shadow)">'+r(589,y+5,282,h,'#0a256b',10,'#2847a0')+r(589,y,282,h,'url(#blue)',10,'#4072da',1.8)+
    range(4,i=>{let x=i%2?857:604,cy=i<2?y+14:y+h-14;return dot(x,cy,9,'url(#pad)')+dot(x,cy,6.5,'#0c121a','#1c2e59',1.4)})+
    range(7,i=>path('M609 '+(y+h/2-70+i*22)+' h11 l16 -15 v-22','#ffffff22',1))+
    face+'</g>'
}
function route(x,y,u,v,turn){
  const d=Math.sign(v-y),a=Math.min(19,Math.abs(v-y)/2)
  return `M${x} ${y}H${turn-a}q${a} 0 ${a} ${a*d}V${v-a*d}q0 ${a*d} ${a} ${a*d}H${u}`
}
function point(x,y,c){
  return dot(x,y,7.5,'#0b1017',c,2)+dot(x,y,4.3,c)+dot(x-1,y-1.5,1.3,'#ffffff88')
}
export function circuit(cfg,img,issues=[],compact=false){
  const spi=cfg.screen==='spi',s=cfg.board==='s3'
  const entries=Object.entries(cfg.pins).filter(([key,v])=>key!=='CS'||v!=='omit')
  const n=activeWires(cfg).length, step=compact?(n>=7?53:67):(n>=7?42:54)
  let idx=0
  const links=entries.map(([key,v],i)=>{
    const c=colors[key],empty=v==='omit'||v==='none',err=issues.some(t=>t.level==='error'&&t.keys.includes(key))
    const y=(compact?270:230)+(idx-(n-1)/2)*step-(n===6?9:0)
    const vY=(compact?270:230)+(i-(entries.length-1)/2)*(spi?(compact&&entries.length===7?33:30):(compact?46:34))
    const turn=compact?392+Math.abs((n-1)/2-idx)*11:436+Math.abs((n-1)/2-idx)*19
    const x=compact?357:336,u=compact?584:602
    const wire=route(x,y,u,vY,turn)
    const slot=label(v).replace('GPIO ','GPIO')
    if(!empty)idx++
    return `<g class="line" data-line="${key}" role="button" tabindex="0" aria-label="${key}, ${label(v)}">
    <title>${key} · ${label(v)}</title>`+(!empty?
      `<path d="${wire}" stroke="${c}" stroke-width="18" stroke-opacity="0" fill="none"/>
      <path d="${wire}" stroke="${c}" stroke-width="7" stroke-opacity=".13" fill="none"/>
      <path d="${wire}" stroke="${err?'#ff595f':c}" stroke-width="${compact?5:3.6}" fill="none" ${err?'stroke-dasharray="7 4"':''}/>`+
      (compact?r(215,y-22,142,44,'#121922',9,err?'#ff545e':c+'90')+txt(282,y+9,slot,28,c,650,true)+point(x,y,c):
      r(245,y-14,91,28,'#121922',6,err?'#ff545e':c+'70')+r(245,y-14,91,28,c+'0c',6)+txt(288,y+5.4,slot,16,c,650,true)+point(336,y,c)):'')+
      (compact?r(461,vY-14.5,89,29,'#10161f',5,empty?'#4e5564':c+'65')+txt(505,vY+8.5,key,24,empty?'#a9b4c4':c,650,true):
      r(513,vY-12.5,57,25,'#10161f',5,empty?'#4e5564':c+'65')+txt(541.5,vY+5,key,15,empty?'#9babc1':c,650,true))+
      (empty?pad(u,vY,6.5):point(u,vY,c))+'</g>'
  }).join('')
  if(compact) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 870 565" font-family="Inter,Arial,sans-serif" role="group" aria-label="Sơ đồ logic nối dây theo tên chân">${defs}
    <g transform="translate(-29 40)">${s?s3():c3()}</g>
    <g transform="translate(-18 40)">${display(cfg,img)}</g>${links}
    ${txt(159,506,boards[cfg.board].name,28,'#eef2f8',650)}
    ${txt(159,541,boards[cfg.board].model,23,'#aab6c7',500)}
    ${txt(710,478,spi?'ST7789':cfg.driver==='wire'?'Màn hình I2C':'OLED SSD1306',28,'#eef2f8',650)}
    ${txt(710,513,spi?'SPI · 240 × 240 px':cfg.driver==='wire'?'I2C · 4 chân':'I2C · 128 × '+(cfg.driver==='oled64'?64:32)+' px',23,'#aab6c7',500)}</svg>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 910 494" font-family="Inter,Arial,sans-serif" role="group" aria-label="Sơ đồ logic nối dây theo tên chân">${defs}
  ${s?s3():c3()}${display(cfg,img)}${links}
  ${txt(137,455,boards[cfg.board].name,18,'#eef2f8',650)}
  ${txt(137,479,boards[cfg.board].model,14,'#96a4b7',490)}
  ${txt(730,413,spi?'ST7789':cfg.driver==='wire'?'Màn hình I2C':'OLED SSD1306',18,'#eef2f8',650)}
  ${txt(730,437,spi?'SPI · 240 × 240 px':cfg.driver==='wire'?'I2C · 4 chân':'I2C · 128 × '+(cfg.driver==='oled64'?64:32)+' px',14,'#96a4b7',490)}
  </svg>`
}

export {defs, s3, c3, display}
