import {before,after,test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createNodeServer} from '../server/node.mjs'
import {loadTemplate} from '../web/ui/api.mjs'
import {contract} from './api-contract.mjs'

let server,base
before(async()=>{
  server=await createNodeServer()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  base='http://127.0.0.1:'+server.address().port
})
after(()=>new Promise(resolve=>server.close(resolve)))
contract('node',(path,options)=>fetch(base+path,options))

test('Node · Dùng API cho mẫu mới, mất mạng vẫn có mẫu cục bộ',async()=>{
  let original,path,method
  const project=await loadTemplate('st7789-s3',async (url,options)=>{
    path=url
    method=options.method||'GET'
    const res=await fetch(new URL(url,base),options)
    original=await res.clone().json()
    return res
  })
  assert.equal(path,'./api/v1/templates/st7789-s3')
  assert.equal(method,'GET')
  assert.notEqual(original.projectId,project.projectId)
  const offline=await loadTemplate('st7789-s3',async()=>{throw Error('offline')})
  assert.deepEqual(offline.modules,original.modules)
  assert.deepEqual(offline.buses,original.buses)
})
test('Node · Giới hạn cả body không khai báo Content-Length',async()=>{
  const body=new ReadableStream({start(controller){
    for(let i=0;i<17;i++)controller.enqueue(new Uint8Array(65536))
    controller.close()
  }})
  const res=await fetch(base+'/api/v1/projects/validate',{method:'POST',body,duplex:'half',headers:{'content-type':'application/json'}})
  assert.equal(res.status,413)
  assert.equal((await res.json()).error,'TOO_LARGE')
})
