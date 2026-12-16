import assert from 'node:assert/strict'
import {generate} from '../dist/core/generate.mjs'
import {channel,createEngine} from '../dist/sim/protocol.mjs'

// Deterministic virtual timers exercise the same generator, engine and transport as worker.mjs.
export function lab(project,text=generate(project).ino,initial=[]){
  let time=0,task
  const frames=[]
  const scheduler={
    set(fn,ms){assert(!task,'Không được có hai hẹn giờ');task={fn,at:time+ms};return task},
    clear(t){if(task===t)task=null}
  }
  const engine=createEngine(f=>frames.push(f),scheduler)
  const pipe=channel('test',m=>engine.receive(m))
  const all=()=>frames.flatMap(f=>f.list)
  const sim={
    engine,pipe,frames,all,
    next(){assert(task,'Không còn lượt chạy');const {fn,at}=task;task=null;time=at;fn()},
    until(ms){
      for(let i=0;task&&task.at<=ms;i++){
        if(i>10000)throw Error('Quá nhiều lượt hẹn giờ')
        this.next()
      }
    },
    input(moduleId,values,atMs){pipe.post('input',{moduleId,values,atMs})},
    get last(){return frames.at(-1)},
    get pending(){return !!task},
    events(kind,id){return all().filter(e=>e[0]===kind&&(id==null||e[1]===id))},
    prints(id){return this.events('draw',id).filter(e=>e[2]==='print').map(e=>e[3])},
    level(id){return this.events('pin',id).at(-1)?.[3]}
  }
  pipe.post('start',{project,text,initial})
  return sim
}
