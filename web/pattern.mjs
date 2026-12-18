// One RGB565 test frame shared by the web schematic and the optional Arduino example.
export function landscape(){
  const w=240, pixels=new Uint16Array(w*w)
  let seed=248
  function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const rgb=(r,g,b)=> ((r&248)<<8)|((g&252)<<3)|(b>>3)
  const mix=(a,b,t)=>[16,8,0].map(k=>Math.round(((a>>k)&255)*(1-t)+((b>>k)&255)*t))
  const color=n=>rgb(...mix(n,n,0))
  function bar(x,y,len,c){
    const a=Math.max(0,Math.round(x)),b=Math.min(w,Math.round(x+len))
    if(y>=0&&y<w&&a<b)pixels.fill(c,y*w+a,y*w+b)
  }
  const stops=[[0,0x141252],[37,0x4c2eac],[66,0xa544d3],[97,0xfe669f],[121,0xff9761],[147,0xffd888],[150,0xff9867],[158,0xd75ca1],[177,0x7f47b6],[203,0x414497],[239,0x14205a]]
  for(let y=0;y<w;y++){
    const i=stops.findIndex(([h])=>h>=y&&h!==0),[y1,a]=stops[i-1],[y2,b]=stops[i]
    bar(0,y,w,rgb(...mix(a,b,(y-y1)/(y2-y1))))
  }
  for(let i=0;i<89;i++){
    let x=Math.floor(rand()*w), y=Math.floor(rand()*78)
    const c=color(rand()>.75?0xfff9e8:0xc998fa)
    bar(x,y,1,c)
    if(i%14===0){bar(x-1,y,3,c);bar(x,y-1,1,c);bar(x,y+1,1,c)}
  }
  for(let i=0;i<19;i++){
    const x=Math.floor(rand()*w),y=55+Math.floor(rand()*65)
    for(let j=0;j<4;j++)bar(x+rand()*19,y+Math.floor(rand()*6),rand()*32+5,color(y<90?0xe277d5:0xffad93))
  }
  for(let y=59;y<=135;y++){
    const dx=Math.round(Math.sqrt(38**2-(y-97)**2))
    if(y<94||y%8>Math.floor((y-90)/12))
      bar(129-dx,y,dx*2+1,rgb(...mix(0xfffbd0,0xffad5d,(y-59)/76)))
  }
  function ridge(pts,base,fill,light){
    let prev=0,noise=0
    for(let x=0;x<w;x++){
      while(x>pts[prev+1][0])prev++
      const [a,h]=pts[prev],[b,k]=pts[prev+1]
      noise=.75*noise+rand()*2.9-1.45
      const top=Math.round(h+(k-h)*(x-a)/(b-a)+noise)
      for(let y=top;y<=base;y++)pixels[y*w+x]=color(fill)
      let d=(x<125?k>h:k<h)?(rand()*.3+.45)*(base-top):rand()*2
      for(let y=top;y<top+d;y++)pixels[y*w+x]=color(light)
    }
  }
  ridge([[0,95],[33,108],[53,91],[95,121],[105,114],[129,134],[162,110],[173,117],[210,78],[240,104]],149,0x9a45ad,0xe375ac)
  ridge([[0,84],[25,102],[36,96],[82,129],[101,125],[138,145],[155,128],[165,130],[205,101],[213,104],[240,87]],150,0x503599,0x8251bf)
  ridge([[0,105],[46,124],[65,139],[93,143],[117,151],[145,151],[165,143],[180,141],[213,119],[240,112]],152,0x2d2474,0x45348f)
  for(let i=0;i<480;i++) {
    const y=153+Math.floor(rand()*84),x=rand()*w
    if(Math.abs(129-x)<rand()*(23+0.27*(y-152)))
      bar(x-rand()*10,y,rand()*20+1,rgb(...mix(0xffed99,0xf65da8,(y-153)/84)))
    else bar(x,y,rand()*12+1,color(y<175?0xf681be:0x6044ad))
  }
  function tree(x,y,h,c){
    for(let i=0;i<h;i++){
      let a=((i/h)**.75*h*.18)*(1-(i%5)*.09)
      const b=Math.round(a*(.72+rand()*.5))
      bar(x-b,y-h+i,2*b+1,c)
    }
  }
  function shore(start,width,base,rise,c,step) {
    for(let j=0;j<width;j++){
      const x=start?239-j:j,t=1-j/width,y=Math.round(base-rise*t**1.6+Math.sin(j/6)*2)
      for(let i=y;i<=base+Math.floor(rand()*3);i++)pixels[i*w+x]=color(c)
      if(j%step===0)tree(x,y+2,Math.round((t+.1)*(6+rand()*rise*1.1)),color(c))
    }
  }
  shore(0,94,162,26,0x191d56,3);shore(1,78,160,34,0x18194f,3)
  shore(1,98,191,41,0x10183e,4);shore(0,82,198,51,0x121742,4)
  for(let x=0;x<w;x++){let y=Math.round(242-Math.pow(Math.abs(x-136)/136,1.7)*54+Math.sin(x/10)*3);for(;y<w;y++)pixels[y*w+x]=color(0x090e2d)}
  for(const [x,y,h] of [[16,216,129],[37,224,85],[49,227,52],[64,232,75],[83,238,37],[224,229,132],[197,236,94],[182,239,57],[164,239,35]])
    tree(x,y,h,color(0x090d2b))
  return pixels
}
export function bitmap(pixels){
  const c=document.createElement('canvas');c.width=c.height=240
  const ctx=c.getContext('2d'),frame=ctx.createImageData(240,240)
  pixels.forEach((p,i)=>frame.data.set([(p>>11)*255/31,((p>>5)&63)*255/63,(p&31)*255/31,255],i*4))
  ctx.putImageData(frame,0,0);return c.toDataURL()
}
export function patternCode(pixels){
  const lines=[]
  for(let i=0;i<pixels.length;){
    const start=i,c=pixels[i++]
    while(i<pixels.length&&i%240&&pixels[i]===c)i++
    lines.push((i-start)+',0x'+c.toString(16).padStart(4,'0'))
  }
  const output=[]
  for(let i=0;i<lines.length;i+=8)output.push('  '+lines.slice(i,i+8).join(', ')+',')
  return `
// Từng cặp gồm độ dài và màu RGB565, theo hàng từ trên xuống.
static const uint16_t canh[] PROGMEM = {
${output.join('\n')}
};

void vePhongCanh() {
  uint16_t row[240];
  int x = 0, y = 0;
  for (size_t i = 0; i < sizeof(canh)/sizeof(canh[0]); i += 2) {
    for (int j = 0; j < canh[i]; ++j) row[x++] = canh[i+1];
    if (x == 240) {
      tft.drawRGBBitmap(0, y++, row, 240, 1);
      x = 0;
    }
  }
}
`
}
