import {analyze} from './report.mjs'

let session
self.onmessage=async({data})=>{
  try{
    if(data.kind==='extract'){
      const item=session.summary.choices[data.index]
      if(!item)return
      const entries=[...session.files].filter(([path])=>item.type==='BIN'?path===item.path:path.startsWith(item.root))
      if(item.type!=='BIN'&&entries.reduce((n,[,b])=>n+b.length,0)>25*1024*1024){
        self.postMessage({type:'limit',message:'Thư mục lớn hơn 25 MiB sau giải nén. Vui lòng nén riêng dự án con để chỉnh sửa.'})
        return
      }
      self.postMessage({type:'entries',index:data.index,entries:entries.map(([path,bytes])=>[path,bytes.slice()])})
      return
    }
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
