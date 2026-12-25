import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,mkdir,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {television} from '../public/ui/media3.js';
import {frontZ,backZ,street,lobby,unloading} from '../public/ui/plan3.js';
import {soundLevel,speakerGain} from '../public/ui/roomSound3.js';
import {fromFolder,folder,readFolder} from '../public/ui/githubMedia3.js';
import {publishMedia} from '../local/media.mjs';

test('Ngoài cửa trước và sau đều im lặng. Bước vào trong, càng gần TV càng nghe rõ',()=>{
  const gain=p=>speakerGain(p,television);
  for(const point of [street,unloading,{x:0,z:frontZ},{x:0,z:backZ},{x:16,z:0},null])assert.equal(gain(point),0);
  const edge=gain({x:0,z:frontZ-.05});
  assert.ok(edge>0&&edge<.001);
  assert.ok(gain(lobby)>edge&&gain(lobby)<gain(television));
  assert.equal(gain(television),1);
  for(let d=1;d<12;d++){
    assert.ok(gain({...television,x:television.x-d})<gain({...television,x:television.x-d+1}));
  }
});

test('Giữ mức âm lượng và lựa chọn tắt tiếng qua cửa, không đổi thời gian hay tốc độ phát',()=>{
  const el={playbackRate:1,currentTime:48.2,volume:1,muted:false};
  const s=soundLevel(el,.65,false);
  assert.ok(el.muted);
  s.distance(.5);assert.equal(el.volume,.325);assert.ok(!el.muted);
  s.set(.8);assert.equal(el.volume,.4);
  s.toggle();s.distance(0);s.distance(1);assert.ok(el.muted);
  s.toggle();assert.equal(el.volume,.8);assert.ok(!el.muted);
  s.distance(0);assert.equal(el.volume,0);assert.ok(el.muted);assert.equal(s.level,.8);
  assert.equal(el.playbackRate,1);assert.equal(el.currentTime,48.2);
  s.dispose();
});

test('Chỉ nhận tệp đúng loại trong thư mục GitHub, mã hóa tên và thay phim mẫu bằng video riêng',()=>{
  const file=name=>({name,type:'file',size:1,sha:'a'.repeat(40),download_url:'https://invalid.example/file'});
  const entries=['Cho-tuoi.mp4','Quầy #2.mp4','10.MP3','2.mp3','../evil.mp3','.an.mp3','README.md'].map(file);
  entries.push({...file('x.mp3'),type:'dir'},{...file('r.mp3'),size:0},{...file('z.mp3'),sha:'bad'});
  const music=fromFolder('music',entries),tv=fromFolder('tv',entries);
  assert.deepEqual(music.map(x=>x.name),['2.mp3','10.MP3']);
  assert.deepEqual(tv.map(x=>x.name),['Quầy #2.mp4']);
  assert.ok(tv[0].url.endsWith('/media/tv/'+encodeURIComponent('Quầy #2.mp4')+'?v=aaaaaaaaaaaa'));
  assert.equal(folder('music'),'https://github.com/vinhdo-0201/thuc-pham-sach/upload/main/docs/media/music');
  assert.match(folder('tv'),/\/main\/docs\/media\/tv$/);
});

test('Danh sách Pages mới thay bộ nhớ đệm cũ cả khi GitHub tạm thời không phản hồi',async t=>{
  const stored=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)
  }});
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  });
  let available=true;
  const read=t.mock.method(globalThis,'fetch',async url=>{
    if(!available)throw Error('offline');
    const name=url.includes('/music?')?'01.mp3':'old.mp4';
    return {ok:true,json:async()=>[{name,type:'file',size:10,sha:'b'.repeat(40)}]};
  });
  for(const [kind,oldName,newName] of [['tv','old.mp4','01.mp4'],['music','01.mp3','02.mp3']]){
    available=true;
    const load=names=>readFolder(kind,new AbortController().signal,false,names);
    assert.equal((await load([oldName]))[0].name,oldName);
    const calls=read.mock.callCount();
    assert.equal((await load([oldName]))[0].name,oldName);
    assert.equal(read.mock.callCount(),calls);
    available=false;
    assert.equal(await load([oldName,newName]),null);
    assert.equal(read.mock.callCount(),calls+1);
  }
});

test('Dựng Pages nhiều lần vẫn giữ tệp đưa thẳng vào docs và loại bản nguồn đã gỡ',async t=>{
  const root=await mkdtemp(join(tmpdir(),'ktp-media-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const out=join(root,'docs');
  await mkdir(join(root,'music'));await mkdir(join(out,'music'),{recursive:true});
  await writeFile(join(root,'music','a.mp3'),'source');
  await writeFile(join(out,'music','b.mp3'),'direct');
  await publishMedia(root,out);
  await unlink(join(root,'music','a.mp3'));
  for(let i=0;i<2;i++)await publishMedia(root,out);
  assert.equal(await readFile(join(out,'music','b.mp3'),'utf8'),'direct');
  assert.deepEqual(JSON.parse(await readFile(join(out,'playlist.json'))).music,['b.mp3']);
  assert.deepEqual(JSON.parse(await readFile(join(root,'playlist.json'))).music,[]);
});
