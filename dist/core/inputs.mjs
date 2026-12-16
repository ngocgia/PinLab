// A virtual input is separate from wiring and from state inside the running sketch.
export const ranges = {
  temperatureC:{min:-40,max:80,default:25},
  humidity:{min:0,max:100,default:60}
}
const defaults={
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
      if(!Number.isFinite(value)||value<min||value>max)throw Error('Giá trị cảm biến ngoài khoảng cho phép.')
    }else if(key==='address'){
      if(value!==-1&&(!Number.isInteger(value)||value<8||value>119))throw Error('Địa chỉ I2C ảo không hợp lệ.')
    }else if(typeof value!=='boolean')throw Error('Công tắc chỉ nhận trạng thái bật hoặc tắt.')
  }
}
export function applyInput(inputs,id,values){
  validateInput(inputs,id,values)
  Object.assign(inputs.get(id),values)
}
