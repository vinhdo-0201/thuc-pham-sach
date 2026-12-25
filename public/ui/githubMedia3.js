// Public Pages serves media bytes under the same origin as the WebGL canvas.
// GitHub's listing supplies names only. Never use a remote download URL or token.
export const mediaRepo='vinhdo-0201/thuc-pham-sach';
export const folder=kind=>'https://github.com/'+mediaRepo+'/upload/main/docs/media/'+kind;
const formats={tv:/\.(mp4|m4v|webm)$/i,music:/\.mp3$/i};
const root=new URL('../media/',import.meta.url);
export const onPages=root.origin==='https://vinhdo-0201.github.io';
export function playlist(kind,names){
  if(!Array.isArray(names)||!Object.hasOwn(formats,kind))return [];
  return names.filter(name=>typeof name==='string'&&!/^[.]|[\/\\\x00-\x1f]/.test(name)&&formats[kind].test(name))
    .map(name=>({name,url:new URL(kind+'/'+encodeURIComponent(name),root).href}));
}
export function fromFolder(kind,items){
  if(!Array.isArray(items))return [];
  const files=items.filter(f=>f?.type==='file'&&f.size>0&&typeof f.name==='string'&&/^[0-9a-f]{40}$/.test(f.sha));
  const revisions=new Map(files.map(f=>[f.name,f.sha]));
  let list=playlist(kind,[...revisions.keys()]).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}));
  if(kind==='tv'&&list.length>1)list=list.filter(e=>e.name!=='Cho-tuoi.mp4');
  return list.map(e=>({...e,url:e.url+'?v='+revisions.get(e.name).slice(0,12)}));
}
export async function readFolder(kind,signal,force=false){
  if(!onPages||!Object.hasOwn(formats,kind))return null;
  const key='thuc-pham-sach:media:'+kind;
  let cached;
  try{cached=JSON.parse(localStorage.getItem(key))}catch{}
  if(!force&&cached?.at>Date.now()-180000&&Array.isArray(cached.files))return fromFolder(kind,cached.files);
  try{
    const url='https://api.github.com/repos/'+mediaRepo+'/contents/docs/media/'+kind+'?ref=main';
    const response=await fetch(url,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
    if(!response.ok)throw Error('folder');
    const list=await response.json();
    if(!Array.isArray(list))throw Error('folder');
    const files=list.map(({type,size,name,sha})=>({type,size,name,sha}));
    try{localStorage.setItem(key,JSON.stringify({at:Date.now(),files}))}catch{}
    return fromFolder(kind,files);
  }catch{
    return Array.isArray(cached?.files)?fromFolder(kind,cached.files):null;
  }
}
