import {api,failure,notFound,methodError} from './api.mjs'

function assetResponse(request,asset){
  if(!asset)return notFound()
  if(!['GET','HEAD'].includes(request.method))return methodError('GET, HEAD')
  const headers={'Content-Type':asset.type,'Cache-Control':'no-cache',ETag:asset.etag}
  if(request.headers.get('if-none-match')===asset.etag)return new Response(null,{status:304,headers})
  return new Response(request.method==='HEAD'?null:asset.bytes,{headers})
}

export function createApp(assets,runtime){
  return async function handle(request){
    let response
    try{
      const path=new URL(request.url).pathname
      response=path.startsWith('/api/v1/')
        ?await api(request,path.slice('/api/v1'.length),runtime)
        :assetResponse(request,assets.get(path==='/'?'/index.html':path))
    }catch{
      response=failure(500,'INTERNAL_ERROR')
    }
    response.headers.set('X-Content-Type-Options','nosniff')
    response.headers.set('Referrer-Policy','no-referrer')
    if(!response.headers.has('Cache-Control'))response.headers.set('Cache-Control','no-store')
    if(request.method==='HEAD')return new Response(null,{status:response.status,headers:response.headers})
    return response
  }
}
