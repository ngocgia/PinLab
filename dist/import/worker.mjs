import {analyze} from './report.mjs'

let session
self.onmessage=async({data})=>{
  try{
    if(data.kind==='preview'){
      const text=session?.preview(data.path)
      self.postMessage({type:'text',path:data.path,text})
      return
    }
    session=await analyze(data,source=>self.postMessage({type:'commit',source}))
    self.postMessage({type:'ready',summary:session.summary})
  }catch(e){
    session=null
    self.postMessage({type:'error',message:e.message})
  }
}
