// The same bounded description is used in the library, project snapshots and the Worker.
// Never accept HTML, expressions, firmware templates or JavaScript from JSON.
export const modes={in:'ESP32 đọc',pullup:'Đọc · kéo lên',out:'ESP32 xuất · LOW',high:'ESP32 xuất · HIGH'}
export const buses={gpio:'GPIO',i2c:'I2C',spi:'SPI',uart:'UART1'}
export const powers={'3V3':'3V3 trên bo',external:'Nguồn ngoài',passive:'Thụ động · chỉ GND'}
export const baudRates=[4800,9600,19200,38400,57600,115200]
const valid=(ok,why)=>{if(!ok)throw Error(why)}
function exact(o,keys){
  valid(o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),'Sai cấu trúc hoặc có trường chưa hỗ trợ.')
}
const line=(s,len)=>typeof s==='string'&&s.trim()&&s.length<=len&&!/[\x00-\x1f\x7f<>\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(s)
export function definition(d){
  exact(d,['name','bus','power','address','baud','miso','signals','source','note'])
  valid(line(d.name,42),'Nhập tên module từ 1 đến 42 ký tự.')
  valid(typeof d.bus==='string'&&Object.hasOwn(buses,d.bus),'Cần chọn giao tiếp.')
  valid(typeof d.power==='string'&&Object.hasOwn(powers,d.power),'Chọn cách cấp nguồn đã đối chiếu.')
  valid(line(d.source,320),'Ghi nguồn đối chiếu, ví dụ tên tài liệu và số trang.')
  valid(d.note===''||line(d.note,280),'Ghi chú tối đa 280 ký tự trên một dòng.')
  valid(d.bus==='i2c'?Number.isInteger(d.address)&&d.address>=8&&d.address<=119:d.address===null,'Địa chỉ I2C 7 bit phải từ 0x08 đến 0x77.')
  valid(d.bus==='uart'?baudRates.includes(d.baud):d.baud===null,'Kiểm tra tốc độ UART1.')
  valid(typeof d.miso==='boolean'&&(!d.miso||d.bus==='spi'),'Chỉ SPI có lựa chọn MISO.')
  valid(Array.isArray(d.signals)&&d.signals.length<=6&&(d.signals.length||d.bus!=='gpio'),'GPIO cần ít nhất một tín hiệu. Tối đa 6 chân riêng.')
  const used=new Set(['GND','VCC','VDD','VIN','3V3','5V',...({gpio:[],i2c:['SDA','SCL','ADDR'],spi:['SCK','MOSI','CS','MISO'],uart:['TXD','RXD','TX','RX']})[d.bus]])
  const signals=d.signals.map(s=>{
    exact(s,['label','mode'])
    valid(typeof s.label==='string'&&/^[A-Z][A-Z0-9_]{0,7}$/.test(s.label)&&!used.has(s.label),'Nhãn chân phải duy nhất, bắt đầu bằng chữ, tối đa 8 ký tự A–Z, 0–9, _. Không lặp chân nguồn hoặc bus.')
    valid(typeof s.mode==='string'&&Object.hasOwn(modes,s.mode),'Kiểm tra hướng tín hiệu nhìn từ ESP32.')
    used.add(s.label)
    return {label:s.label,mode:s.mode}
  })
  return {name:d.name.trim(),bus:d.bus,power:d.power,address:d.address,baud:d.baud,miso:d.miso,signals,source:d.source.trim(),note:d.note.trim()}
}
// A stable lookup key, never a trust boundary. The full canonical definition is also checked.
export function typeKey(d){
  const s=JSON.stringify(definition(d))
  let a=2166136261,b=5381
  for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b,33)^s.charCodeAt(i)}
  return 'user'+[a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('')
}
export function makeProfile(raw){
  const spec=definition(raw),pins={GND:'GND'},labels={},params={}
  if(spec.power!=='passive')pins.VCC=spec.power==='external'?'Nguồn rời':'3V3'
  if(spec.bus==='spi'){pins.CS='none';labels.SCL='SCK';labels.SDA='MOSI'}
  if(spec.bus==='uart'){pins.TXD='none';pins.RXD='none'}
  if(spec.bus==='i2c')params.address=spec.address
  spec.signals.forEach(({label},i)=>{pins['P'+i]='none';labels['P'+i]=label})
  const direction=spec.signals.map(s=>s.label+' · '+modes[s.mode]).join(', ')
  const bus=['spi','i2c'].includes(spec.bus)?spec.bus:null
  const badge=spec.bus==='i2c'?'0x'+spec.address.toString(16).toUpperCase():buses[spec.bus]
  return {spec,title:spec.name,bus,badge,subtitle:'Cá nhân · '+buses[spec.bus]+' · '+(direction||badge),pins,params,labels,
    icon:'chip',voltage:3.3,options:{},requiresMiso:spec.miso,simulation:false,
    resources:spec.bus==='uart'?{UART1:1}:{},
    note:[direction,spec.bus==='uart'?'TXD vào RX1, RXD vào TX1 · '+spec.baud+' baud':'',spec.note,'Nguồn đối chiếu do bạn cung cấp · '+spec.source].filter(Boolean).join('. '),
    warning:'Hồ sơ cá nhân. Kiểm tra nguồn, chiều tín hiệu và mức logic 3,3 V. Mã mẫu chỉ khởi tạo giao tiếp, chưa có driver riêng.',
    emit({init,start,globals},m,n){
      if(spec.bus==='spi')init.push('pinMode('+n+'_CS, OUTPUT);','digitalWrite('+n+'_CS, HIGH);')
      if(spec.bus==='i2c')globals.push('constexpr uint8_t '+n+'_ADDR = 0x'+spec.address.toString(16)+';')
      if(spec.bus==='uart')start.push('Serial1.begin('+spec.baud+', SERIAL_8N1, '+n+'_TXD, '+n+'_RXD);')
      spec.signals.forEach(({label,mode})=>{
        const key=n+'_'+label
        const out=mode==='out'||mode==='high'
        init.push('pinMode('+key+', '+(out?'OUTPUT':mode==='pullup'?'INPUT_PULLUP':'INPUT')+');')
        if(out)init.push('digitalWrite('+key+', '+(mode==='high'?'HIGH':'LOW')+');')
      })
    }}
}
export function encodeLibrary(items){
  return JSON.stringify({format:'pinlab.modules',version:1,modules:checked(items)},null,2)
}
function checked(items){
  valid(Array.isArray(items)&&items.length<=64,'Tối đa 64 hồ sơ trong thư viện.')
  const rows=items.map(definition)
  valid(new Set(rows.map(d=>d.name.toLowerCase())).size===rows.length,'Tên module đã tồn tại. Hãy đặt tên khác.')
  return rows
}
export function parseLibrary(text){
  valid(typeof text==='string'&&text.length<=256*1024,'Tệp thư viện quá lớn.')
  let obj
  try{obj=JSON.parse(text)}catch{throw Error('Không đọc được JSON thư viện.')}
  exact(obj,['format','version','modules'])
  valid(obj.format==='pinlab.modules'&&obj.version===1,'Cần tệp thư viện PinLab phiên bản 1.')
  return checked(obj.modules)
}
export const libraryKey='PinLab:library:1'
export function localShelf(storage){
  let saved=storage.getItem(libraryKey)
  const read=()=>saved===null?[]:parseLibrary(saved)
  return {read,write(items){
    const next=encodeLibrary(items)
    valid(storage.getItem(libraryKey)===saved,'Thư viện đã đổi ở thẻ khác. Mở lại thư viện trước khi lưu.')
    storage.setItem(libraryKey,next)
    saved=next
    return read()
  }}
}
