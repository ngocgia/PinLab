#include <Arduino.h>
HardwareSerial logPort(0);
uint32_t ticks = 0;
void setup() {
  logPort.begin(115200);
  logPort.printf("PINLAB_SETUP chip=%s flash=%u psram=%u\n",
                 ESP.getChipModel(), ESP.getFlashChipSize(), ESP.getPsramSize());
#ifdef BOARD_HAS_PSRAM
  auto probe = ps_malloc(4096);
  logPort.printf("PINLAB_PSRAM_4K=%d\n", probe != nullptr);
  free(probe);
#endif
}
void loop() {
  logPort.printf("PINLAB_TICK %u\n", ++ticks);
  delay(500);
}
