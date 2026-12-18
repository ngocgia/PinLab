import {build} from 'esbuild'
import {mkdir} from 'node:fs/promises'
import {loadAssets} from '../server/assets.mjs'

const web=await loadAssets()
const manifest=Array.from(web,([path,{type,etag,bytes}])=>[
  path,{type,etag,...(type==='font/woff2'?{base64:bytes.toString('base64')}:{bytes:bytes.toString('utf8')})}
])
await mkdir('dist/server',{recursive:true})
await build({
  entryPoints:['server/worker.mjs'],outfile:'dist/server/index.js',
  platform:'browser',format:'esm',target:'es2022',bundle:true,
  plugins:[{name:'pinlab-assets',setup(builder){
    builder.onResolve({filter:/^pinlab:assets$/},()=>({path:'manifest',namespace:'assets'}))
    builder.onLoad({filter:/.*/,namespace:'assets'},()=>({contents:JSON.stringify(manifest),loader:'json'}))
  }}]
})
console.log('PinLab · '+web.size+' tệp web đã đóng gói cho Worker')
