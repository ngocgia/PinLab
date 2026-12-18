// Save only on user action. No firmware or new keys enter the circuit store.
export async function draft(action='get',value){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('PinLabFirmware',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('drafts')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts',action==='get'?'readonly':'readwrite')
      const store=tx.objectStore('drafts')
      const req=action==='get'?store.get('latest'):action==='clear'?store.delete('latest'):store.put(value,'latest')
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}
