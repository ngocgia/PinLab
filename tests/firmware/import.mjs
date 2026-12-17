import {test} from 'node:test'
import assert from 'node:assert/strict'
import {deflateRawSync} from 'node:zlib'
import {archive,crc32} from '../../dist/core/archive.mjs'
import {preset,sketch,ini} from '../../dist/model.mjs'
import {readZip} from '../../dist/import/zip.mjs'
import {inspectImage} from '../../dist/import/image.mjs'
import {sha256} from '../../dist/import/session.mjs'
import {analyze,report} from '../../dist/import/report.mjs'
import {github,repository} from '../../dist/import/github.mjs'

function zip(rows){
  const body=[],dir=[]
  let offset=0
  for(const [path,content,opts={}] of rows){
    const data=Buffer.from(content),name=Buffer.from(path),raw=deflateRawSync(data)
    const head=Buffer.alloc(30)
    head.writeUInt32LE(0x04034b50)
    head.writeUInt16LE(20,4)
    head.writeUInt16LE(opts.flag??0,6)
    head.writeUInt16LE(8,8)
    head.writeUInt32LE(opts.crc??crc32(data),14)
    head.writeUInt32LE(raw.length,18)
    head.writeUInt32LE(opts.size??data.length,22)
    head.writeUInt16LE(name.length,26)
    const central=Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50)
    head.copy(central,6,4)
    central.writeUInt32LE(opts.mode??0,38)
    central.writeUInt32LE(offset,42)
    body.push(head,name,raw)
    dir.push(central,name)
    offset+=head.length+name.length+raw.length
  }
  const end=Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(rows.length,8)
  end.writeUInt16LE(rows.length,10)
  end.writeUInt32LE(Buffer.concat(dir).length,12)
  end.writeUInt32LE(offset,16)
  return Buffer.concat([...body,...dir,end])
}
const local=(bytes,name='file.zip',expected='')=>analyze({kind:name.split('.').at(-1),file:new File([bytes],name),expected})
const code='void setup() {}\nvoid loop() {}'
function app(chip=5,isApp=true){
  const b=Buffer.alloc(304)
  b[0]=0xe9;b[1]=1;b[12]=chip
  b.writeUInt32LE(256,28)
  if(isApp)b.writeUInt32LE(0xabcd5432,32)
  b[303]=b.subarray(32,288).reduce((c,v)=>c^v,0xef)
  return b
}
function table(){
  const b=Buffer.alloc(4096,255)
  b.writeUInt16LE(0x50aa)
  b[2]=b[3]=0
  b.writeUInt32LE(65536,4)
  b.writeUInt32LE(65536,8)
  return b
}

