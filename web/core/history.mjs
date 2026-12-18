// Wiring history never overwrites a sketch or its saved baseline.
export function historyFor(initial,limit=60){
  const back=[],forward=[]
  let current=initial
  const snapshot=({code,...wiring})=>structuredClone(wiring)
  function move(from,to){
    if(!from.length)return current
    to.push(snapshot(current))
    current={...from.pop(),code:current.code}
    return current
  }
  return {
    get current(){return current},
    get canUndo(){return back.length>0},
    get canRedo(){return forward.length>0},
    commit(next){
      if(next.projectId!==current.projectId)throw Error('Sai dự án')
      if(JSON.stringify(snapshot(current))!==JSON.stringify(snapshot(next))){
        back.push(snapshot(current))
        if(back.length>limit)back.shift()
        forward.length=0
      }
      current=next
      return current
    },
    undo:()=>move(back,forward),redo:()=>move(forward,back)
  }
}
