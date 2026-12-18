// Seven scan lines per 5×7 glyph for the simulated display.
const rows={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],
 I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
 Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,15,16,16,16,15],d:[1,1,15,17,17,17,15],
 e:[0,0,14,17,31,16,14],f:[6,8,8,30,8,8,8],g:[0,0,15,17,15,1,14],h:[16,16,30,17,17,17,17],
 i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,18,20,24,20,18],l:[12,4,4,4,4,4,14],
 m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],
 q:[0,0,15,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,9,6],
 u:[0,0,17,17,17,17,15],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],
 y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,6,8,16,31],3:[30,1,1,14,1,1,30],
 4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],
 8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],':':[0,4,4,0,4,4,0],'.':[0,0,0,0,0,0,4],
 '!':[4,4,4,4,4,0,4],'-':[0,0,0,31,0,0,0],' ':[]
}
function color565(n){
  return 'rgb('+((n>>11)*255/31|0)+','+(((n>>5)&63)*255/63|0)+','+((n&31)*255/31|0)+')'
}
export function makeDisplay(canvas,cfg){
  const oled=cfg.screen==='i2c'
  const w=canvas.width=oled?128:240,h=canvas.height=oled?(cfg.driver==='oled32'?32:64):240
  const visible=canvas.getContext('2d',{alpha:false})
  const buffer=document.createElement('canvas')
  buffer.width=w;buffer.height=h
  const ctx=buffer.getContext('2d',{alpha:false})
  const font=document.createElement('canvas')
  font.width=6;font.height=8
  const glyph=font.getContext('2d',{willReadFrequently:true})
  glyph.font='bold 8px monospace';glyph.textBaseline='top'
  const cache=new Map()
  let x=0,y=0,sx=1,sy=1,wrap=true,fg=65535,bg=null,rotation=0
  canvas.style.filter=''
  function show(){visible.drawImage(buffer,0,0)}
  function paint(c){
    ctx.globalCompositeOperation=oled&&c===2?'difference':'source-over'
    ctx.fillStyle=ctx.strokeStyle=oled?(c===0?'#000000':'#d0f7ff'):color565(c&65535)
  }
  function rect(a,b,c,d,col){paint(col);ctx.fillRect(a,b,c,d)}
  function line(ax,ay,bx,by,c){
    paint(c)
    const dx=Math.abs(bx-ax),dy=-Math.abs(by-ay),ix=ax<bx?1:-1,iy=ay<by?1:-1
    let e=dx+dy
    for(let k=0;k<4096;k++){
      ctx.fillRect(ax,ay,1,1)
      if(ax===bx&&ay===by)break
      const e2=e*2
      if(e2>=dy){e+=dy;ax+=ix}
      if(e2<=dx){e+=dx;ay+=iy}
    }
  }
  function print(text){
    for(const char of text){
      if(char==='\r')continue
      if(char==='\n'||(wrap&&x+6*sx>(rotation%2?h:w))){x=0;y+=8*sy}
      if(char==='\n')continue
      if(bg!==null&&bg!==fg)rect(x,y,6*sx,8*sy,bg)
      if(!cache.has(char)){
        glyph.clearRect(0,0,6,8);glyph.fillText(char,0,-1)
        const data=glyph.getImageData(0,0,6,8).data,a=[]
        if(Object.hasOwn(rows,char)){
          rows[char].forEach((mask,j)=>{for(let i=0;i<5;i++)if(mask&(16>>i))a.push([i,j])})
        }else for(let i=0;i<48;i++)if(data[i*4+3]>83)a.push([i%6,Math.floor(i/6)])
        if(cache.size>512)cache.clear()
        cache.set(char,a)
      }
      paint(fg)
      for(const [i,j] of cache.get(char))ctx.fillRect(x+i*sx,y+j*sy,sx,sy)
      x+=6*sx
    }
  }
  function draw(m,...v){
    const [a,b,c,d,e,f,g]=v
    switch(m){
      case 'display':show();return
      case 'clearDisplay':case 'fillScreen':rect(0,0,Math.max(h,w),Math.max(h,w),a??0);return
      case 'setTextSize':sx=Math.max(1,Math.min(a,60));sy=Math.max(1,Math.min(b??sx,60));return
      case 'setTextColor':fg=a;bg=b??null;return
      case 'setCursor':x=a;y=b;return
      case 'setTextWrap':wrap=!!a;return
      case 'print':print(a);return
      case 'invertDisplay':canvas.style.filter=a?'invert(1)':'';return
      case 'setRotation':
        rotation=a&3
        ctx.setTransform(...[[1,0,0,1,0,0],[0,1,-1,0,w,0],[-1,0,0,-1,w,h],[0,-1,1,0,0,h]][rotation])
        return
      case 'drawPixel':rect(a,b,1,1,c);return
      case 'drawLine':line(a,b,c,d,e);return
      case 'drawFastHLine':rect(a,b,c,1,d);return
      case 'drawFastVLine':rect(a,b,1,c,d);return
      case 'fillRect':rect(a,b,c,d,e);return
      case 'drawRect':paint(e);ctx.strokeRect(a+.5,b+.5,c-1,d-1);return
      case 'drawRGBBitmap':
        for(let i=0;i<e;i++)for(let j=0;j<d;j++)rect(a+j,b+i,1,1,c[i*d+j])
        return
      default:
        ctx.beginPath()
        if(m.endsWith('RoundRect')){paint(f);ctx.roundRect(a+.5,b+.5,c,d,Math.max(0,e))}
        else if(m.endsWith('Circle')){if(c<0)return;paint(d);ctx.arc(a+.5,b+.5,c,0,2*Math.PI)}
        else if(m.endsWith('Triangle')){paint(g);ctx.moveTo(a+.5,b+.5);ctx.lineTo(c+.5,d+.5);ctx.lineTo(e+.5,f+.5);ctx.closePath()}
        else return
        if(m.startsWith('fill'))ctx.fill()
        else ctx.stroke()
    }
  }
  return {draw,flush(){if(!oled)show()}}
}
