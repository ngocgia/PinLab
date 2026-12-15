import {simulate} from './runtime.mjs'
self.onmessage=({data})=>{
  const start=performance.now()
  const queue=[]
  let units=0
  const now=()=>Math.trunc(performance.now()-start)
  function send(...cmd){
    units+=cmd.reduce((sum,v)=>sum+(v?.length||1),0)
    if(queue.length>=8000||units>250000)throw new Error('Quá nhiều dữ liệu trong một lượt. Thêm delay() giữa các khung hình.')
    queue.push(cmd)
  }
  const iter=simulate(data.text,data.cfg,send,now,data.address,data.revision)
  function flush(state,error){
    self.postMessage({state,error,list:queue,ms:now()})
    queue.length=0;units=0
  }
  function next(){
    try{
      const {done,value}=iter.next()
      flush(done?'done':'run')
      if(!done)setTimeout(next,value===-1?8:Math.max(value,1))
    }catch(e){flush('error',{line:e.line||0,message:e.message})}
  }
  setInterval(()=>self.postMessage({state:'alive',ms:now()}),1000)
  next()
}
