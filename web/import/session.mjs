// Each analysis owns a disposable Worker. No ProjectV2 or storage access here.
export const MiB=1024*1024
export const limits={bin:32*MiB,zip:25*MiB,expanded:100*MiB,files:2000,text:2*MiB}
export function checkSize(kind,n){
  if(!['bin','zip'].includes(kind)||!Number.isSafeInteger(n)||n<=0)throw Error('Tệp trống hoặc định dạng không hỗ trợ.')
  if(n>limits[kind])throw Error(`${kind.toUpperCase()} vượt giới hạn ${limits[kind]/MiB} MiB.`)
}
export async function sha256(bytes){
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
}

export function importSession(receive,create=()=>new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})){
  let current,timer
  function cancel(){
    clearTimeout(timer)
    current?.terminate()
    current=null
  }
  function start(request){
    cancel()
    const worker=current=create()
    function update(event){
      if(current!==worker)return
      if(event.type==='commit')timerReset()
      if(event.type==='error')cancel()
      if(event.type==='ready')clearTimeout(timer)
      receive(event)
    }
    worker.onmessage=({data})=>update(data)
    worker.onerror=()=>update({type:'error',message:'Không mở được bộ đọc. Hãy tải lại trang bằng trình duyệt mới.'})
    function timerReset(){
      clearTimeout(timer)
      timer=setTimeout(()=>update({type:'error',message:'Đã dừng vì quá 60 giây không có tiến triển. Hãy thử tệp nhỏ hơn hoặc tải ZIP thủ công.'}),60000)
    }
    timerReset()
    worker.postMessage(request)
  }
  return {start,cancel,extract:index=>current?.postMessage({kind:'extract',index}),preview:path=>current?.postMessage({kind:'preview',path})}
}
