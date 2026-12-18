import {boards} from '../web/core/boards.mjs'
import {catalog} from '../web/core/catalog.mjs'
import {createTemplate,templates} from '../web/core/templates.mjs'
import {operations,projectResponse} from './projects.mjs'

export const MAX_BYTES=1024*1024
export const failure=(status,error,headers)=>Response.json({error},{status,headers})
export const notFound=()=>failure(404,'NOT_FOUND')
export const methodError=allow=>failure(405,'METHOD_NOT_ALLOWED',{Allow:allow})

const modules=Object.entries(catalog).map(([id,m])=>({
  id,title:m.title,description:m.subtitle,bus:m.bus,simulation:!!m.simulation,docs:m.docs
}))
const reads=new Map([
  ['/health',runtime=>({status:'ok',runtime,apiVersion:1})],
  ['/catalog',()=>({boards,modules})],
  ['/templates',()=>templates]
])

async function projectRequest(request,operation){
  const type=request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if(type!=='application/json'||request.headers.has('content-encoding'))return failure(415,'JSON_REQUIRED')
  if(Number(request.headers.get('content-length'))>MAX_BYTES)return failure(413,'TOO_LARGE')
  if(!request.body)return failure(400,'INVALID_PROJECT')
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0,text=''
  try{
    for await(const chunk of request.body){
      bytes+=chunk.byteLength
      if(bytes>MAX_BYTES)return failure(413,'TOO_LARGE')
      text+=decoder.decode(chunk,{stream:true})
    }
    text+=decoder.decode()
  }catch{return failure(400,'INVALID_BODY')}
  return projectResponse(operation,text)
}

export function api(request,path,runtime){
  const operation=path.match(/^\/projects\/([a-z]+)$/)?.[1]
  if(operations.has(operation)){
    if(request.method!=='POST')return methodError('POST')
    return projectRequest(request,operation)
  }
  const id=path.match(/^\/templates\/([a-z0-9-]+)$/)?.[1]
  if(!reads.has(path)&&!id)return notFound()
  if(!['GET','HEAD'].includes(request.method))return methodError('GET, HEAD')
  const result=id?createTemplate(id):reads.get(path)(runtime)
  return result?Response.json(result):notFound()
}
