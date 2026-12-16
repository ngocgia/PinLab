import {problem} from '../language.mjs'

// A single run owns its own file system. Imported sketches never receive a host path.
export function virtualCard(m,input,report){
  let mounted=false,generation=0,used=0
  const files=new Map()
  const bytes=s=>new TextEncoder().encode(s).length
  const quota=()=>Math.min(65536,input.capacity*1024)
  function connected(){
    if(input.removed&&mounted){mounted=false;generation++}
    return mounted
  }
  function status(){
    const desc=connected()?input.capacity+' KiB · '+files.size+' tệp · '+used+' B':input.removed?'Đã tháo thẻ':'Cần SD.begin()'
    report(m,desc,Math.round(used/quota()*100))
  }
  return {
    begin(){generation++;mounted=!input.removed;status();return +mounted},
    size(){return connected()?input.capacity*1024:0},
    status,
    open([path,mode='r'],l){
      if(!connected())problem(l,'Thẻ chưa gắn hoặc chưa khởi tạo.')
      if(typeof path!=='string'||!/^\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,47}$/.test(path)||!['w','r','a'].includes(mode))problem(l,'Dùng đường dẫn ảo /ten.txt và FILE_READ, FILE_WRITE hoặc FILE_APPEND.')
      if(!files.has(path)){
        if(mode==='r')problem(l,'Không có tệp trên thẻ ảo.')
        if(files.size>=16)problem(l,'Thẻ ảo tối đa 16 tệp.')
        files.set(path,'')
      }
      if(mode==='w'){used-=bytes(files.get(path));files.set(path,'')}
      status()
      return {kind:'File',args:{path,mode,generation,offset:0,closed:false}}
    },
    call(file,method,args,l){
      if(!connected()||file.generation!==generation||file.closed)problem(l,'Tệp đã đóng hoặc thẻ đã tháo.')
      const data=files.get(file.path)
      if(method==='close'){file.closed=true;return 0}
      if(method==='size')return bytes(data)
      if(method==='available')return bytes(data.slice(file.offset))
      if(method==='readString'){const out=data.slice(file.offset);file.offset=data.length;return out}
      if(method==='read')return file.offset<data.length?data.charCodeAt(file.offset++):-1
      if(['print','println'].includes(method)){
        if(file.mode==='r')problem(l,'Tệp đang ở chế độ chỉ đọc.')
        const value=String(args[0]??'')+(method==='println'?'\r\n':'')
        const n=bytes(value)
        if(n+used>quota())problem(l,'Thẻ ảo đầy. Tối đa '+quota()+' byte mỗi lượt.')
        files.set(file.path,data+value);used+=n;file.offset=data.length+value.length
        status();return n
      }
      problem(l,'Chưa hỗ trợ File.'+method+'().')
    }
  }
}
