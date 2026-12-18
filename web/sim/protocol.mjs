import {bareBoard} from './bare.mjs'
import {defaultInputs,validateInput,applyInput} from '../core/inputs.mjs'
import {simulateProject} from '../runtime.mjs'
import {assertProject} from '../core/project.mjs'

// The scheduler is injected so tests can advance virtual time without sleeping.
// Web Worker timers must be called with the worker global as their receiver.
const hostTimers={
  set:(callback,ms)=>globalThis.setTimeout(callback,ms),
  clear:id=>globalThis.clearTimeout(id)
}
export function createEngine(post,scheduler=hostTimers){
  let run=null
  function emit(r,state,extra={}){
    if(r!==run)return
    const frame={runId:r.id,seq:++r.outSeq,state,ms:r.ms,list:r.buffer,...extra}
    r.buffer=[];r.units=0
    post(frame)
  }
  function close(r){
    scheduler.clear(r.timer)
    r.iterator=null;r.inputs.clear();r.pending.length=0
    if(r===run)run=null
  }
  function fail(r,e){
    emit(r,'error',{error:{line:e.line||0,message:e.message||'Lỗi mô phỏng'}})
    close(r)
  }
  function record(r,cmd){
    r.units+=cmd.reduce((sum,value)=>sum+(value?.length||1),0)
    if(r.buffer.length>=8000||r.units>250000)throw Error('Quá nhiều dữ liệu trong một lượt. Thêm delay() giữa các khung hình.')
    r.buffer.push(cmd)
  }
  function schedule(r){
    if(r.paused||r!==run)return
    const step=Math.min(r.wait,100)
    r.timer=scheduler.set(()=>{
      if(r!==run||r.paused)return
      r.wait-=step;r.ms+=step
      tick(r)
    },step)
  }
  function tick(r){
    try{
      while(r.pending.length&&r.pending[0].atMs<=r.ms){
        const e=r.pending.shift()
        applyInput(r.inputs,e.moduleId,e.values)
      }
      if(r.wait<=0){
        const {done,value}=r.iterator.next()
        if(done){emit(r,'done');close(r);return}
        // A bare loop yields once per frame. A sketch with delay already yielded to the host.
        r.wait=value===-1?(r.delayed?0:8):Math.max(1,Math.round(value))
        r.delayed=value!==-1
      }
      if(r.buffer.length||r.ms-r.lastFrame>=100||r.lastFrame<0){
        emit(r,'run');r.lastFrame=r.ms
      }
      schedule(r)
    }catch(e){fail(r,e)}
  }
  function receive(data){
    if(!data||typeof data.runId!=='string'||!Number.isSafeInteger(data.seq)||data.seq<1)return
    if(data.op==='start'){
      if(run||data.seq!==1)return
      const r=run={id:data.runId,seq:data.seq,outSeq:0,paused:false,ms:0,wait:0,inputs:new Map(),
        buffer:[],units:0,pending:[],lastFrame:-1}
      try{
        const p=data.project?.standalone===true?bareBoard(data.project.board?.id):assertProject(data.project)
        if(typeof data.text!=='string'||data.text.length>170000)throw Error('Mã mô phỏng không hợp lệ hoặc quá dài.')
        r.inputs=defaultInputs(p)
        for(const [id,v] of data.initial||[])applyInput(r.inputs,id,v)
        r.iterator=simulateProject(data.text,p,(...cmd)=>record(r,cmd),()=>r.ms,r.inputs)
        tick(r)
      }catch(e){fail(r,e)}
      return
    }
    const r=run
    if(!r||data.runId!==r.id||data.seq<=r.seq)return
    r.seq=data.seq
    try{
      switch(data.op){
        case 'stop':emit(r,'stopped');close(r);break
        case 'pause':
          if(!r.paused){r.paused=true;scheduler.clear(r.timer);emit(r,'paused')}
          break
        case 'resume':
          if(r.paused){r.paused=false;emit(r,'run');tick(r)}
          break
        case 'input':{
          validateInput(r.inputs,data.moduleId,data.values)
          const atMs=data.atMs??r.ms
          if(!Number.isSafeInteger(atMs)||atMs<r.ms)throw Error('Mốc thời gian đầu vào không hợp lệ.')
          if(r.pending.length>=512)throw Error('Quá nhiều sự kiện đang chờ.')
          r.pending.push({seq:data.seq,atMs,moduleId:data.moduleId,values:data.values})
          r.pending.sort((a,b)=>a.atMs-b.atMs||a.seq-b.seq)
          break
        }
        default:throw Error('Lệnh mô phỏng không được hỗ trợ.')
      }
    }catch(e){fail(r,e)}
  }
  return {receive,heartbeat(){if(run)emit(run,'alive')}}
}

export function channel(runId,send){
  let seq=0,inSeq=0
  return {
    post(op,data={}){send({...data,op,runId,seq:++seq})},
    accept(frame){
      if(frame.runId!==runId||!Number.isSafeInteger(frame.seq)||frame.seq<=inSeq)return false
      inSeq=frame.seq
      return true
    }
  }
}
