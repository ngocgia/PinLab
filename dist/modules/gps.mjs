export const gps={
  title:'GPS NEO-6M',subtitle:'Waveshare · UART1 · NMEA',badge:'UART1',icon:'gps',
  voltage:3.3,pins:{GND:'GND',VCC:'3V3',TXD:'none',RXD:'none'},resources:{UART1:1},
  params:{baud:9600},options:{baud:{label:'Tốc độ UART1',choices:[9600,4800,19200,38400,57600,115200].map(n=>[n,n+' baud'])}},
  docs:'https://www.waveshare.com/uart-gps-neo-6m.htm',
  note:'Tham chiếu Waveshare UART GPS NEO-6M, 9600 baud mặc định. TXD của GPS vào RX1, RXD vào TX1. Đối chiếu nguồn và mức logic của bo chuyển, đặc biệt bản GY-GPS6MV2.',
  libraries:['mikalhart/TinyGPSPlus@1.1.0'],
  emit({includes,globals,start,loop},m,n){
    includes.add('TinyGPSPlus')
    globals.push(`TinyGPSPlus ${n};`)
    start.push('// TXD cua GPS -> RX1, RXD cua GPS <- TX1',
      `Serial1.begin(${m.params.baud}, SERIAL_8N1, ${n}_TXD, ${n}_RXD);`)
    loop.push(`while (Serial1.available()) ${n}.encode(Serial1.read());`,
      `if (${n}.location.isUpdated() && ${n}.location.isValid()) {`,
      `  Serial.printf("GPS %.6f, %.6f\\n", ${n}.location.lat(), ${n}.location.lng());`,
      '}')
  }
}
