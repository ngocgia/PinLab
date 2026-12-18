export const microsd={
  title:'Thẻ microSD',subtitle:'SPI · CS riêng · Có MISO',badge:'SPI',icon:'sd',
  bus:'spi',labels:{SCL:'SCK',SDA:'MOSI'},voltage:3.3,requiresMiso:true,resources:{SD:1},
  pins:{GND:'GND',VCC:'3V3',CS:'none'},params:{mhz:4},
  options:{mhz:{label:'Tốc độ SPI tối đa',choices:[1,2,4,8].map(n=>[n,n+' MHz'])}},
  docs:'https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/sdspi_share.html',
  note:'Chỉ dùng khe thẻ có nguồn và logic 3,3 V phù hợp. DI là MOSI, DO là MISO. Kiểm tra điện trở kéo lên, khả năng nhả MISO và dòng nguồn. Tách CS với TFT. Mẫu chỉ đọc dung lượng, không định dạng thẻ.',
  emit({includes,init,afterSPI},m,n){
    includes.add('SD')
    init.push(`pinMode(${n}_CS, OUTPUT);`,`digitalWrite(${n}_CS, HIGH);`)
    // Select the card before any other SPI traffic. Never format or write as a side effect.
    afterSPI.push(`const bool pinlab_sdOK = SD.begin(${n}_CS, SPI, ${m.params.mhz}000000UL);`,'if (pinlab_sdOK) {',
      '  Serial.printf("microSD %llu MiB\\n", (unsigned long long)(SD.cardSize() / 1048576ULL));',
      '} else { Serial.println("microSD error"); }')
  }
}
