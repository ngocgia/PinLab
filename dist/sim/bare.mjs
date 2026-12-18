// An ephemeral chip without peripherals is never accepted by ProjectV2 storage.
export function bareBoard(id){
  if(!['s3','c3'].includes(id))throw Error('Thiếu chip cho trình mô phỏng.')
  return {standalone:true,board:{id,revision:'unknown'},modules:[],buses:[]}
}
