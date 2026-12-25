// Only published files in the two dedicated prefixes are readable.
const types={mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mp3:'audio/mpeg'};
function mime(key){
  const m=/^(tv|music)\/([^.\/\\\x00-\x1f][^\/\\\x00-\x1f]*\.(mp4|m4v|webm|mp3))$/i.exec(key);
  if(!m||!key.startsWith(m[1].toLowerCase()+'/'))return;
  const ext=m[3].toLowerCase();
  if((m[1]==='music')===(ext==='mp3'))return types[ext];
}
async function list(bucket,kind){
  let cursor;
  const files=[];
  do{
    const page=await bucket.list({prefix:kind+'/',delimiter:'/',cursor});
    for(const f of page.objects)if(f.size&&mime(f.key))files.push({name:f.key.slice(kind.length+1),etag:f.etag});
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  return files.sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}));
}
export default {async fetch(req,{MEDIA}){
  const headers=new Headers({'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers':'Range','Access-Control-Expose-Headers':'Content-Range, Accept-Ranges, ETag',
    'X-Content-Type-Options':'nosniff'});
  const reply=(status,body=null)=>new Response(req.method==='HEAD'?null:body,{status,headers});
  if(req.method==='OPTIONS')return reply(204);
  if(!['GET','HEAD'].includes(req.method))return reply(405);
  const path=new URL(req.url).pathname;
  if(path==='/playlist.json'){
    const [tv,music]=await Promise.all(['tv','music'].map(k=>list(MEDIA,k)));
    headers.set('Content-Type','application/json');
    headers.set('Cache-Control','no-store');
    return reply(200,JSON.stringify({tv,music}));
  }
  let key;
  try{key=decodeURIComponent(path.slice(1))}catch{return reply(400)}
  const type=mime(key);
  if(!type)return reply(404);
  const info=await MEDIA.head(key);
  if(!info?.size)return reply(404);
  const size=info.size,range=req.headers.get('range');
  let start=0,end=size-1;
  headers.set('Accept-Ranges','bytes');
  if(range){
    const m=/^bytes=(\d*)-(\d*)$/i.exec(range);
    if(m){
      start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
      if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
    }
    if(!m||start>end){
      headers.set('Content-Range','bytes */'+size);
      return reply(416);
    }
    headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  const length=end-start+1;
  let body;
  if(req.method==='GET'){
    const obj=await MEDIA.get(key,{range:{offset:start,length},onlyIf:{etagMatches:info.etag}});
    if(!obj?.body)return reply(obj?412:404);
    body=obj.body;
  }
  headers.set('Content-Type',type);
  headers.set('Content-Length',String(length));
  headers.set('ETag',info.httpEtag);
  headers.set('Cache-Control','public, max-age=0, must-revalidate');
  return reply(range?206:200,body);
}};
