import {createTemplate} from '../core/templates.mjs'
import {assertProject,newId} from '../core/project.mjs'

// Only request a public template ID. User projects, drafts and files stay local.
export async function loadTemplate(id,request=globalThis.fetch){
  try{
    const res=await request('./api/v1/templates/'+encodeURIComponent(id),{
      credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(2500)
    })
    if(!res.ok)throw Error()
    const p=assertProject(await res.json())
    // Even a cached template must never reuse a saved project's identity.
    p.projectId=newId()
    return p
  }catch{
    return createTemplate(id)
  }
}
