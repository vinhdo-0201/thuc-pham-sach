import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {File} from 'node:buffer';
import {allowed,publishMedia,sourceId} from '../local/media.mjs';
import {videoType,videoAccept} from '../public/ui/videoFormats3.js';
import {playlist,fromFolder,withCompat} from '../public/ui/githubMedia3.js';
import {compatibleVideo} from '../public/ui/videoCompat3.js';
import {createMedia} from '../public/ui/media3.js';

test('Cùng bộ lọc video ở trình chọn, GitHub và máy chủ. Không nhận lệnh, tệp ẩn hay đường dẫn',()=>{
  const formats=['mp4','mov','m4v','mkv','avi','wmv','webm','flv','ogg','ogv','3gp','3g2','mpg','mpeg','mts','ts','m2ts','hevc','h265','mxf','vob','av1'];
  const names=formats.map(ext=>'Đoạn #2 (bản mới).'+ext.toUpperCase());
  for(const [i,name] of names.entries()){
    assert.ok(allowed('tv',name)&&videoType(name)&&videoAccept.includes('.'+formats[i]));
    assert.ok(!allowed('music',name));
  }
  const invalid=['movie.mp4.exe','file.js','../a.mov','a/b.mkv','.test.mp4','.git','a.m3u8','x.mp3','a\\b.ts',''];
  assert.deepEqual(playlist('tv',names.concat(invalid)).map(f=>f.name),names);
  assert.deepEqual(playlist('music',names.concat(invalid)).map(f=>f.name),['x.mp3']);
});

test('Ghép đúng MP4 theo nội dung Git. Tệp mới cùng tên không dùng lại hình cũ',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tv-versions-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const source=join(dir,'src'),out=join(dir,'out'),name='MU Đần (1).mp4';
  await mkdir(source);await mkdir(join(out,'tv'),{recursive:true});await mkdir(join(out,'compat'));
  const file=join(out,'tv',name);
  await writeFile(file,'hello\n');
  const sha=await sourceId(file);
  assert.equal(sha,'ce013625030ba8dba906f756967f9e9ca394464a');
  await writeFile(join(out,'compat',sha+'.mp4'),'prepared');
  await publishMedia(source,out);
  const manifest=()=>readFile(join(out,'playlist.json'),'utf8').then(JSON.parse);
  const old=await manifest();
  assert.deepEqual(old.tv,[name]);assert.deepEqual(old.compat,{[name]:sha});
  const found=hash=>fromFolder('tv',[{type:'file',name,size:100,sha:hash}]);
  assert.ok(withCompat(found(sha),old.compat)[0].compat.endsWith('/compat/'+sha+'.mp4'));
  assert.ok(withCompat(playlist('tv',old.tv),old.compat)[0].compat.endsWith('/compat/'+sha+'.mp4'));
  assert.equal(withCompat(found(sha),{[name]:'../malicious'})[0].compat,undefined);
  const renamed={...found(sha)[0],name:'MU.mp4'};
  assert.equal(withCompat([renamed],old.compat)[0].compat,withCompat(found(sha),old.compat)[0].compat);
  await writeFile(file,'later');
  assert.equal(withCompat(found(await sourceId(file)),old.compat)[0].compat,undefined);
  await publishMedia(source,out);
  assert.equal((await manifest()).compat,undefined);
  assert.equal(await readFile(file,'utf8'),'later');
});

function workerFixture(t){
  const workers=[];
  const previous=globalThis.Worker;
  globalThis.Worker=class{
    constructor(url){assert.ok(url.pathname.endsWith('/videoWorker3.js'));workers.push(this)}
    postMessage(data){this.input=data}
    terminate(){this.terminated=true}
    emit(data){this.onmessage({data})}
  };
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker});
  return workers;
}
test('Chuyển tệp trên máy không gửi tệp qua mạng. Hủy công việc giải phóng worker',async t=>{
  const workers=workerFixture(t);
  const file=new File(['e'],'Máy quay.MKV');
  const ctrl=new AbortController(),status=[];
  const result=compatibleVideo({file,name:file.name},ctrl.signal,text=>status.push(text));
  assert.equal(workers[0].input.file,file);assert.equal(workers[0].input.ext,'mkv');
  workers[0].emit({percent:60});assert.match(status.at(-1),/60%/);
  ctrl.abort();await assert.rejects(result,{name:'AbortError'});assert.ok(workers[0].terminated);
});

test('Video chỉ phát tiếng kích hoạt chuyển đổi, hủy khi đổi bài và phát lại bản đúng',async t=>{
  const workers=workerFixture(t),els=[],previous=globalThis.fetch;
  const next=()=>new Promise(resolve=>setImmediate(resolve));
  t.after(()=>{globalThis.fetch=previous;delete globalThis.document;delete globalThis.Option});
  const element=()=>({paused:true,readyState:0,currentTime:0,videoWidth:0,canPlayType:()=> 'probably',
    setAttribute(){},removeAttribute(key){delete this[key]},replaceChildren(){},add(){},
    load(){this.error=null;this.readyState=0},pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}});
  const sections=['tv','music'].map(channel=>{
    const fields={};
    return {dataset:{channel},querySelector:key=>fields[key]??=element(),querySelectorAll:()=>Object.values(fields)};
  });
  const drawer={querySelectorAll:()=>sections,querySelector:()=>element()};
  globalThis.document={createElement:()=>{const el=element();els.push(el);return el}};
  globalThis.Option=class{};
  globalThis.fetch=async()=>({ok:true,json:async()=>({tv:['a.mp4','b.mkv'],music:[]}),blob:async()=>new Blob(['file'])});
  function listen(el,type,fn){
    const first=el['on'+type];
    el['on'+type]=(...args)=>{first?.(...args);fn(...args)};
  }
  const media=createMedia({querySelector:()=>drawer},listen,()=>{},new AbortController().signal);
  t.after(()=>media.dispose());
  await next();
  const [v]=els,select=sections[0].querySelector('select');
  v.readyState=2;v.onloadeddata();await next();
  assert.equal(workers.length,1);
  select.selectedIndex=1;select.onchange();
  assert.ok(workers[0].terminated);assert.match(v.src,/b\.mkv$/);
  v.error={code:4};v.onerror();await next();
  assert.equal(workers.length,2);
  workers[1].emit({bytes:new Uint8Array([1,2,3])});await next();
  assert.match(v.src,/^blob:/);assert.equal(v.paused,false);assert.ok(v.loop);
  v.videoWidth=256;v.readyState=2;v.onloadeddata();assert.equal(workers.length,2);
});
