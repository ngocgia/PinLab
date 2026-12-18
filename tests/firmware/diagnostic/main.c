// Emulator-only UART0 diagnostic. No bootloader, no SDK, no hardware upload.
void launch(void){
#ifdef C3
  const char *p = "PINLAB_SETUP chip=ESP32-C3\n";
#else
  const char *p = "PINLAB_SETUP chip=ESP32-S3\n";
#endif
  volatile unsigned *uart=(volatile unsigned *)0x60000000;
  while(*p) *uart=*p++;
  for(unsigned n=1;n<=9;n++){
    const char *s="PINLAB_TICK ";
    while(*s) *uart=*s++;
    *uart='0'+n;
    *uart='\n';
    for(volatile unsigned i=0;i<450000;i++){}
  }
  for(;;){}
}