test('FP-02 · ZIP PinLab giữ hai gốc Arduino và PlatformIO, nguyên vẹn SPI_MODE3',async()=>{
  const p=preset(),session=await local(archive(sketch(p),ini(p)))
  const {summary,preview}=session
  assert.deepEqual(summary.choices.map(c=>c.root),['Arduino/PinLab/','PlatformIO/'])
  assert.equal(report(summary,1,0,'s3').chip,'s3')
  assert.match(preview(summary.choices[0].path),/SPI_MODE3/)
  assert.equal(report(summary,-1,-1,'s3').chip,undefined)
  assert.equal(summary.files.length,3)
})
test('FP-03 · ZIP từ chối thoát gốc, trùng Unicode, liên kết, ZIP lồng và mã hóa',async()=>{
  for(const rows of [
    [['../x','a']],[['/x','a']],[['a\\x','a']],[['C:/a','a']],[['a/./x','a']],
    [['É','1'],['E\u0301','2']],[['x','a',{mode:0xa0000000}]],
    [['x.zip','a']],[['x',zip([['x','a']])]], [['x','a',{flag:1}]]
  ])await assert.rejects(readZip(zip(rows)),/ZIP/)
})
test('FP-03 · Giới hạn số byte khai báo và thực, kiểm tra CRC và mục lục',async()=>{
  for(const opt of [{size:1},{size:104857601},{crc:0}])await assert.rejects(readZip(zip([['a','abc',opt]])),/ZIP/)
  const b=zip([['a','abc']])
  b[30]=42
  await assert.rejects(readZip(b),/không khớp/)
  await assert.rejects(readZip(b.subarray(1,30)))
})
test('FP-04 · Manifest chỉ dữ liệu, đối chiếu vùng với bảng phân vùng',async()=>{
  const m={flash_files:{0:'boot.bin','0x8000':'table.bin','0x10000':'main.bin'},bootloader:{file:'boot.bin'},command:'never executed'}
  const {summary}=await local(zip([['flasher_args.json',JSON.stringify(m)],['boot.bin',app(9,false)],['table.bin',table()],['main.bin',app(9)]]))
  const c=summary.choices[0]
  assert.equal(c.chip,'s3')
  assert.equal(c.regions.length,3)
  assert.equal(c.warnings.length,1)
  assert.doesNotMatch(JSON.stringify(summary),/never executed|INO/)
})
test('FP-05 · Tên merged.bin không biến app thành ảnh gộp',async()=>{
  const {summary}=await local(app(),'merged.bin')
  assert.equal(summary.choices[0].kind,'Ảnh ứng dụng ESP-IDF')
  assert.match(summary.choices[0].warnings.join(),/bootloader/)
  assert.equal(summary.choices[0].chip,'c3')
})
test('FP-06 · Sai đích, sai hash, vùng trùng, khác chip hoặc thiếu tệp',async()=>{
  const {summary}=await local(app(9),'a.bin','0'.repeat(64))
  const r=report(summary,0,-1,'c3')
  assert.match(r.warnings.join(),/SHA-256 không khớp/)
  assert.match(r.warnings.join(),/Sai đích/)
  assert.equal(r.selected.integrity,false)
  assert.ok(r.blocked['Chip ảo'])
  const bundle=await local(zip([['flash_args','0 a.bin\n0x10 b.bin\n0x9000 c.bin'],['a.bin',app()],['b.bin',app(9)]]))
  assert.match(bundle.summary.choices[0].warnings.join(),/chồng lấn.*Thiếu tệp.*khác chip/)
})
test('FP-07 · Không suy chip khi header bị cắt, sai XOR hoặc ảnh lạ',async()=>{
  const invalid=app();invalid[32]=0
  for(const b of [app().subarray(0,15),app().subarray(0,140),Buffer.alloc(3),invalid]){
    const result=await inspectImage(b)
    assert.equal(result.chip,undefined)
    assert.equal(result.integrity,false)
    assert.equal(result.sha.length,64)
  }
})
test('Đọc SHA-256 gắn cuối ảnh, phát hiện thay đổi',async()=>{
  const b=app();b[23]=1
  const full=Buffer.concat([b,Buffer.from(await sha256(b),'hex')])
  assert.equal((await inspectImage(full)).integrity,true)
  full[320]^=1
  assert.equal((await inspectImage(full)).integrity,false)
})
test('Ảnh gộp cần bảng, vị trí app đã khai báo và cùng chip',async()=>{
  const bytes=Buffer.alloc(66000)
  app(9,false).copy(bytes);table().copy(bytes,32768);app(9).copy(bytes,65536)
  assert.equal((await inspectImage(bytes)).appAt,65536)
  app().copy(bytes,65536)
  assert.match((await inspectImage(bytes)).warnings.join(),/khác chip/)
})
const url='https://github.com/ngocgia/PinLab.git',commit='f'.repeat(40)
test('FP-08 · Chốt ref thành SHA trước khi tải, cây ZIP độc lập tên thư mục bọc',async()=>{
  const requests=[],events=[]
  const {summary}=await analyze({kind:'github',url,ref:'feature/a'},x=>events.push(x),async(path,options)=>{
    requests.push(path)
    assert.equal(options.credentials,'omit')
    return path.includes('/commits/')?Response.json({sha:commit}):new Response(zip([['repo-fff/B/B.ino',code]]))
  })
  const disk=await local(zip([['repo-tag/B/B.ino',code]]))
  assert.equal(summary.treeHash,disk.summary.treeHash)
  assert.ok(requests[0].endsWith('feature%2Fa'))
  assert.ok(requests[1].endsWith('/zipball/'+commit))
  assert.equal(events[0].commit,commit)
})
test('FP-09 · Khi bị chặn tải, vẫn có URL tại SHA đã chọn',async()=>{
  let pinned
  await assert.rejects(github({url,ref:commit},s=>pinned=s,async()=>{throw Error()}),/CORS/)
  assert.equal(pinned.link,'https://github.com/ngocgia/PinLab/archive/'+commit+'.zip')
  await assert.rejects(github({url},()=>{},async()=>new Response('',{status:403})),/hạn mức/)
  for(const x of ['http://github.com/a/b',url+'?token=x',url+'/tree/main','https://github.com@other.example/a/b','https://github.com/a/..'])assert.throws(()=>repository(x))
  assert.throws(()=>repository(url,'ghp_fake'))
})
test('FP-10 · Đổi env xóa kết luận cũ, không chạy hook hay xuất nội dung mã',async()=>{
  const config='[env]\nframework=arduino\nextra_scripts=pre:do.py\n[env:alpha]\nboard=esp32-s3-devkitc-1\n[env:beta]\nboard=esp32-c3-devkitm-1'
  const {summary,preview}=await local(zip([['platformio.ini',config],['src/main.cpp',code],['do.py','raise RuntimeError()']]))
  assert.equal(report(summary,0,-1,'s3').chip,undefined)
  assert.equal(report(summary,0,0,'s3').chip,'s3')
  const result=report(summary,0,1,'s3')
  assert.equal(result.chip,'c3')
  assert.match(result.warnings.join(),/extra_scripts.*Sai đích/)
  assert.doesNotMatch(JSON.stringify(result),/RuntimeError|void setup/)
  assert.equal(preview('do.py'),'raise RuntimeError()')
})
test('Cây hỗn hợp · đọc SDK, cảnh báo submodule, LFS và BIN chưa đối chiếu',async()=>{
  const {summary}=await local(zip([['a/CMakeLists.txt',''],['a/main/main.c',code],['a/sdkconfig','CONFIG_IDF_TARGET="esp32s3"'],['.gitmodules',''],['b.bin',app()],['lfs','version https://git-lfs.github.com/spec/v1']]))
  assert.equal(summary.choices[0].chip,'s3')
  assert.match(summary.warnings.join(),/submodule.*LFS.*BIN/)
})

