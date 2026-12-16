import {extensions} from '../modules/index.mjs'
import {symbol} from '../core/generate.mjs'
import {problem} from '../language.mjs'

// Translate only complete known setup blocks. Unsupported edits are left for the parser,
// never silently skipped. Keep source line numbers, including both PWM core branches.
export function adaptHardware(text,p){
  if(text.length>170000)problem(1,'Mã vượt giới hạn mô phỏng.')
  if(!p.modules.some(m=>extensions[m.type]))return text
  let code=text.replace(/\r\n?/g,'\n')
  const once=new Set()
  for(const m of p.modules){
    if(!['ble','inmp441','max98357a','sg90'].includes(m.type))continue
    const start=[]
    extensions[m.type].emit({start,includes:new Set(),once,project:p,symbol,globals:[],indexOfType:o=>p.modules.filter(a=>a.type===o.type).indexOf(o)},m,symbol(m))
    if(!start.length)continue
    if(m.type==='sg90'){
      const block=start.slice(start.findIndex(s=>s.startsWith('#if')),start.indexOf('#endif')+1)
      const kept=block.slice(1,block.indexOf('#else'))
      code=code.replace(block.map(s=>'  '+s).join('\n'),()=>'\n'+kept.join('\n')+'\n'.repeat(block.length-kept.length-1))
    }else{
      const action=m.type==='ble'?'pinlab_ble('+m.params.advertise+');':'pinlab_i2sReady = pinlab_audio('+m.params.rate+');'
      const block=start.map(s=>'  '+s).join('\n')
      if(code.includes(block))code=code.replace(block,()=>action+'\n'.repeat(start.length-1))
      else if(code.includes(m.type==='ble'?'BLEDevice::init(':'i2s_config_t cfg')){
        const at=code.indexOf(m.type==='ble'?'BLEDevice::init(':'i2s_config_t cfg')
        problem(code.slice(0,at).split('\n').length,'Khối cấu hình '+(m.type==='ble'?'BLE':'I2S')+' khác mẫu đã kiểm tra. Chọn Mã từ sơ đồ hoặc chỉnh trong phần cấu hình.')
      }
    }
  }
  return code
}
