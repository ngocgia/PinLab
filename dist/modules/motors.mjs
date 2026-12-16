export const sg90={
  title:'Servo SG90',subtitle:'Động cơ servo · PWM 50 Hz',badge:'PWM',icon:'motor',
  voltage:3.3,pins:{GND:'GND',VCC:'4,8V ngoài',PWM:'none'},resources:{PWM:1},
  params:{pulse:0},options:{pulse:{label:'Xung khi khởi động',choices:[[0,'Tắt PWM'],[1450,'1.450 µs'],[1500,'1.500 µs'],[1550,'1.550 µs']]}},
  docs:'https://towerpro.com.tw/product/sg90-analog/',
  note:'Tham chiếu SG90 Analog, nguồn 4,8 V riêng, chung GND. Xác minh mức logic, thêm bộ đệm phù hợp nếu cần. Mặc định tắt xung. Không suy ra góc thực từ độ rộng xung.',
  warning:'Dùng nguồn động cơ riêng đủ dòng và chung GND. Kiểm tra ngưỡng tín hiệu, tháo tải trước khi bật PWM.',
  emit({includes,globals,start,indexOfType},m,n){
    includes.add('esp_arduino_version')
    globals.push(`constexpr uint32_t ${n}_US = ${m.params.pulse};`)
    start.push(`if (${n}_US) {`,`  const uint32_t duty = (${n}_US * 16383UL + 10000UL) / 20000UL;`,
      '#if ESP_ARDUINO_VERSION_MAJOR >= 3',
      `  if (ledcAttach(${n}_PWM, 50, 14)) ledcWrite(${n}_PWM, duty);`,
      '  else Serial.println("PWM error");','#else',
      `  const int ch = ${indexOfType(m)};`,
      '  if (ledcSetup(ch, 50, 14) > 0) {',
      `    ledcAttachPin(${n}_PWM, ch);`,'    ledcWrite(ch, duty);',
      '  } else Serial.println("PWM error");','#endif','}',
      `else { pinMode(${n}_PWM, OUTPUT); digitalWrite(${n}_PWM, LOW); }`)
  }
}

export const a4988={
  title:'Driver A4988',subtitle:'Động cơ bước · STEP / DIR / EN',badge:'STEP',icon:'motor',
  voltage:3.3,labels:{VCC:'VDD'},pins:{GND:'GND',VCC:'3V3',STEP:'none',DIR:'none',EN:'none'},requiresDriver:true,hasDriver:true,
  params:{direction:0},options:{direction:{label:'Mức DIR ban đầu',choices:[[0,'LOW'],[1,'HIGH']]}},
  docs:'https://www.pololu.com/product/1182',
  note:'Pololu A4988. VCC ở đây là VDD logic 3,3 V. VMOT dùng nguồn riêng. Đối chiếu RESET, SLEEP, chân vi bước, tụ và giới hạn dòng theo driver. Mẫu giữ EN ở HIGH, không tự quay.',
  warning:'Sơ đồ chỉ mô tả phía logic. Giữ EN ở HIGH bằng điện trở kéo lên khi khởi động. Xác nhận nguồn VMOT và giới hạn dòng trước khi cho phép chạy.',
  emit({init,globals},m,n){
    init.push(`pinMode(${n}_EN, OUTPUT);`,
      `digitalWrite(${n}_EN, HIGH);`,`pinMode(${n}_STEP, OUTPUT);`,
      `digitalWrite(${n}_STEP, LOW);`,`pinMode(${n}_DIR, OUTPUT);`,
      `digitalWrite(${n}_DIR, ${m.params.direction?'HIGH':'LOW'});`)
    globals.push('// Driver disabled at startup. Check VMOT and current limit before enabling.',
      `void ${n}_pulse() {`,`  digitalWrite(${n}_STEP, HIGH);`,'  delayMicroseconds(5);',
      `  digitalWrite(${n}_STEP, LOW);`,'  delayMicroseconds(5);','}')
  }
}
