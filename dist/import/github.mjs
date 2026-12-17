import {storedArchive} from '../core/archive.mjs'
import {safePath} from './zip.mjs'
import {limits} from './session.mjs'

export function repository(url,ref=''){
  const parts=url.trim().match(/^https:\/\/github\.com\/([a-z\d-]{1,39})\/([a-z\d_.-]{1,100})\/?$/i)
  const name=parts?.[2].replace(/\.git$/i,'')
  if(!name||/^\.+$/.test(name))throw Error('Dùng URL gốc https://github.com/chủ-kho/tên-kho, không kèm nhánh, tham số hay token.')
  const repo=parts[1]+'/'+name
  ref=ref.trim()||'HEAD'
  if(!/^[\w.-][\w./-]{0,199}$/.test(ref)||ref.includes('..')||ref.split('/').some(p=>!p||p==='.')||/^(?:gh[pousr]_|github_pat_)/i.test(ref))
    throw Error('Ref không hợp lệ. Chỉ nhập nhánh, tag hoặc mã commit công khai.')
  return {repo,ref}
}
const options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'}
async function bounded(response,limit){
  if(!response.ok||!response.body)throw Error('GitHub HTTP '+response.status)
  const reader=response.body.getReader(),chunks=[]
  let size=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if((size+=value.length)>limit){
      await reader.cancel()
      throw Error('Phản hồi GitHub vượt giới hạn.')
    }
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
export async function github({url,ref},progress,request=fetch){
  const source=repository(url,ref)
  const base='https://api.github.com/repos/'+source.repo
  let sha=source.ref
  if(!/^[a-f0-9]{40}$/i.test(sha)){
    try{
      const response=await request(base+'/commits/'+encodeURIComponent(source.ref),{...options,redirect:'error'})
      if(response.status===403||response.status===429)throw Error('Hết hạn mức GitHub.')
      const data=await bounded(response,4*1024*1024)
      sha=JSON.parse(new TextDecoder().decode(data)).sha
      if(!/^[a-f0-9]{40}$/i.test(sha))throw Error()
    }catch(e){
      throw Error((e.message.includes('hạn mức')?e.message:'Chưa lấy được commit.')+' Kiểm tra kho công khai, ref và mạng. Bạn có thể nhập SHA đầy đủ hoặc tải ZIP từ GitHub rồi chọn ZIP.')
    }
  }
  source.commit=sha.toLowerCase()
  source.link='https://github.com/'+source.repo+'/archive/'+source.commit+'.zip'
  progress(source)
  try{
    const response=await request(base+'/zipball/'+source.commit,options)
    const data=await bounded(response,limits.zip)
    if(data[0]!==80||data[1]!==75)throw Error()
    return {source,data}
  }catch{
    try{
      const data=await snapshot(source,base,progress,request)
      return {source:{...source,transport:'tree'},data}
    }catch{}
    throw Error('Không đọc được ZIP hoặc cây tệp qua GitHub. Có thể do giới hạn 25 MiB, CORS hoặc hạn mức API. Tải ZIP đúng commit bên dưới rồi mở bằng thẻ ZIP.')
  }
}

// GitHub archive redirects may lack CORS headers. For a bounded public tree,
// verify each Git blob at the pinned commit and feed the same ZIP pipeline.
async function snapshot(source,base,progress,request){
  const opts={...options,redirect:'error'}
  const tree=await request(base+'/git/trees/'+source.commit+'?recursive=1',opts)
  const listing=JSON.parse(new TextDecoder().decode(await bounded(tree,1024*1024)))
  if(listing.truncated||!Array.isArray(listing.tree))throw Error()
  const entries=listing.tree.filter(e=>e.type!=='tree')
  if(!entries.length||entries.length>120)throw Error()
  let size=0,index=0,loaded=0
  for(const e of entries){
    if(!['100644','100755'].includes(e.mode)||e.type!=='blob'||!Number.isSafeInteger(e.size)||e.size<0||!e.path||safePath(e.path)!==e.path)throw Error()
    size+=e.size
  }
  if(size>10*1024*1024)throw Error()
  const rows=[]
  progress({...source,count:entries.length,loaded})
  async function next(){
    while(index<entries.length){
      const i=index++,entry=entries[i]
      const url='https://raw.githubusercontent.com/'+source.repo+'/'+source.commit+'/'+entry.path.split('/').map(encodeURIComponent).join('/')
      const data=await bounded(await request(url,opts),entry.size)
      if(data.length!==entry.size)throw Error()
      const bytes=await new Blob(['blob '+data.length+'\0',data]).arrayBuffer()
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-1',bytes))
      const id=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')
      if(id!==entry.sha)throw Error()
      rows[i]=[source.repo.split('/')[1]+'-'+source.commit.slice(0,7)+'/'+entry.path,data]
      progress({...source,count:entries.length,loaded:++loaded})
    }
  }
  await Promise.all(Array.from({length:6},next))
  return new Uint8Array(await storedArchive(rows).arrayBuffer())
}
