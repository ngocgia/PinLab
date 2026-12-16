import {expansionInputs} from '../core/inputs.mjs'
import {icon} from '../icons.mjs'
import {extensions} from '../modules/index.mjs'
import {esc} from './common.mjs'

const check=(key,label,checked=false)=>'<label class="fault"><input type="checkbox" data-field="'+key+'" '+(checked?'checked':'')+'>'+label+'</label>'
const number=(key,label,value,min,max,step=1)=>'<label>'+label+'<input type="number" data-field="'+key+'" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
const slider=(key,label,max,unit,value=0,min=0)=>'<label class="sensorValue">'+label+'<output>'+value+unit+'</output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'" data-unit="'+unit+'" data-field="'+key+'"></label>'
const clock=()=>'<label>Giờ đầu lượt · UTC<input type="datetime-local" step="1" min="2000-01-01T00:00:00" max="2099-12-31T23:59:59" value="2028-02-28T23:59:58" data-field="epoch"></label>'+check('lost','Mất trạng thái')+check('offline','Ngắt I2C')
const audio=()=>check('tone','Thử sóng 1 kHz')
const controls={
  gps:v=>check('fix','Có định vị',true)+check('corrupt','Sai checksum')+
    '<div class="simCoords">'+number('latitude','Vĩ độ',v.latitude,-90,90,'any')+number('longitude','Kinh độ',v.longitude,-180,180,'any')+'</div>',
  ds3231:clock,ds1307:clock,
  microsd:v=>number('capacity','Dung lượng (KiB)',v.capacity,1,65536)+check('removed','Tháo thẻ')+'<small>Thẻ mới mỗi lượt · Ghi tối đa 64 KiB. Chạy lại để gắn thẻ.</small>',
  sg90:()=>slider('angle','Góc thử',180,'°',-1,-1)+'<small>−1 dùng mã. Góc quy ước 1–2 ms, không đo vị trí thực.</small>',
  a4988:()=>slider('stepRate','Xung thử',100,' Hz')+check('reverse','Đảo chiều thử')+'<small>0 Hz chỉ đếm xung từ mã. Xung thử độc lập với EN.</small>',
  inmp441:v=>audio()+slider('level','Mức vào',100,'%',v.level),
  max98357a:v=>audio()+slider('level','Mức ra',100,'%',v.level),
  wifi:()=>check('demo','Thử kết nối ảo')+check('denied','Từ chối')+check('offline','Mất mạng')+'<small>Bỏ chọn rồi chọn lại để thử lại. Không cần mật khẩu.</small>',
  ble:()=>check('advertise','Thử quảng bá')+check('client','Máy khách đọc GATT')+'<small>Chỉ đọc giá trị mẫu trong phiên ảo.</small>'
}
export function peripheralCard(m,name){
  const d=extensions[m.type],v=expansionInputs[m.type]
  if(!v||!d||!controls[m.type])return ''
  const meta=m.params.rate?m.params.rate+' Hz':m.params.baud?m.params.baud+' baud':d.badge||'0x68'
  return '<section class="deviceCard virtual"><h3>'+icon(d.icon,17)+'<span>'+esc(name)+'</span><small>'+meta+'</small></h3>'+
    '<div class="deviceValue"><strong>Chờ chạy</strong><meter min="0" max="100" hidden></meter></div>'+
    controls[m.type](v)+'</section>'
}
export function bindVirtual(node,id,change){
  for(const el of node.querySelectorAll('[data-field]')){
    const callback=()=>{
      if(!el.checkValidity()){el.reportValidity();return}
      const value=el.type==='checkbox'?el.checked:el.valueAsNumber
      if(el.type==='range')el.previousElementSibling.textContent=value+el.dataset.unit
      change(id,el.dataset.field,value)
    }
    if(el.type==='range')el.oninput=callback
    else el.onchange=callback
    if(['number','datetime-local'].includes(el.type))el.required=true
  }
}
export function showDevice(node,text,percent=-1){
  const field=node?.querySelector('.deviceValue')
  if(!field)return
  field.firstElementChild.textContent=text
  const meter=field.lastElementChild
  meter.hidden=percent<0;meter.value=percent
}
export function extraSamples(p,base,samples){
  if(p.modules.some(m=>m.type==='microsd'))samples.set('log',['Ghi và đọc thẻ ảo',()=>base.replace('\nvoid loop() {','\nvoid loop() {\n  static bool tried = false;\n  if (!tried) {\n    tried = true;\n    // Writes /pinlab-demo.txt if flashed to real hardware.\n    File outFile = SD.open("/pinlab-demo.txt", FILE_APPEND);\n    outFile.println("PinLab");\n    outFile.close();\n    File inFile = SD.open("/pinlab-demo.txt", FILE_READ);\n    Serial.println(inFile.readString());\n    inFile.close();\n  }')])
  if(p.modules.some(m=>m.type==='wifi'))samples.set('station',['Thử SSID giả PinLab',()=>base.replace('_ssid[] = "";','_ssid[] = "PinLab-Demo";')])
}
