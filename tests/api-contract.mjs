import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readZip} from '../web/import/zip.mjs'
import {createTemplate,templates} from '../web/core/templates.mjs'
import {generate} from '../web/core/generate.mjs'
import {registerPersonal,withProjectCatalog,catalog} from '../web/core/catalog.mjs'
import {kit} from '../web/core/examples.mjs'

export function contract(runtime,request){
  const api=(path,options)=>request('/api/v1/'+path,options)
  const post=(op,p)=>api('projects/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(p)})
  test(runtime+' · health, danh mục và 13 mẫu',async()=>{
    assert.equal((await (await api('health')).json()).runtime,runtime)
    const {boards,modules}=await (await api('catalog')).json()
    assert.deepEqual(Object.keys(boards).sort(),['c3','s3'])
    assert.deepEqual(modules.map(m=>m.id),Object.keys(catalog))
    assert.deepEqual(await (await api('templates')).json(),templates)
    assert.equal(templates.length,13)
    for(const {id} of templates){
      const res=await api('templates/'+id)
      assert.equal(res.headers.get('cache-control'),'no-store')
      const p=await res.json()
      const generated=await (await post('generate',p)).json()
      assert.deepEqual(generated,generate(p))
      assert.ok(generated.ino.length&&generated.ini.length)
    }
  })
  test(runtime+' · Xuất mã theo mạch và đọc ZIP không thực thi nháp',async()=>{
    const p=createTemplate('st7789-s3')
    p.code={source:'user',baseHash:null,text:'DO_NOT_ECHO'}
    const response=await post('archive',p)
    assert.equal(response.headers.get('content-type'),'application/zip')
    const {files}=await readZip(new Uint8Array(await response.arrayBuffer()))
    const code=new TextDecoder().decode(files.get('Arduino/PinLab/PinLab.ino'))
    assert.equal(code,generate(p).ino)
    assert.match(code,/SPI_MODE3/)
    assert.doesNotMatch(code,/DO_NOT_ECHO/)
    assert.equal(new TextDecoder().decode(files.get('PlatformIO/platformio.ini')),generate(p).ini)
  })
  test(runtime+' · Chặn cấp phát trùng GPIO, tôn trọng khóa và giữ GPIO0',async()=>{
    const p=createTemplate('i2c-c3')
    assert.equal(p.buses[0].lines.SDA,0)
    p.buses[0].lines.SCL=0
    p.locked=['i2c0.SDA']
    const checked=await (await post('validate',p)).json()
    assert.equal(checked.valid,false)
    assert.ok(checked.issues.some(i=>i.code==='PIN_CONFLICT'))
    for(const op of ['generate','archive'])assert.equal((await post(op,p)).status,422)
    const suggested=await (await post('suggest',p)).json()
    assert.equal(suggested.project.buses[0].lines.SDA,0)
    assert.notEqual(suggested.project.buses[0].lines.SCL,0)
    assert.equal((await (await post('validate',suggested.project)).json()).valid,true)
  })
  test(runtime+' · Giới hạn dữ liệu, loại nội dung, đường dẫn và phương thức',async()=>{
    assert.equal((await api('templates/no-such-id')).status,404)
    assert.equal((await api('projects/unknown')).status,404)
    const get=await api('projects/generate')
    assert.equal(get.status,405)
    assert.equal(get.headers.get('allow'),'POST')
    assert.equal((await api('projects/validate',{method:'POST',body:'{}'})).status,415)
    assert.equal((await post('validate',{password:'not-for-output'})).status,400)
    for(const [body,code] of [['{',400],[new Uint8Array([255]),400],['x'.repeat(1048577),413]]){
      const res=await api('projects/validate',{method:'POST',headers:{'Content-Type':'application/json'},body})
      assert.equal(res.status,code)
      await res.text()
    }
    for(const path of ['/server.js','/server/api.mjs','/.openai/hosting.json','/package.json','/tests/server.test.mjs','/docs/','/node_modules/esbuild/package.json']){
      assert.equal((await request(path)).status,404)
    }
  })
  test(runtime+' · Tệp web, MIME, ETag và HEAD',async()=>{
    const home=await request('/')
    assert.match(await home.text(),/PinLab/)
    const res=await request('/app.mjs?test=1')
    assert.match(res.headers.get('content-type'),/javascript/)
    assert.match(await res.text(),/openFirmware/)
    assert.equal((await request('/app.mjs',{headers:{'If-None-Match':res.headers.get('etag')}})).status,304)
    const head=await request('/Inter.woff2',{method:'HEAD'})
    assert.equal(head.headers.get('content-type'),'font/woff2')
    assert.equal(await head.text(),'')
  })
  test(runtime+' · Tách hồ sơ cá nhân giữa các yêu cầu',async()=>{
    const spec={name:'Test',bus:'gpio',address:null,baud:null,miso:false,power:'passive',signals:[{label:'IN',mode:'pullup'}],source:'Test',note:''}
    const p=withProjectCatalog(()=>kit('s3','Test',[registerPersonal(spec)]))
    const id=p.modules[0].type
    assert.equal((await post('generate',p)).status,200)
    assert.equal((await post('validate',{...p,code:null})).status,400)
    assert.equal(Object.hasOwn(catalog,id),false)
    delete p.modules[0].spec
    assert.equal((await post('generate',p)).status,400)
  })
}
