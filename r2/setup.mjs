import {readFile,writeFile} from 'node:fs/promises';
import {mediaOrigin} from '../public/ui/r2Config3.js';
const input=process.argv[2]?.replace(/\/$/,'');
if(input!=='off'&&!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(input||''))throw Error('Nhập URL HTTPS gốc của Worker hoặc off');
const url=input==='off'?'':new URL(input).origin;
if(url){
  const res=await fetch(url+'/playlist.json',{redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok||res.headers.get('access-control-allow-origin')!=='*')throw Error('Kiểm tra Worker và CORS');
  const data=await res.json();
  for(const k of ['tv','music'])console.log(k,data[k].map(f=>f.name));
}
for(const file of ['docs/index.html','docs/cho-3d/index.html']){
  const html=await readFile(file,'utf8');
  const next=html.replace(/(media-src|connect-src) [^;"]+/g,s=>
    [...s.split(' ').filter(v=>v!==mediaOrigin),url].filter(Boolean).join(' '));
  await writeFile(file,next);
}
for(const dir of ['public','docs'])await writeFile(dir+'/ui/r2Config3.js','export const mediaOrigin = '+JSON.stringify(url)+';\n');
console.log('TV 3D',url||'GitHub');
