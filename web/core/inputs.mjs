// A virtual input is separate from wiring and from state inside the running sketch.
export const ranges = {
  temperatureC:{min:-40,max:80,default:25},
  humidity:{min:0,max:100,default:60}
}
const rtc={epoch:Date.UTC(2028,1,28,23,59,58),offline:false,lost:false}
Object.assign(ranges,{
  epoch:{min:Date.UTC(2000,0,1),max:Date.UTC(2100,0,1)-1000},
  latitude:{min:-90,max:90},longitude:{min:-180,max:180},
  capacity:{min:1,max:65536},angle:{min:-1,max:180},level:{min:0,max:100},
  stepRate:{min:0,max:100}
})
export const expansionInputs={
  gps:{latitude:10.75,longitude:106.7,fix:true,corrupt:false},
  ds3231:rtc,ds1307:rtc,microsd:{removed:false,capacity:4096},
  sg90:{angle:-1},a4988:{stepRate:0,reverse:false},
  inmp441:{tone:false,level:60},max98357a:{tone:false,level:35},
  wifi:{demo:false,denied:false,offline:false},ble:{advertise:false,client:false}
}
const defaults={
  ...expansionInputs,
  dht22:{temperatureC:25,humidity:60,offline:false},
  button:{pressed:false},
  'i2c-scan':{address:-1}
}
export function defaultInputs(project){
  const inputs=new Map()
  for(const m of project.modules){
    if(Object.hasOwn(defaults,m.type))inputs.set(m.id,{...defaults[m.type]})
  }
  return inputs
}
export function validateInput(inputs,id,values){
  const fields=inputs.get(id)
  if(!fields)throw Error('Đích đầu vào không tồn tại hoặc không thể điều chỉnh.')
  if(!values||typeof values!=='object'||Array.isArray(values)||!Object.keys(values).length)throw Error('Thiếu dữ liệu đầu vào.')
  for(const [key,value] of Object.entries(values)){
    if(!Object.hasOwn(fields,key))throw Error('Thuộc tính đầu vào không hỗ trợ.')
    if(Object.hasOwn(ranges,key)){
      const {min,max}=ranges[key]
      if(!Number.isFinite(value)||value<min||value>max||(!['latitude','longitude','temperatureC','humidity'].includes(key)&&!Number.isInteger(value)))throw Error('Giá trị cảm biến ngoài khoảng cho phép.')
    }else if(key==='address'){
      if(value!==-1&&(!Number.isInteger(value)||value<8||value>119))throw Error('Địa chỉ I2C ảo không hợp lệ.')
    }else if(typeof value!=='boolean')throw Error('Công tắc chỉ nhận trạng thái bật hoặc tắt.')
  }
}
export function applyInput(inputs,id,values){
  validateInput(inputs,id,values)
  Object.assign(inputs.get(id),values)
}
