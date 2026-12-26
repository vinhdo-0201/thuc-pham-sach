// Public Pages serves media bytes under the same origin as the WebGL canvas.
// GitHub's listing supplies names only. Never use a remote download URL or token.
import {mediaName} from './videoFormats3.js?v=20261226-aisle12';
export const mediaRepo='vinhdo-0201/thuc-pham-sach';
export const folder=kind=>'https://github.com/'+mediaRepo+'/upload/main/docs/media/'+kind;
const root=new URL('../media/',import.meta.url);
export const onPages=root.origin==='https://vinhdo-0201.github.io';
export function playlist(kind,names){
  if(!Array.isArray(names))return [];
  return names.filter(name=>mediaName(kind,name))
    .map(name=>({name,url:new URL(kind+'/'+encodeURIComponent(name),root).href}));
}
export function fromFolder(kind,items){
  if(!Array.isArray(items))return [];
  const files=items.filter(f=>f?.type==='file'&&f.size>0&&typeof f.name==='string'&&/^[0-9a-f]{40}$/.test(f.sha));
  const revisions=new Map(files.map(f=>[f.name,f.sha]));
  let list=playlist(kind,[...revisions.keys()]).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}));
  if(kind==='tv'&&list.length>1)list=list.filter(e=>e.name!=='Cho-tuoi.mp4');
  return list.map(e=>({...e,sha:revisions.get(e.name),url:e.url+'?v='+revisions.get(e.name).slice(0,12)}));
}
// Pair a prepared MP4 only with the exact source revision used to create it.
// A new upload with the same name must not play an old conversion.
export function withCompat(entries,compat){
  const available=new Set(Object.values(compat||{}).filter(sha=>typeof sha==='string'&&/^[0-9a-f]{40}$/.test(sha)));
  return entries.map(entry=>{
    const sha=entry.sha||compat?.[entry.name];
    if(!available.has(sha))return entry;
    return {...entry,compat:new URL('compat/'+sha+'.mp4',root).href};
  });
}
export async function readFolder(kind,signal,force=false,published){
  if(kind!=='tv'&&kind!=='music')return null;
  const key='thuc-pham-sach:media:'+kind;
  // A new Pages playlist must invalidate an older folder listing, even
  // during the cache window or when GitHub is temporarily unreachable.
  const release=Array.isArray(published)?JSON.stringify(published):null;
  let cached;
  try{cached=JSON.parse(localStorage.getItem(key))}catch{}
  const matches=Array.isArray(cached?.files)&&(!release||cached.release===release);
  if(!force&&matches&&cached.at>Date.now()-180000)return fromFolder(kind,cached.files);
  try{
    const url='https://api.github.com/repos/'+mediaRepo+'/contents/docs/media/'+kind+'?ref=main&v='+Math.floor(Date.now()/180000);
    const response=await fetch(url,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
    if(!response.ok)throw Error('folder');
    const list=await response.json();
    if(!Array.isArray(list))throw Error('folder');
    const files=list.map(({type,size,name,sha})=>({type,size,name,sha}));
    try{localStorage.setItem(key,JSON.stringify({at:Date.now(),files,release}))}catch{}
    return fromFolder(kind,files);
  }catch{
    return matches?fromFolder(kind,cached.files):null;
  }
}
