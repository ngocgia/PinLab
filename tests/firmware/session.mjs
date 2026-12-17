import {test} from 'node:test'
import assert from 'node:assert/strict'
import {importSession,checkSize,limits} from '../../dist/import/session.mjs'

test('FP-01 · Hủy và đổi nguồn chấm dứt Worker, bỏ qua kết quả đến muộn',()=>{
  const workers=[],events=[]
  const session=importSession(event=>events.push(event),()=>{
    const w={postMessage(v){this.last=v},terminate(){this.closed=true}}
    workers.push(w)
    return w
  })
  session.start({kind:'zip'})
  session.start({kind:'bin'})
  assert.equal(workers[0].closed,true)
  workers[0].onmessage({data:{type:'ready'}})
  workers[1].onmessage({data:{type:'ready'}})
  session.cancel()
  workers[1].onerror()
  assert.equal(workers[1].closed,true)
  assert.deepEqual(events,[{type:'ready'}])
})
test('Giới hạn BIN và ZIP áp dụng trước khi đọc',()=>{
  for(const type of ['zip','bin']){
    checkSize(type,limits[type])
    for(const size of [0,-1,limits[type]+1,NaN])assert.throws(()=>checkSize(type,size))
  }
})
