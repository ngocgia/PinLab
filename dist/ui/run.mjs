import {channel} from '../sim/protocol.mjs'

// One worker per live sketch. Never process output from a previous generation.
export function sketchRunner(frame,fail){
  let worker,port,watchdog
  function stop(){
    if(worker){
      port.post('stop')
      worker.terminate()
    }
    clearInterval(watchdog)
    worker=port=null
  }
  return {
    get active(){return !!worker},
    stop,
    input(moduleId,values){port?.post('input',{moduleId,values})},
    pause(flag){port?.post(flag?'pause':'resume')},
    start(text,project,initial){
      stop()
      const task=new Worker(new URL('../worker.mjs',import.meta.url),{type:'module'})
      worker=task
      const pipe=channel(crypto.randomUUID(),msg=>task.postMessage(msg))
      port=pipe
      let seen=Date.now()
      watchdog=setInterval(()=>{
        if(worker===task&&Date.now()-seen>7000)fail(0,'Đã ngắt chương trình không phản hồi. Kiểm tra vòng lặp.')
      },1000)
      task.onmessage=({data})=>{
        if(worker!==task||!pipe.accept(data))return
        seen=Date.now()
        if(data.state==='alive')return
        try{frame(data)}catch(e){fail(0,e.message)}
      }
      task.onerror=e=>{if(worker===task)fail(0,e.message||'Không mở được trình mô phỏng.')}
      pipe.post('start',{project,text,initial})
    }
  }
}
