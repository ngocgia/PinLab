const onboard={pins:{},voltage:3.3,badge:'Tích hợp',internal:true}
export const wifi={
  ...onboard,title:'Wi-Fi',subtitle:'Tích hợp · Chế độ trạm STA',icon:'wifi',resources:{WiFi:1},
  params:{retry:15},options:{retry:{label:'Thời gian chờ',choices:[10,15,30,60].map(n=>[n,n+' giây'])}},
  docs:'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/wifi.html',
  note:'Dùng Wi-Fi tích hợp, không cần GPIO. Chỉ điền thông tin mạng trong bản mã riêng trên máy. Mặc định để trống và bỏ qua kết nối.',
  emit({includes,globals,start,loop},m,n){
    includes.add('WiFi')
    globals.push('// Set locally. Do not share credentials in source control or project JSON.',
      `const char ${n}_ssid[] = "";`,`const char ${n}_password[] = "";`,
      `uint32_t ${n}_since = 0;`,`bool ${n}_waiting = false;`)
    start.push(`if (${n}_ssid[0]) {`,'  WiFi.persistent(false);','  WiFi.mode(WIFI_STA);',
      `  WiFi.begin(${n}_ssid, ${n}_password);`,
      `  ${n}_since = millis(); ${n}_waiting = true;`,
      '} else Serial.println("Wi-Fi: set SSID locally");')
    loop.push(`if (${n}_waiting) {`,
      `  if (WiFi.status() == WL_CONNECTED) { Serial.println("Wi-Fi OK"); ${n}_waiting = false; }`,
      `  else if (millis() - ${n}_since >= ${m.params.retry}000UL) {`,
      `    WiFi.disconnect(); Serial.println("Wi-Fi timeout"); ${n}_waiting = false;`,'  }','}')
  }
}
export const ble={
  ...onboard,title:'Bluetooth LE',subtitle:'BLE · GATT chỉ đọc',icon:'bluetooth',resources:{BLE:1},
  params:{advertise:0},options:{advertise:{label:'Quảng bá BLE trên bo',choices:[[0,'Tắt khi khởi động'],[1,'Bật khi khởi động']]}},
  docs:'https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ble.html',
  note:'Không cần GPIO. Mã tạo dịch vụ GATT thử nghiệm và đặc tính chỉ đọc. Nếu bật quảng bá, thiết bị lân cận có thể thấy tên PinLab và đọc giá trị mẫu.',
  emit({includes,start},m){
    for(const h of ['BLEDevice','BLEServer','BLEUtils'])includes.add(h)
    start.push('BLEDevice::init("PinLab");','{',
      '  const char *serviceId = "d765430c-4c7e-4f38-9c07-344d19085b92";',
      '  BLEServer *server = BLEDevice::createServer();',
      '  BLEService *service = server->createService(serviceId);',
      '  BLECharacteristic *value = service->createCharacteristic("91b82795-44af-4f2d-b471-33d324cc1f69", BLECharacteristic::PROPERTY_READ);',
      '  value->setValue("PinLab");','  service->start();',
      '  BLEDevice::getAdvertising()->addServiceUUID(serviceId);',
      `  ${m.params.advertise?'':'// '}BLEDevice::startAdvertising();`,'}')
  }
}
