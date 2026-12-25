// Run only when the native video element cannot produce frames.
export async function compatibleVideo(entry,signal,notify,webm=false){
  let file=entry.file;
  if(!file){
    notify('Đang tải video để chuyển định dạng…');
    const response=await fetch(entry.url,{mode:'same-origin',signal,credentials:'omit'});
    if(!response.ok)throw Error(response.status===404?'missing':'network');
    file=await response.blob();
  }
  signal.throwIfAborted();
  if(!file.size)throw Error('video');
  notify('Đang tải bộ chuyển video…');
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./videoWorker3.js?v=1',import.meta.url));
    const stop=()=>{signal.removeEventListener('abort',cancel);worker.terminate()};
    const fail=error=>{stop();reject(error)};
    const cancel=()=>fail(signal.reason);
    signal.addEventListener('abort',cancel,{once:true});
    worker.onerror=()=>fail(Error('decoder'));
    worker.onmessageerror=()=>fail(Error('video'));
    worker.onmessage=({data})=>{
      if(data.error)return fail(Error(data.error));
      if(data.bytes){
        stop();
        resolve(new Blob([data.bytes],{type:webm?'video/webm':'video/mp4'}));
      }else notify('Đang chuyển video trên máy · '+data.percent+'%');
    };
    try{worker.postMessage({file,ext:entry.name.split('.').pop().toLowerCase(),webm})}
    catch(err){fail(err)}
  });
}
