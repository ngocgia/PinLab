const rtc={
  bus:'i2c',voltage:3.3,params:{address:0x68},icon:'clock',
  libraries:['adafruit/RTClib@2.1.4','adafruit/Adafruit BusIO'],
  emit({includes,globals,start,loop},m,n){
    const ds=m.type==='ds3231'
    includes.add('RTClib')
    globals.push(`RTC_${ds?'DS3231':'DS1307'} ${n};`,`bool ${n}_ready = false;`,`uint32_t ${n}_last = 0;`)
    start.push(`${n}_ready = pinlab_wireOK && ${n}.begin(&Wire);`,
      `if (!${n}_ready) Serial.println("RTC missing");`,
      `else if (${ds?n+'.lostPower()':'!'+n+'.isrunning()'}) {`,
      '  Serial.println("RTC invalid: set time first");',
      `  ${n}_ready = false;`,'}')
    loop.push(`if (${n}_ready && millis() - ${n}_last >= 1000UL) {`,
      `  ${n}_last = millis();`,`  DateTime t = ${n}.now();`,
      '  Serial.printf("RTC %04d-%02d-%02d %02d:%02d:%02d\\n", t.year(), t.month(), t.day(), t.hour(), t.minute(), t.second());','}')
  }
}
export const ds3231={...rtc,title:'RTC DS3231',subtitle:'Đồng hồ I2C · 0x68 · 3,3 V',
  pins:{GND:'GND',VCC:'3V3'},docs:'https://learn.adafruit.com/adafruit-ds3231-precision-rtc-breakout/pinouts',
  note:'Địa chỉ cố định 0x68. Chỉ dùng module có nguồn và điện trở kéo lên 3,3 V. Kiểm tra mạch sạc và pin dự phòng theo phiên bản. Mẫu đọc giờ, không ghi đè đồng hồ.'}
export const ds1307={...rtc,title:'RTC DS1307',subtitle:'I2C · 0x68 · Cần chuyển mức',
  pins:{GND:'GND',VCC:'5V ngoài'},requiresDriver:true,hasDriver:true,
  docs:'https://www.analog.com/en/products/ds1307.html',
  note:'Hồ sơ bắt buộc có mạch chuyển mức I2C hai chiều 3,3 ↔ 5 V. Sơ đồ hiển thị phía ESP32. DS1307 dùng nguồn 5 V riêng, chung GND. Không nối điện trở kéo 5 V vào GPIO. Kiểm tra VBAT theo module.',
  warning:'Đặt bộ chuyển mức hai chiều trên cả SDA và SCL. Cấp 5 V riêng ở phía DS1307. Không đưa mức 5 V vào ESP32.'}
