import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../r2/worker.mjs';
const MEDIA={
 list:async({prefix})=>({objects:['tv/a.mp4','tv/private.txt','music/b.mp3'].filter(k=>k.startsWith(prefix)).map(key=>({key,size:5,etag:'v1'}))}),
 head:async()=>({size:5,httpEtag:'"v1"',etag:'v1'}),
 get:async(k,{range:r})=>({body:'abcde'.slice(r.offset,r.offset+r.length)})
};
const run=(path,method='GET',range)=>worker.fetch(new Request('https://example.org/'+path,{method,headers:range?{Range:range}:{}}),{MEDIA});
test('R2 read only playlist',async()=>{
 const data=await (await run('playlist.json')).json();
 assert.deepEqual(data.tv,[{name:'a.mp4',etag:'v1'}]);
 assert.equal(data.music[0].name,'b.mp3');
 assert.equal((await run('tv/a.mp4','PUT')).status,405);
 assert.equal((await run('tv/sub/x.mp4')).status,404);
});
test('TV seek and iOS probe',async()=>{
 const res=await run('tv/a.mp4','GET','bytes=0-1');
 assert.equal(res.status,206);assert.equal(res.headers.get('Content-Range'),'bytes 0-1/5');
 assert.equal(await res.text(),'ab');
 assert.equal(await (await run('music/b.mp3','GET','bytes=-2')).text(),'de');
 assert.equal((await run('tv/a.mp4','GET','bytes=7-')).status,416);
});
