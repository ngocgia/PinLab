import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadAssets} from '../server/assets.mjs'
import worker from '../dist/server/index.js'
import {contract} from './api-contract.mjs'

const request=(path,options)=>worker.fetch(new Request('https://pinlab.test'+path,options))
contract('worker',request)
test('Worker · Nội dung từng tệp công khai khớp máy chủ Node',async()=>{
  for(const [path,{bytes}] of await loadAssets()){
    const res=await request(path)
    assert.equal(res.status,200,path)
    assert.ok(bytes.equals(new Uint8Array(await res.arrayBuffer())),path)
  }
})
