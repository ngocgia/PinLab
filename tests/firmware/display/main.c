// RAM-only GPIO transmitter for ESP-EMU. Never flash onto a board.
#define OUT (*(volatile unsigned *)0x60004004)
#define ENABLE (*(volatile unsigned *)0x60004020)
#define INPUT (*(volatile unsigned *)0x6000403c)
#define UART (*(volatile unsigned *)0x60000000)
#define SCK 64
#define MOSI 128
#define DC 16
#define CS 1024
#define HOLD() __asm__ volatile(".rept 10\n nop\n .endr\n":::"memory")
#define PRINT(str) do{const char *s=(str);while(*s)UART=*s++;}while(0)
static void send(unsigned v,unsigned dc){
  for(unsigned i=128;i;i>>=1){
    unsigned pins=dc|((v&i)?MOSI:0);
    OUT=pins; HOLD();
    OUT=pins|SCK; HOLD();
  }
}
static void byte(unsigned v){send(v,DC);}
static void word(unsigned v){byte(v>>8);byte(v);}
static void cmd(unsigned v){send(v,0);}
static void area(unsigned x,unsigned y,unsigned w,unsigned h){
  cmd(0x2a);word(x);word(x+w-1);
  cmd(0x2b);word(y);word(y+h-1);
  cmd(0x2c);
}
// Original pixel lettering. Each row is a five-bit mask, MSB at left.
static const unsigned char font[][7]={
  {30,17,17,30,16,16,16}, {31,4,4,4,4,4,31}, {17,25,25,21,19,19,17},
  {16,16,16,16,16,16,31}, {14,17,17,31,17,17,17}, {30,17,17,30,17,17,30},
  {31,16,16,30,16,16,31}, {15,16,16,14,1,1,30}, {30,1,1,14,1,1,30},
  {14,17,1,2,4,8,31}, {0,0,0,31,0,0,0}, {15,16,16,16,16,16,15}
};
static const unsigned char title[]={0,1,2,3,4,5};
#ifdef C3
static const unsigned char chip[]={6,7,0,8,9,10,11,8};
#else
static const unsigned char chip[]={6,7,0,8,9,10,7,8};
#endif
static int ink(int x,int y,const unsigned char *str,int n,int scale){
  if(x<0||y<0||x>=n*6*scale||y>=7*scale)return 0;
  x/=scale;
  return (font[str[x/6]][y/scale]&(32>>(x%6)))!=0;
}
static unsigned rgb(int r,int g,int b){return ((r>>3)<<11)|((g>>2)<<5)|(b>>3);}
static int absval(int d){return d<0?-d:d;}
static unsigned scene(int x,int y,int cool){
  int dx=x-120,dy=y-101,d=dx*dx+dy*dy;
  unsigned hash=(unsigned)(y*461+x)*2654435761u;
  if(y>=171){
    if(ink(x-50,y-182,title,6,4))return 0xffff;
    if(ink(x-73,y-218,chip,8,2))return cool?0x5ff9:0xfccf;
    if(y==171)return cool?0x1c56:0x9811;
    return rgb(6,12,32);
  }
  if(y>=131){
    int h=y-131;
    int spread=(int)(((unsigned)y*317u)%23);
    if(absval(dx+spread-11)<38-h/2&&((y*31)%7<3))
      return cool?rgb(95,244-h*3,234):rgb(255-h*2,156-h*2,98+h*2);
    if(y%4==1&&((x/14+y*7)%5==0))return cool?0x2bd7:0x9213;
    return cool?rgb(8,99-2*h,146-2*h):rgb(72-h,46-h,128-2*h);
  }
  int jag=(x*7/11)%5;
  int ridge=x<120?absval(x-27):absval(x-204);
  if(y>=98+ridge*2/5+jag)return rgb(10,15,43);
  if(y>=80+ridge/2+jag)return cool?0x1271:0x5011;
  if(y>=93+absval(x-145)/3+jag)return cool?0x23b5:0x81b3;
  if(d<44*44&&(y<99||y%8>=1+(y-99)/9))
    return cool?rgb(212-y,255,236):rgb(255,255-(y-57)*2,170-(y-57)*2);
  if(y<78&&((hash>>24)==0||((x==57||x==189)&&y>=34&&y<=40)||
      (y==37&&(absval(x-57)<3||absval(x-189)<3))))return 0xffff;
  if(y<56)return cool?rgb(6,18+y,52+y):rgb(22+y,12+y/2,57+y);
  int h=y-56;
  return cool?rgb(6+h,74+2*h,108+h):rgb(78+2*h,40+h,113+h/2);
}
void launch(void){
  OUT=SCK|CS;ENABLE=SCK|MOSI|CS|DC;
#ifdef C3
  PRINT("PINLAB_SETUP chip=ESP32-C3\n");
#else
  PRINT("PINLAB_SETUP chip=ESP32-S3\n");
#endif
  unsigned cool=INPUT&2;
  if(cool){PRINT("ICE\n");}else{PRINT("SUN\n");}
  OUT=SCK;HOLD();
  cmd(0x01);cmd(0x11);cmd(0x3a);byte(0x55);cmd(0x29);
  PRINT("PINLAB_TICK 1\n");
  area(0,0,240,240);
  for(int y=0;y<240;y++){
    for(int x=0;x<240;x++)word(scene(x,y,cool));
    if(y==119){PRINT("PINLAB_TICK 2\n");}
  }
  OUT=SCK|CS;HOLD();
  PRINT("PINLAB_TICK 3\n");
  for(;;){}
}
