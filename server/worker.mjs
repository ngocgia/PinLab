// The hosted environment exposes fetch instead of a listening HTTP socket.
import {createApp} from './app.mjs'
import manifest from 'pinlab:assets'

const assets=new Map(manifest.map(([path,asset])=>{
  if(asset.base64)asset.bytes=Uint8Array.from(atob(asset.base64),ch=>ch.charCodeAt(0))
  return [path,asset]
}))
export default {fetch:createApp(assets,'worker')}
