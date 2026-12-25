// Only explicitly published formats, one directory deep. Never traverse
// symlinks or copy unrelated files into Pages or the downloadable archive.
import {lstat,readdir,mkdir,writeFile,copyFile,readFile,unlink} from 'node:fs/promises';
import path from 'node:path';

const types={tv:/\.(mp4|webm|m4v)$/i,music:/\.mp3$/i};
export const allowed=(folder,name)=>Object.hasOwn(types,folder)&&typeof name==='string'&&
  !/^[.]|[\/\\\x00-\x1f]/.test(name)&&types[folder].test(name);

export async function library(folder){
  const items={};
  for(const kind of Object.keys(types)){
    const dir=path.join(folder,kind);
    const stat=await lstat(dir).catch(e=>{if(e.code!=='ENOENT')throw e});
    if(!stat?.isDirectory()){items[kind]=[];continue}
    const entries=await readdir(dir,{withFileTypes:true});
    items[kind]=entries.filter(f=>f.isFile()&&allowed(kind,f.name)).map(f=>f.name)
      .sort((a,b)=>Number(a==='Cho-tuoi.mp4')-Number(b==='Cho-tuoi.mp4')||a.localeCompare(b,'vi',{numeric:true}));
    if(kind==='tv'&&items.tv.length>1)items.tv=items.tv.filter(f=>f!=='Cho-tuoi.mp4');
  }
  return items;
}
export async function publishMedia(src='public/media',out='docs/media'){
  const list=await library(src);
  const old=await readFile(path.join(out,'playlist.json'),'utf8').then(JSON.parse).catch(()=>({}));
  for(const [kind,files] of Object.entries(list)){
    await mkdir(path.join(out,kind),{recursive:true});
    for(const f of files)await copyFile(path.join(src,kind,f),path.join(out,kind,f));
    // Only prune previously published media names that left the source list.
    for(const f of (old.managed||old)[kind]||[])if(allowed(kind,f)&&!files.includes(f)){
      await unlink(path.join(out,kind,f)).catch(e=>{if(e.code!=='ENOENT')throw e});
    }
  }
  // Include uploads made directly on GitHub in the fallback playlist. Keep
  // separate ownership so a future build never prunes those uploads.
  const published=await library(out);
  if(JSON.stringify(published)!==JSON.stringify(list))published.managed=list;
  for(const [folder,items] of [[src,list],[out,published]]){
    await writeFile(path.join(folder,'playlist.json'),JSON.stringify(items,null,2)+'\n');
  }
}
export function mediaRange(header,size){
  if(!header)return {start:0,end:size-1,status:200};
  const m=/^bytes=(\d*)-(\d*)$/.exec(header);
  if(!m||!size||(!m[1]&&!m[2]))return null;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  return !Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=size?null:{start,end,status:206};
}
