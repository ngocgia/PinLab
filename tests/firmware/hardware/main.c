// RAM test for ESP-EMU only. No pad mux, power-up sequence, or board support.
#define REG(offset) (*(volatile unsigned *)(0x60004000u + (offset)))
#define SCK (1u<<6)
#define MOSI (1u<<7)
#define CS (1u<<10)
#define DC (1u<<4)
#define SCL (1u<<5)
#define SDA (1u<<1)
#define SPI (SCK|MOSI|CS|DC)
static inline __attribute__((always_inline)) void pause_edge(void){
  for(volatile unsigned i=0;i<17000;i++){}
}
#define STEP(out,drive) do{REG(4)=(out); REG(0x20)=(drive); pause_edge();}while(0)
#define PRINT(str) do{const char *s=(str); while(*s)*uart=*s++;}while(0)
void launch(void){
  volatile unsigned *uart=(volatile unsigned *)0x60000000;
  STEP(CS|SCK,SPI);
#ifdef C3
  PRINT("PINLAB_SETUP chip=ESP32-C3\n");
#else
  PRINT("PINLAB_SETUP chip=ESP32-S3\n");
#endif
  PRINT("PINLAB_TICK 1\n");
  STEP(CS|SCK,SPI);
  STEP(SCK,SPI);
  // ST7789 COLMOD command, RGB565 parameter. Change data with SCK low.
  for(unsigned bit=0;bit<16;bit++){
    unsigned d=(bit>=8?DC:0)|((0x3a55u&(0x8000u>>bit))?MOSI:0);
    STEP(d,SPI);
    STEP(d|SCK,SPI);
  }
  STEP(CS|SCK|DC|MOSI,SPI);
  PRINT("PINLAB_TICK 2\n");
  // Open drain master. Release each line by clearing its output enable.
  STEP(CS|SCK,SPI);
  STEP(CS|SCK,SPI|SDA);
  for(unsigned bit=0;bit<9;bit++){
    unsigned low=bit==8||(0x78u&(0x80u>>bit))?0:SDA;
    STEP(CS|SCK,SPI|SCL|low);
    STEP(CS|SCK,SPI|low);
  }
  STEP(CS|SCK,SPI|SCL|SDA);
  STEP(CS|SCK,SPI|SDA);
  STEP(CS|SCK,SPI);
  PRINT("PINLAB_TICK 3\n");
  for(;;){}
}
