// Arduino-ESP32 2.0.17 / ESP-IDF 4.4.7 legacy I2S. One shared full-duplex bus.
function emit({once,project,includes,globals,start,symbol},m){
  if(once.has('audio'))return
  once.add('audio')
  const mic=project.modules.find(o=>o.type==='inmp441')
  const amp=project.modules.find(o=>o.type==='max98357a')
  const lines=project.buses.find(b=>b.kind==='i2s').lines
  includes.add('driver/i2s')
  globals.push('bool pinlab_i2sReady = false;')
  start.push('{','  i2s_config_t cfg = {};',
    `  cfg.mode = (i2s_mode_t)(I2S_MODE_MASTER${mic?' | I2S_MODE_RX':''}${amp?' | I2S_MODE_TX':''});`,
    `  cfg.sample_rate = ${m.params.rate};`,
    '  cfg.bits_per_sample = I2S_BITS_PER_SAMPLE_32BIT;',
    '  cfg.channel_format = I2S_CHANNEL_FMT_RIGHT_LEFT;',
    '  cfg.communication_format = I2S_COMM_FORMAT_STAND_I2S;',
    '  cfg.dma_buf_count = 4; cfg.dma_buf_len = 128;',
    '  cfg.tx_desc_auto_clear = true;',
    '  i2s_pin_config_t pins = {};',
    '  pins.mck_io_num = I2S_PIN_NO_CHANGE;',
    `  pins.bck_io_num = ${lines.BCLK}; pins.ws_io_num = ${lines.WS};`,
    `  pins.data_in_num = ${mic?symbol(mic)+'_DOUT':'I2S_PIN_NO_CHANGE'};`,
    `  pins.data_out_num = ${amp?symbol(amp)+'_DIN':'I2S_PIN_NO_CHANGE'};`,
    '  if (i2s_driver_install(I2S_NUM_0, &cfg, 0, nullptr) == ESP_OK) {',
    '    // Start manually with i2s_start(I2S_NUM_0) after checking the wiring.',
    '    if (i2s_stop(I2S_NUM_0) == ESP_OK && i2s_set_pin(I2S_NUM_0, &pins) == ESP_OK) {',
    '      pinlab_i2sReady = true;', '    } else i2s_driver_uninstall(I2S_NUM_0);',
    '  }','  if (!pinlab_i2sReady) Serial.println("I2S error");','}')
}
const audio={bus:'i2s',badge:'I2S',voltage:3.3,emit,params:{rate:16000},
  options:{rate:{label:'Tần số lấy mẫu',choices:[16000,32000,44100,48000].map(n=>[n,n+' Hz'])}}}
export const inmp441={...audio,title:'Mic INMP441',subtitle:'Âm thanh I2S · Ngõ vào',icon:'mic',
  labels:{DOUT:'SD',BCLK:'SCK',LR:'L/R',VCC:'VDD'},pins:{GND:'GND',VCC:'3V3',DOUT:'none',LR:'GND'},fixed:['LR'],resources:{I2S_RX:1},
  docs:'https://invensense.tdk.com/wp-content/uploads/2015/02/INMP441.pdf',
  note:'SCK là BCLK, SD là DOUT của mic. L/R xuống GND chọn kênh trái. Khung stereo 2 × 32 bit chứa mẫu 24 bit. Dùng cùng tần số với bộ khuếch đại. Mặc định dừng I2S.'}
export const max98357a={...audio,title:'MAX98357A',subtitle:'Âm thanh I2S · Khuếch đại ra loa',icon:'speaker',
  labels:{WS:'LRC',VCC:'VIN'},pins:{GND:'GND',VCC:'Nguồn rời',DIN:'none'},resources:{I2S_TX:1},
  docs:'https://learn.adafruit.com/adafruit-max98357-i2s-class-d-mono-amp/pinouts',
  note:'LRC là WS, DIN nhận dữ liệu từ ESP32. Tham chiếu Adafruit MAX98357A. VIN riêng 2,5–5,5 V đủ dòng, chung GND. Kiểm tra SD/MODE theo bo. Mặc định dừng I2S.',
  warning:'Dùng nguồn ngoài đủ dòng. Nối loa giữa hai ngõ ra của mạch khuếch đại, không nối bất kỳ cực loa nào vào GND.'}
