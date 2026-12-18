import {withProjectCatalog} from '../web/core/catalog.mjs'
import {readProject} from '../web/core/project.mjs'
import {validate,blocking,suggestPins} from '../web/core/validate.mjs'
import {generate} from '../web/core/generate.mjs'
import {archive} from '../web/core/archive.mjs'

export const operations=new Set(['validate','suggest','generate','archive'])

export function projectResponse(operation,text){
  // Keep this block synchronous. No project-specific state survives the request.
  return withProjectCatalog(()=>{
    let p
    try{p=readProject(text)}
    catch{return Response.json({error:'INVALID_PROJECT',message:'Cần tệp JSON dự án PinLab V2 hợp lệ.'},{status:400})}
    if(operation==='validate'){
      const issues=validate(p)
      return Response.json({valid:!blocking(issues),issues})
    }
    if(operation==='suggest')return Response.json(suggestPins(p))
    const result=generate(p)
    if(blocking(result.issues))return Response.json({error:'WIRING_CONFLICT',issues:result.issues},{status:422})
    if(operation==='generate')return Response.json(result)
    return new Response(archive(result.ino,result.ini),{headers:{
      'Content-Type':'application/zip',
      'Content-Disposition':'attachment; filename="PinLab.zip"'
    }})
  })
}
