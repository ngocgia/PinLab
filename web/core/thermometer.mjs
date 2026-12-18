// Portable sketch fragments. The alarm is driven by the sketch, never by the interface.
export function addThermometer({globals,loop,sensors,outputs,buttons,displays}){
  globals.push(
    'constexpr float LIMIT_C = 30.0;',
    'uint32_t lastRead = 0;',
    'float tempC = NAN, humidity = NAN;',
    'bool firstRead = true, muted = false, wasPressed = false;')
  const sensor=sensors[0]
  loop.push(
    'bool refresh = firstRead || (millis() - lastRead >= 2000UL);',
    'if (refresh) {',
    '  firstRead = false;',
    '  lastRead = millis();',
    `  tempC = ${sensor}.readTemperature();`,
    `  humidity = ${sensor}.readHumidity();`,
    '  if (isnan(tempC) || isnan(humidity)) Serial.println("DHT22 ERROR");',
    '  else Serial.printf("DHT22 %.1f C   %.1f %%\\n", tempC, humidity);')
  for(const other of sensors.slice(1)){
    loop.push(`  Serial.printf("${other} %.1f C   %.1f %%\\n", ${other}.readTemperature(), ${other}.readHumidity());`)
  }
  loop.push(
    '}',
    'const bool valid = !isnan(tempC) && !isnan(humidity);',
    'const bool hot = valid && tempC >= LIMIT_C;',
    'if (!hot) muted = false;',
    'const bool pressed = '+(buttons.map(n=>n+'_pressed').join(' || ')||'false')+';',
    'if (hot && pressed && !wasPressed) {',
    '  muted = true;',
    '  refresh = true;',
    '  Serial.println("MUTE");',
    '}',
    'wasPressed = pressed;')
  for(const out of outputs)loop.push(`digitalWrite(${out}, hot && !muted ? HIGH : LOW);`)
  // setup() may return before initializing a screen. Keep the sensor and alarm independent.
  for(const {name,oled,height} of displays){
    globals.push(`bool ${name}_ready = false;`)
    loop.push(`if (refresh && ${name}_ready) {`)
    const scale=oled?1:3, y=oled?(height===32?2:10):48
    const write=call=>loop.push('  '+name+'.'+call+';')
    write(oled?'clearDisplay()':'fillScreen(ST77XX_BLACK)')
    write('setCursor(6, '+y+')')
    write('setTextSize('+scale+')')
    if(!oled)write('setTextColor(!valid || hot ? ST77XX_RED : ST77XX_CYAN)')
    loop.push('  if (valid) {',
      `    ${name}.print(tempC, 1); ${name}.print(" C");`,
      `    ${name}.setCursor(6, ${y+(oled?10:40)});`,
      `    ${name}.print(humidity, 1); ${name}.print(" %");`,
      '  }')
    write('setCursor(6, '+(y+(oled?20:92))+')')
    write('print(!valid ? "DHT ERROR" : hot ? (muted ? "HOT / MUTE" : "HOT") : "OK")')
    if(oled)write('display()')
    loop.push('}')
  }
  loop.push('delay(40);')
}
