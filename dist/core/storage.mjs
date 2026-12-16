import {assertProject,legacyKey,fromLegacy,newId,nameOf} from './project.mjs'
const prefix='PinLab:project:2:', active='PinLab:active:2', legacy='PinLab:code:2:'
export const projectKey = id=>prefix+id

// Keep a last known good record. Ignore partial writes if a tab closes during staging.
export function projectStore(storage){
  const versions=new Map()
  function record(id){
    const key=projectKey(id)
    const raw=storage.getItem(key)
    if(raw===null)return null
    const obj=JSON.parse(raw)
    assertProject(obj.project)
    if(obj.project.projectId!==id||!Number.isInteger(obj.version))throw Error('Bản lưu bị hỏng')
    return obj
  }
  function open(id){
    const obj=record(id)
    if(!obj)throw Error('Không tìm thấy bản lưu')
    versions.set(id,obj.version)
    storage.setItem(active,id)
    return obj.project
  }
  function save(p){
    assertProject(p)
    const id=p.projectId,key=projectKey(id),temp='PinLab:temp:'+id
    const old=record(id),version=versions.get(id)??0
    if((old?.version??0)!==version)throw Error('Một thẻ khác đã sửa dự án. Hãy lưu thành bản sao.')
    if(old && JSON.stringify(old.project)===JSON.stringify(p)){
      storage.setItem(active,id)
      return
    }
    const raw=JSON.stringify({version:version+1,project:p})
    try{
      storage.setItem(temp,raw)
      if(storage.getItem(temp)!==raw||(record(id)?.version??0)!==version)throw Error('Không xác minh được bản lưu. Hãy tạo bản sao.')
      if(old)storage.setItem('PinLab:backup:'+id,JSON.stringify(old))
      storage.setItem(key,raw)
      versions.set(id,version+1)
      storage.setItem(active,id)
    }finally{storage.removeItem(temp)}
  }
  const keys=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)||'')
  function list(){
    return keys().filter(k=>k.startsWith(prefix)).map(k=>{
      const id=k.slice(prefix.length)
      try{return {id,name:nameOf(record(id).project)}}
      catch{return {id,name:'Bản lưu lỗi',damaged:true}}
    })
  }
  function backup(id){
    const item=JSON.parse(storage.getItem('PinLab:backup:'+id))
    return assertProject(item?.project)
  }
  function migrate(cfg,rev){
    const key=legacyKey(cfg,rev)
    const mapped=storage.getItem('PinLab:migrated:'+key)
    if(mapped&&record(mapped))return open(mapped)
    const draft=storage.getItem(key)
    const p=fromLegacy(cfg,rev,draft)
    if(draft!==null){
      p.name='Nháp cũ · '+cfg.board.toUpperCase()+' '+cfg.screen.toUpperCase()
      save(p)
      storage.setItem('PinLab:migrated:'+key,p.projectId)
    }
    return p
  }
  function older(){
    return keys().filter(k=>k.startsWith(legacy)).flatMap(key=>{
      try{
        const [cfg,rev]=JSON.parse(key.slice(legacy.length))
        fromLegacy(cfg,rev)
        return [{cfg,rev}]
      }catch{return []}
    })
  }
  return {open,save,list,backup,migrate,older,active:()=>storage.getItem(active)}
}

export function fork(p,name){
  return {...structuredClone(p),projectId:newId(),name:name.trim().slice(0,48)||'Bản sao'}
}
