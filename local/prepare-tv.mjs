// Optional offline preparation for big/slow-to-decode videos on GitHub Pages.
// Run from the repo root. Originals are read-only. FFmpeg writes a separate MP4.
import {mkdir,readFile,writeFile,rename,rm,lstat} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {library,sourceId,indexCompat} from './media.mjs';

const root='docs/media',dir=join(root,'compat');
const list=await library(root);
const selected=process.argv.slice(2);
for(const name of selected)if(!list.tv.includes(name))throw Error('Không tìm thấy video trong docs/media/tv — '+name);
const jobs=selected.length?selected:list.tv.filter(name=>name!=='Cho-tuoi.mp4');
await mkdir(dir,{recursive:true});
for(const name of jobs){
  const file=join(root,'tv',name);
  const sha=await sourceId(file),out=join(dir,sha+'.mp4');
  const existing=await lstat(out).catch(e=>{if(e.code!=='ENOENT')throw e});
  if(existing?.isFile()&&existing.size>0)continue;
  const tmp=join(dir,'.'+sha+'-'+process.pid+'.mp4');
  try{
    const result=spawnSync('ffmpeg',['-nostdin','-v','error','-n','-protocol_whitelist','file','-i',file,
      '-map','0:V:0','-map','0:a:0?','-vf',"scale='min(1920,iw)':'min(1080,ih)':flags=lanczos:force_original_aspect_ratio=decrease:force_divisible_by=2",
      '-pix_fmt','yuv420p','-c:v','libx264','-preset','fast','-crf','23','-g','60','-threads','4',
      '-c:a','aac','-b:a','96k','-ac','2','-movflags','+faststart','-map_metadata','-1','-map_chapters','-1',tmp],
      {stdio:['ignore','inherit','inherit']});
    if(result.error)throw result.error;
    if(result.status!==0||!(await lstat(tmp)).size)throw Error('FFmpeg không chuyển được video');
    if(await sourceId(file)!==sha)throw Error('Tệp nguồn đã thay đổi');
    await rename(tmp,out);
    console.log('Đã chuẩn bị',name);
  }catch(e){
    console.error(name,e.message);process.exitCode=1;
  }finally{await rm(tmp,{force:true})}
}
const manifest=join(root,'playlist.json');
const old=await readFile(manifest,'utf8').then(JSON.parse).catch(err=>{if(err.code!=='ENOENT')throw err;return {}});
list.managed=old.managed||{tv:old.tv||[],music:old.music||[]};
await indexCompat(root,list);
await writeFile(manifest,JSON.stringify(list,null,2)+'\n');
