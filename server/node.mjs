import {createServer} from 'node:http'
import {Readable} from 'node:stream'
import {watch} from 'node:fs'
import {loadAssets} from './assets.mjs'
import {createApp} from './app.mjs'
import {MAX_BYTES} from './api.mjs'

function reject(res,status,error){
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',Connection:'close'})
  res.end(JSON.stringify({error}))
}

export async function createNodeServer({dev=false}={}){
  const assets=await loadAssets()
  const handle=createApp(assets,'node')
  const server=createServer({requestTimeout:30000,headersTimeout:15000},async(req,res)=>{
    try{
      if(!req.url.startsWith('/')||req.url.startsWith('//'))return reject(res,400,'INVALID_PATH')
      if(Number(req.headers['content-length'])>MAX_BYTES)return reject(res,413,'TOO_LARGE')
      const init={method:req.method,headers:req.headers}
      if(req.method==='POST'){
        // Early rejection must not tear down the socket before sending the 413.
        const stream=Readable.from(req.iterator({destroyOnReturn:false}),{objectMode:false})
        init.body=Readable.toWeb(stream)
        init.duplex='half'
      }
      const response=await handle(new Request('http://localhost'+req.url,init))
      if(!req.complete)res.setHeader('Connection','close')
      res.writeHead(response.status,Object.fromEntries(response.headers))
      if(!response.body)return res.end()
      Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res)
    }catch{
      if(!res.headersSent)reject(res,500,'INTERNAL_ERROR')
      else res.destroy()
    }
  })
  if(dev){
    let timer
    const watcher=watch(new URL('../web/',import.meta.url),{recursive:true},()=>{
      clearTimeout(timer)
      timer=setTimeout(async()=>{
        try{
          const next=await loadAssets()
          assets.clear()
          for(const [path,asset] of next)assets.set(path,asset)
        }catch{console.warn('Chưa đọc được web/. Hãy lưu lại tệp để thử lại.')}
      },100)
    })
    server.once('close',()=>{watcher.close();clearTimeout(timer)})
  }
  return server
}
