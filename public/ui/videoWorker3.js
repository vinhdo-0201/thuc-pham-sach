// A dedicated worker per conversion. Only the two pinned decoder files are
// fetched here. Input and output stay in this browser, including local files.
const integrity={
  js:'sha384-sKfkiFtvUk+vexk+0EUhEh366190/4WpgUAsUvaxEfyg7+E1Zt5Y5hrsU808g8Q9',
  wasm:'sha384-U1VDhkPYrM3wTCT4/vjSpSsKqG/UjljYrYCI4hBSJ02svbCkxuCi6U6u/peg5vpW'
};
async function moduleBytes(ext){
  for(const host of ['https://cdn.jsdelivr.net/npm','https://unpkg.com']){
    const url=host+'/@ffmpeg/core@0.12.10/dist/umd/ffmpeg-core.'+ext;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),60000);
    try{
      const response=await fetch(url,{integrity:integrity[ext],signal:controller.signal,
        referrerPolicy:'no-referrer',credentials:'omit',cache:'force-cache'});
      if(response.ok)return await response.arrayBuffer();
    }catch{}finally{clearTimeout(timer)}
  }
  throw Error('decoder');
}

async function loadDecoder(){
  const [js,wasmBinary]=await Promise.all([moduleBytes('js'),moduleBytes('wasm')]);
  const script=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
  try{importScripts(script)}finally{URL.revokeObjectURL(script)}
  return self.createFFmpegCore({wasmBinary});
}
self.onmessage=async({data:{file,ext,webm}})=>{
  let stage='decoder';
  try{
    const ff=await loadDecoder();
    stage='video';
    // Mount the Blob read-only. Avoid an extra full copy of the input in WASM.
    const name='input.'+(/^[a-z0-9-]+$/.test(ext)?ext:'bin');
    ff.FS.mkdir('/source');
    ff.FS.mount(ff.FS.filesystems.WORKERFS,{blobs:[{name,data:file}]},'/source');
    const output=webm?'video.webm':'video.mp4';
    let last=-1;
    ff.setProgress(({progress})=>{
      const percent=Math.max(0,Math.min(99,Math.floor(progress*100)));
      if(Number.isFinite(percent)&&percent>last){last=percent;postMessage({percent})}
    });
    const format=webm?['-c:v','libvpx','-deadline','realtime','-cpu-used','8','-b:v','1200k','-c:a','libopus']:
      ['-c:v','libx264','-crf','23','-preset','ultrafast','-c:a','aac'];
    const result=ff.exec('-hide_banner','-loglevel','error','-protocol_whitelist','file','-threads','1',
      '-i','/source/'+name,'-map','0:V:0','-map','0:a:0?','-map_metadata','-1','-map_chapters','-1',
      '-vf',"scale='min(1920,iw)':'min(1080,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
      '-pix_fmt','yuv420p',...format,'-ac','2','-ar','48000','-b:a','96k','-threads','1',output);
    if(result!==0)throw Error('video');
    const bytes=ff.FS.readFile(output);
    if(!bytes.length)throw Error('video');
    postMessage({bytes},[bytes.buffer]);
  }catch{postMessage({error:stage})}
};
