import test from 'node:test'
import assert from 'node:assert/strict'
import {extensions} from '../dist/modules/index.mjs'
import {kit,fieldKit,audioKit,radioKit} from '../dist/core/examples.mjs'
import {isSimulatable} from '../dist/core/catalog.mjs'
import {addModule,removeModule,readProject,exportJSON,endpoints,modulePins,setPin,changeBoard,fromLegacy} from '../dist/core/project.mjs'
import {preset} from '../dist/core/boards.mjs'
import {validate,blocking,suggestPins} from '../dist/core/validate.mjs'
import {generate} from '../dist/core/generate.mjs'
import {archive} from '../dist/core/archive.mjs'
import {layout,wiring} from '../dist/ui/wiring.mjs'
import {firmwareSummary} from '../dist/ui/firmware.mjs'
import {simulateProject} from '../dist/runtime.mjs'

function expectIssue(p,code){
  assert(validate(p).some(i=>i.code===code),code)
  assert.equal(generate(p).ino,'')
  assert.equal(generate(p).ini,'')
}
for(const [type,def] of Object.entries(extensions)){
  test(type+' · chọn, kiểm tra, lưu, xuất và mở lại trên S3 và C3',async()=>{
    assert(def.docs.startsWith('https://'))
    for(const board of ['s3','c3']){
      const p=kit(board,'Test',[type])
      layout(p)
      const [m]=p.modules
      assert.deepEqual(readProject(exportJSON(p)),p)
      const {ino,cpp,ini,issues}=generate(p)
      assert(!blocking(issues))
      assert.equal(ino,cpp)
      assert.equal(isSimulatable(p),def.simulation)
      if(def.simulation)assert.doesNotThrow(()=>simulateProject(ino,p,()=>{}).next())
      else assert.throws(()=>simulateProject(ino,p,()=>{}).next(),/chỉ hỗ trợ/)
      assert.match(ino,/void setup\(\)/)
      assert.match(ino,/void loop\(\)/)
      assert.doesNotMatch(ino,/undefined|NaN/)
      assert.equal(ino.match(/Serial\.begin/g)?.length,1)
      assert.match(ini,board==='s3'?/esp32-s3-devkitc-1/:/esp32-c3-devkitm-1/)
      for(const lib of def.libraries||[])assert(ini.includes(lib))
      const zip=await archive(ino,ini).text()
      assert(zip.includes(ino)&&zip.includes(ini))
      const svg=wiring(p,m.id,issues)
      assert.doesNotMatch(svg,/undefined|NaN/)
      assert(svg.includes(def.title))
      m.name='<foo>'
      assert(!firmwareSummary(p).includes('<foo>'))
      assert(!generate(p).ino.includes('<foo>'))
      for(const [param,field] of Object.entries(def.options)){
        const alternate=field.choices.find(([value])=>value!==m.params[param])
        m.params[param]=alternate[0]
        assert.notEqual(generate(p).ino,ino)
        m.params[param]='999); bad(); //'
        assert.throws(()=>generate(p),/tham số/)
        m.params[param]=def.params[param]
      }
    }
  })
}
test('Phối hợp GPS, thẻ và RTC không bỏ sót dây hay khởi động lại bus',()=>{
  for(const board of ['s3','c3']){
    const p=fieldKit(board)
    const {ino}=generate(p)
    assert.equal(endpoints(p).length,8)
    assert.equal(new Set(endpoints(p).map(e=>e.value)).size,8)
    assert.match(ino,/Serial1.begin\(9600, SERIAL_8N1, pl_gps1_TXD, pl_gps1_RXD\)/)
    assert.equal(ino.match(/SPI\.begin\(/g).length,1)
    assert.equal(ino.match(/Wire\.begin\(/g).length,1)
    assert.match(ino,/pinlab_wireOK && .*\.begin\(&Wire\)/)
    assert.doesNotMatch(ino,/return;|FILE_WRITE|\.adjust\(/)
    assert.equal(validate(p).length,0)
  }
})
test('Thẻ thêm MISO trên SPI, bỏ thẻ trả lại đúng mẫu ST7789 gốc',()=>{
  const p=fromLegacy(preset()),[tft]=p.modules,original=generate(p)
  const sd=addModule(p,'microsd')
  expectIssue(p,'SPI_EXCLUSIVE')
  expectIssue(p,'UART_BUSY')
  assert(!('MISO' in modulePins(p,tft)))
  assert(Number.isInteger(modulePins(p,sd).MISO))
  setPin(p,sd,'MISO','none')
  expectIssue(p,'SPI_MISO_REQUIRED')
  p.locked=['spi0.MISO']
  removeModule(p,sd.id)
  assert.deepEqual(p.locked,[])
  assert.deepEqual(generate(p),original)
})
test('Ép tất cả CS lên cao và mount thẻ trước khi khởi tạo TFT ở cả hai thứ tự',()=>{
  for(const types of [['microsd','st7789'],['st7789','microsd']]){
    const p=kit('s3','SPI',types)
    const sd=p.modules.find(m=>m.type==='microsd')
    const tft=p.modules.find(m=>m.type==='st7789')
    tft.pins.CS=sd.pins.CS
    expectIssue(p,'PIN_CONFLICT')
    tft.pins.CS=15
    const {ino}=generate(p)
    for(const dev of [tft,sd]){
      const pos=ino.indexOf('digitalWrite(pl_'+dev.id+'_CS, HIGH)')
      assert(pos>=0&&pos<ino.indexOf('SPI.begin('))
    }
    assert(ino.indexOf('SD.begin(')<ino.indexOf('.init(240'))
    assert(ino.includes('if (pinlab_sdOK)'))
    sd.pins.CS='gnd'
    assert.throws(()=>generate(p),/chân CS/)
  }
})
test('RTC chung 0x68 bị chặn, có thể dùng với OLED địa chỉ khác',()=>{
  const p=kit('c3','RTC',['ds1307','ds3231'])
  expectIssue(p,'I2C_ADDRESS_CONFLICT')
  removeModule(p,p.modules[1].id)
  addModule(p,'ssd1306')
  assert.equal(p.buses.length,1)
  assert.match(generate(p).ino,/isrunning/)
  assert.equal(p.modules[0].pins.VCC,'5V ngoài')
  p.modules[0].params.address=0x69
  assert.throws(()=>generate(p),/tham số/)
})
test('I2S đồng bộ tín hiệu, phân biệt hướng và chặn cấu hình lệch tần số',()=>{
  const p=audioKit(),[mic,amp]=p.modules
  setPin(p,mic,'WS',0)
  assert.equal(modulePins(p,amp).WS,0)
  assert.equal(endpoints(p).length,4)
  const {ino}=generate(p)
  assert.equal(ino.match(/i2s_driver_install/g).length,1)
  assert.match(ino,/data_in_num = pl_inmp4411_DOUT/)
  assert.match(ino,/data_out_num = pl_max98357a1_DIN/)
  assert.match(ino,/i2s_stop\(I2S_NUM_0\)/)
  amp.params.rate=48000
  expectIssue(p,'I2S_RATE')
  mic.pins.LR=9
  assert.throws(()=>generate(p),/chân LR/)
})
test('Từ chối cấp trùng các tài nguyên dùng riêng và vượt giới hạn PWM',()=>{
  for(const type of ['gps','microsd','inmp441','max98357a','wifi','ble'])
    expectIssue(kit('s3',type,[type,type]),'RESOURCE_EXHAUSTED')
  for(const [board,count] of [['c3',6],['s3',8]]){
    const p=kit(board,'PWM',Array(count).fill('sg90'))
    assert(!blocking(validate(p)))
    assert(generate(p).ino.includes('const int ch = '+(count-1)))
    addModule(p,'sg90')
    expectIssue(p,'RESOURCE_EXHAUSTED')
  }
})
test('Wi-Fi và BLE chỉ dùng mạch tích hợp, không tự chứa bí mật hoặc quảng bá',()=>{
  const p=radioKit()
  assert.deepEqual(endpoints(p),[])
  for(const m of p.modules)assert.deepEqual(modulePins(p,m),{})
  const {ino,ini}=generate(p)
  assert.match(ino,/_password\[\] = ""/)
  assert.doesNotMatch(ino,/^\s*BLEDevice::startAdvertising/m)
  assert.match(ini,/huge_app.csv/)
  p.modules[0].params.password='fake'
  assert.throws(()=>readProject(JSON.stringify(p)),/tham số/)
})
test('Gợi ý sửa GPIO sau chuyển bo giữ nháp và các khóa hợp lệ',()=>{
  const p=fieldKit()
  p.code={text:'// draft',baseHash:'0',source:'user'}
  p.locked=['gps1.TXD','spi0.MISO']
  assert(changeBoard(p,'c3').length>0)
  assert.deepEqual(p.locked,['spi0.MISO'])
  const fixed=suggestPins(p)
  assert.equal(fixed.project.code.text,'// draft')
  assert.equal(fixed.project.buses[0].lines.MISO,10)
  assert(!blocking(fixed.issues))
})