test('GitHub · ZIP bị chặn, xác minh blob Git và so với ZIP đúng nội dung',async()=>{
  const {createHash}=await import('node:crypto')
  const sha=createHash('sha1').update('blob '+code.length+'\0'+code).digest('hex')
  const tree={truncated:false,tree:[{path:'B/B.ino',type:'blob',mode:'100644',size:code.length,sha}]}
  const request=async path=>{
    if(path.includes('/zipball/'))throw Error()
    if(path.includes('/git/trees/'))return Response.json(tree)
    assert.ok(path.endsWith(commit+'/B/B.ino'))
    return new Response(code)
  }
  const {summary}=await analyze({kind:'github',url,ref:commit},()=>{},request)
  assert.equal(summary.source.transport,'tree')
  assert.equal(summary.treeHash,(await local(zip([['repo/B/B.ino',code]]))).summary.treeHash)
  tree.tree[0].sha='0'.repeat(40)
  await assert.rejects(github({url,ref:commit},()=>{},request),/ZIP/)
})

import {bootResult} from './emulator/verdict.mjs'
test('FP-12 · Log ROM, đếm thiếu, sai chip hoặc reset đều chưa đạt thử nghiệm',()=>{
  const output='PINLAB_SETUP chip=ESP32-S3 flash=16777216\nPINLAB_TICK 1\nPINLAB_TICK 2\n'
  assert.equal(bootResult('s3','ESP-ROM:esp32s3\nrst:0x1\nrst:0x1'),'reset')
  assert.equal(bootResult('s3','ESP-ROM:esp32s3'),'no-app')
  assert.equal(bootResult('c3',output),'no-app')
  assert.equal(bootResult('s3',output),'incomplete')
  assert.equal(bootResult('s3',output+'PINLAB_TICK 3\n'),'pass')
  assert.equal(bootResult('s3',output+'PINLAB_TICK 3\n',true),'reset')
})
test('Trường đối chiếu manifest gồm cả SHA-256, offset và vùng bị thiếu',async()=>{
  const m={flash_files:{'0x10000':'app.bin'},app:{file:'app.bin',offset:'0x20000',sha256:'b'.repeat(64)},bootloader:{file:'missing.bin'}}
  const {summary}=await local(zip([['flasher_args.json',JSON.stringify(m)],['app.bin',app()]]))
  assert.match(summary.choices[0].warnings.join(),/Địa chỉ không khớp.*SHA-256 không khớp.*Thiếu vùng/)
})
