// Usage: node tests/export-sketches.mjs /path/to/new-output-folder
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {kit,fieldKit,audioKit,radioKit} from '../dist/core/examples.mjs'
import {extensions} from '../dist/modules/index.mjs'
import {generate} from '../dist/core/generate.mjs'

const dest=process.argv[2]
if(!dest)throw Error('Cần đường dẫn thư mục mới để xuất các dự án kiểm thử.')
await mkdir(dest)
for(const board of ['s3','c3']){
  const samples={field:fieldKit(board),audio:audioKit(board),radio:radioKit(board),motors:kit(board,'Động cơ',['sg90','a4988'])}
  for(const type of Object.keys(extensions))samples[type]=kit(board,type,[type])
  const tft=kit(board,'SPI',['st7789','microsd'])
  tft.modules[0].pins.CS=board==='s3'?15:5
  samples.spi=tft
  for(const [name,p] of Object.entries(samples)){
    const {ino,ini,issues}=generate(p)
    if(!ino)throw Error(name+' '+JSON.stringify(issues))
    const folder=join(dest,board+'-'+name)
    await mkdir(join(folder,'src'),{recursive:true})
    await writeFile(join(folder,'src','main.cpp'),ino)
    await writeFile(join(folder,'platformio.ini'),ini)
  }
}
