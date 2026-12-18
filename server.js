import {parseArgs} from 'node:util'
import {createNodeServer} from './server/node.mjs'

const {values}=parseArgs({options:{host:{type:'string'},port:{type:'string'},dev:{type:'boolean'},strictPort:{type:'boolean'}}})
const port=Number(values.port??process.env.PORT??3000)
const host=values.host??process.env.HOST??'127.0.0.1'
if(!Number.isInteger(port)||port<0||port>65535)throw Error('PORT không hợp lệ')
const server=await createNodeServer({dev:values.dev})
server.listen(port,host,()=>console.log('PinLab · http://'+host+':'+server.address().port))
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>server.close())
