import {review} from './review.mjs'
self.onmessage=({data})=>{
  try{self.postMessage(review(data.sources,data.item,data.target))}
  catch(error){self.postMessage({issues:[{message:error.message}],rows:[],notices:[]})}
}
