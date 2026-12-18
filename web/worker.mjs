import {createEngine} from './sim/protocol.mjs'

const engine=createEngine(frame=>self.postMessage(frame))
self.onmessage=({data})=>engine.receive(data)
setInterval(()=>engine.heartbeat(),1000)
