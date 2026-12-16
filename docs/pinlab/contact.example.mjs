// Example only. Copy to dist/modules/contact.mjs, then register it in index.mjs.
export const contact={
  title:'Tiếp điểm khô',subtitle:'GPIO · Kéo lên nội bộ',badge:'GPIO',icon:'button',
  voltage:3.3,pins:{GND:'GND',IN:'none'},
  params:{period:200},options:{period:{label:'Chu kỳ đọc',choices:[[200,'200 ms'],[500,'500 ms']]}},
  docs:'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html',
  note:'Chỉ dùng tiếp điểm thụ động giữa IN và GND. Không cấp điện áp ngoài.',
  emit({globals,init,loop},m,n){
    globals.push(`uint32_t ${n}_last = 0;`)
    init.push(`pinMode(${n}_IN, INPUT_PULLUP);`)
    loop.push(`if (millis() - ${n}_last >= ${m.params.period}UL) {`,
      `  ${n}_last = millis();`,
      `  Serial.println(digitalRead(${n}_IN) == LOW ? "CLOSED" : "OPEN");`,
      '}')
  }
}
