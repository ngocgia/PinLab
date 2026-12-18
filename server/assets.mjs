import {readdir,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,join} from 'node:path'
import {createHash} from 'node:crypto'

const root=fileURLToPath(new URL('../web/',import.meta.url))
const types=new Map(Object.entries({
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml',
  '.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'
}))

// URL paths only select an entry in this manifest. Never open request paths.
export async function loadAssets(){
  const assets=new Map()
  async function walk(dir,prefix){
    for(const file of await readdir(dir,{withFileTypes:true})){
      if(file.name.startsWith('.')||file.isSymbolicLink())continue
      const path=join(dir,file.name),url=prefix+'/'+file.name
      if(file.isDirectory()){await walk(path,url);continue}
      const type=types.get(extname(file.name))
      if(!type||!file.isFile())continue
      const bytes=await readFile(path)
      const etag='"'+createHash('sha256').update(bytes).digest('hex')+'"'
      assets.set(url,{bytes,type,etag})
    }
  }
  await walk(root,'')
  return assets
}
