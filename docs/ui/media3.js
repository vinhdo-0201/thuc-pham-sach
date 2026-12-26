import {mobile,group,box,plane,image} from './mesh3.js?v=20261226-aisle12';
import {Vector3} from './lib/three.core.min.js';
import {speakerGain,soundLevel} from './roomSound3.js?v=20261226-aisle12';
import {playlist,readFolder,onPages,withCompat} from './githubMedia3.js?v=20261226-aisle12';
import {mediaName} from './videoFormats3.js?v=20261226-aisle12';
import {compatibleVideo} from './videoCompat3.js?v=20261226-aisle12';
export {playlist};
import {mediaOrigin} from './r2Config3.js?v=20261226-aisle12';

export async function cloudList(origin,signal){
  if(!origin)return null;
  const ctl=new AbortController(),stop=()=>ctl.abort();
  signal.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,3500);
  try{
    const response=await fetch(origin+'/playlist.json',{signal:ctl.signal,credentials:'omit',redirect:'error',cache:'no-store'});
    if(!response.ok)return null;
    const data=await response.json(),out={};
    for(const kind of ['tv','music']){
      out[kind]=data[kind].filter(f=>mediaName(kind,f?.name)).map(({name,etag})=>({
        name,cloud:true,url:origin+'/'+kind+'/'+encodeURIComponent(name)+'?v='+encodeURIComponent(etag)
      }));
    }
    return out;
  }catch{return null}
  finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
}

// Suspend the screen over the front-right island, clear of its sign and the ceiling.
export const television={x:5.82,y:4.59,z:2.02,yaw:-.16,w:4.64,h:2.61};
const base=new URL('../media/',import.meta.url);
export function fitVideo(w,h,vw,vh){
  const scale=Math.min(w/vw,h/vh);
  return [(w-vw*scale)/2,(h-vh*scale)/2,vw*scale,vh*scale];
}
function standby(c,w,h,message){
  c.save();c.scale(w/960,h/540);w=960;h=540;
  const shade=c.createLinearGradient(0,0,w,h);
  shade.addColorStop(0,'#082c28');shade.addColorStop(1,'#166044');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.textAlign='center';c.fillStyle='#ccef86';c.font='bold 32px Inter,sans-serif';
  c.fillText('GÓC BẾP  /  TV',w/2,144);
  c.fillStyle='#fff4d7';c.font='bold 78px "Playfair Display",serif';c.fillText('Thực phẩm sạch',w/2,268);
  c.font='32px Inter,sans-serif';c.fillText(message||'Tươi ngon mỗi ngày',w/2,348,w-80);c.restore();
}
export function mountTV(world){
  const {x,y,z,yaw,w,h}=television;
  const tv=group(world,x,y,z,yaw,true);
  tv.noShadow=true;
  for(const s of [-1,1]){
    box(tv,s*1.28,1.32,-.14,.094,.96,.11,'#263733').finish='metal';
    box(tv,s*1.28,1.76,-.14,.31,.075,.31,'#34433e');
  }
  box(tv,0,0,-.085,w+.147,h+.147,.17,'#10181c',.044);
  box(tv,0,-h/2-.033,.001,w+.042,.024,.014,'#25343a');
  box(tv,w/2-.084,-h/2-.036,.011,.045,.009,.009,'#9dfa76').unlit=true;
  const pic=image(mobile?640:1920,mobile?360:1080,standby,true);
  pic.displayOnly=pic.stream=true;
  plane(tv,0,0,.006,w,h,pic).finish='screen';
  return {node:tv,pic};
}

// Intersect only the front of the physical panel, before stall hit testing.
const normal=new Vector3(Math.sin(television.yaw),0,Math.cos(television.yaw));
export function tvDistance(eye,ray){
  const {x,y,z,w,h}=television;
  const d=normal.dot(ray);if(d>=-.0001)return Infinity;
  const t=((x-eye.x)*normal.x+(z-eye.z)*normal.z)/d;
  if(t<0||Math.abs(eye.y+ray.y*t-y)>h/2)return Infinity;
  return Math.abs((eye.x+ray.x*t-x)*normal.z-(eye.z+ray.z*t-z)*normal.x)<w/2?t:Infinity;
}
function row(kind,title){
  return `<section data-channel="${kind}">
    <div class="av-line"><strong>${title}</strong><button data-av="loop" aria-label="Kiểu lặp · ${title}">Lặp danh sách</button></div>
    <div class="av-source"><select aria-label="Danh sách ${title}"></select>
</div>
    <div class="av-line"><button data-av="prev" aria-label="Bài trước · ${title}">‹</button>
      <button data-av="play">Phát</button><button data-av="next" aria-label="Bài sau · ${title}">›</button>
      <button data-av="mute">Bật tiếng</button><input type="range" min="0" max="100" aria-label="Âm lượng ${title}"></div>
    <div class="av-seek"><input type="range" min="0" max="1000" value="0" aria-label="Tua ${title}"><small>0:00</small></div>
    ${kind==='tv'?'<button data-av="repair" hidden title="Chuyển video trên máy nếu hình ảnh hoặc âm thanh gặp lỗi">Sửa lỗi hình hoặc tiếng</button>':''}
    <small class="av-note" role="status"></small></section>`;
}
export function mediaView(){
  return `<button class="media-toggle" aria-controls="media-player" aria-expanded="false">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <rect x="2" y="4" width="20" height="14" rx="3"/><path d="M8 21h8M10 8l5 3-5 3z"/></svg><span>TV &amp; nhạc</span></button>
    <aside id="media-player" hidden aria-label="Điều khiển TV và nhạc">
      <div class="av-line"><button data-av="focus">Xem TV trong cửa hàng</button>
      <button data-av="close" aria-label="Đóng trình phát">×</button></div>
      ${row('tv','TV cửa hàng')}
      ${row('music','Nhạc nền')}
      <p>Âm thanh chỉ nghe được trong siêu thị. Đến gần TV để nghe to hơn. Thanh âm lượng đặt mức tối đa.</p>
    </aside>`;
}
function timer(t){
  const pad=n=>String(Math.floor(n)).padStart(2,'0');
  return (t>=3600?Math.floor(t/3600)+':'+pad(t/60%60):Math.floor(t/60))+':'+pad(t%60);
}
function channel(section,listen,refresh){
  const kind=section.dataset.channel,isTV=kind==='tv';
  const el=document.createElement(isTV?'video':'audio');
  el.preload='metadata';el.playsInline=true;
  if(isTV){el.defaultMuted=true;el.setAttribute?.('playsinline','');el.setAttribute?.('webkit-playsinline','')}
  const sound=soundLevel(el,.65,isTV);
  let userPaused=false,unlocked=false;
  const find=s=>section.querySelector(s);
  const select=find('select'),note=find('.av-note');
  const level=find('.av-line input[type=range]'),seek=find('.av-seek input'),clock=find('.av-seek small');
  const play=find('[data-av=play]'),mute=find('[data-av=mute]');
  const repeat=find('[data-av=loop]');
  const repair=isTV&&find('[data-av=repair]');
  let single=true;
  let requested=false,conversion,source='',failed=false;
  const converted=new Map();
  let list=[],i=0,version=0,errors=0,disposed=false;
  function controls(){
    play.textContent=conversion?'Hủy chuyển':failed?'Thử lại':el.paused?'Phát':'Tạm dừng';
    mute.textContent=sound.muted?'Bật tiếng':'Tắt tiếng';
    level.value=Math.round(sound.level*100);
    for(const b of section.querySelectorAll('button, select, input[type=range]'))b.disabled=!list.length;
    if(repair)repair.hidden=mobile||source!=='original'||!list.length||!!list[i]?.cloud;
    repeat.hidden=list.length<2;
    repeat.textContent=single?'Lặp một tệp':'Lặp danh sách';
    repeat.setAttribute('aria-pressed',String(single));
    seek.disabled=!list.length||!Number.isFinite(el.duration)||!el.duration;
    seek.value=seek.disabled?0:Math.round(el.currentTime/el.duration*1000);
    clock.textContent=timer(el.currentTime||0)+(seek.disabled?'':' / '+timer(el.duration));
  }
  function release(){
    version++;requested=false;failed=false;source='';
    conversion?.abort();conversion=null;
    el.pause();el.removeAttribute('src');el.load();
  }
  async function start(){
    if(conversion)return;
    requested=true;userPaused=false;
    const token=version;
    try{await el.play()}
    catch(e){
      if(disposed||token!==version||e.name==='AbortError')return;
      if(isTV&&e.name==='NotSupportedError')return recover();
      requested=false;
      if(e.name==='NotAllowedError')note.textContent='Nhấn Phát để bắt đầu.';
      else if(!el.error)note.textContent='Không phát được tệp. Vui lòng thử lại sau.';
    }
  }
  function load(url,mode,run){
    source=mode;
    el.crossOrigin='anonymous';el.src=url;el.loop=single||list.length===1;
    note.textContent='';refresh();controls();if(run)start();
  }
  function choose(index,run=true){
    release();if(!list.length)return;
    i=(index+list.length)%list.length;
    const entry=list[i];select.selectedIndex=i;
    if(converted.has(entry.url))load(converted.get(entry.url),'converted',run);
    else if(entry.compat)load(entry.compat,'compat',run);
    else load(entry.url,'original',run);
  }
  function forget(url){
    if(converted.has(url))URL.revokeObjectURL(converted.get(url));
    converted.delete(url);
  }
  function failure(message,run){
    if(++errors<list.length)return choose(i+1,run);
    release();failed=true;note.textContent=message;refresh(message);controls();
  }
  async function recover(){
    if(disposed||!list.length||conversion||!source)return;
    const entry=list[i],run=requested&&!userPaused;
    if(!isTV)return failure('Không đọc được nhạc MP3. Kiểm tra tệp hoặc thử lại sau.',run);
    const previous=source;
    release();
    if(entry.cloud)return failure('Không phát được video R2. Kiểm tra mạng hoặc dùng MP4 H.264/AAC.',run);
    if(previous==='compat')return load(entry.url,'original',run);
    // A second 1080p software encoder can exhaust phone memory while WebGL is active.
    if(mobile)return failure('Điện thoại không đọc được tệp. Hãy dùng MP4 H.264/AAC.',run);
    if(previous==='converted'){
      forget(entry.url);
      return failure('Trình duyệt không phát được bản chuyển đổi. Hãy thử video khác.',run);
    }
    const token=version;
    const job=conversion=new AbortController();
    refresh();controls();
    const report=message=>{if(token===version){note.textContent=message;refresh(message)}};
    try{
      const webm=!el.canPlayType('video/mp4; codecs="avc1.42E01E"')&&!!el.canPlayType('video/webm; codecs="vp8"');
      const blob=await compatibleVideo(entry,job.signal,report,webm);
      if(token!==version||disposed)return;
      conversion=null;
      // A small in-memory cache keeps loops and short playlists instant.
      while(converted.size>=2)forget(converted.keys().next().value);
      const url=URL.createObjectURL(blob);
      converted.set(entry.url,url);
      load(url,'converted',run);
    }catch(err){
      if(token!==version||disposed||job.signal.aborted)return;
      const messages={
        missing:'Video chưa có trên GitHub Pages. Chờ cập nhật rồi bấm Thử lại.',
        decoder:'Không tải được bộ chuyển video. Kiểm tra kết nối rồi bấm Thử lại.',
        video:'Không giải mã được video. Hãy thử MP4 H.264 với âm thanh AAC.'
      };
      failure(messages[err.message]||'Tải video thất bại. Kiểm tra mạng rồi bấm Thử lại.',run);
    }
  }
  function replace(entries){
    const current=list[i],resume=!userPaused&&(isTV||unlocked||!el.paused);
    list=entries;errors=0;
    for(const url of converted.keys())if(!list.some(e=>e.url===url))forget(url);
    select.replaceChildren(...list.map(e=>new Option(e.name)));
    if(!list.length){
      release();select.add(new Option(isTV?'Chưa có video':'Chưa có nhạc MP3'));
      note.textContent='';controls();refresh();return;
    }
    const preserve=list.findIndex(e=>e.url===current?.url);
    if(!failed&&!el.error&&current&&preserve>=0&&current.compat===list[preserve].compat){
      i=preserve;select.selectedIndex=i;
      el.loop=single||list.length===1;controls();return;
    }
    choose(0,resume);
  }
  listen(select,'change',()=>{errors=0;choose(select.selectedIndex)});
  listen(level,'input',()=>{sound.set(Number(level.value)/100);controls()});
  listen(seek,'input',()=>{if(Number.isFinite(el.duration))el.currentTime=el.duration*Number(seek.value)/1000});
  listen(section,'click',e=>{
    const op=e.target.closest('[data-av]')?.dataset.av;
    if(!list.length)return;
    errors=0;
    if(op==='repair'&&isTV&&source==='original')return recover();
    if(op==='play'){
      if(conversion){
        release();failed=true;userPaused=true;note.textContent='Đã hủy chuyển video.';refresh(note.textContent);
      }else if(failed||el.error)choose(i);
      else if(el.paused)start();
      else{userPaused=true;requested=false;el.pause()}
    }
    if(op==='next'||op==='prev')choose(i+(op==='next'?1:-1));
    if(op==='loop'){single=!single;el.loop=single||list.length===1}
    if(op==='mute'){sound.toggle();if(el.paused&&!sound.muted&&!failed)start()}
    controls();
  });
  listen(el,'ended',()=>{if(list.length)choose(el.loop?i:i+1)});
  // A browser may play only the audio track of an unsupported HEVC file,
  // without ever emitting a media error. Check for a decoded picture as well.
  function noPicture(){return isTV&&el.readyState>=2&&el.videoWidth===0}
  listen(el,'loadeddata',()=>{if(noPicture())recover()});
  listen(el,'playing',()=>{
    if(!source||disposed)return;
    if(noPicture())return recover();
    errors=0;note.textContent='';controls();
  });
  listen(el,'error',()=>{if(el.error)recover()});
  for(const e of ['pause','play','volumechange','timeupdate','durationchange','loadedmetadata'])listen(el,e,controls);
  controls();
  function unlock(){
    sound.unlock();unlocked=true;
    if(!userPaused&&list.length&&el.paused&&!requested&&!el.error)start();
  }
  return {el,kind,replace,controls,unlock,position:sound.distance,get current(){return list[i]},
    dispose(){disposed=true;list=[];release();for(const url of converted.keys())forget(url);sound.dispose()}};
}
export function createMedia(surface,listen,focus,signal,defer=false){
  const drawer=surface.querySelector('#media-player'),button=surface.querySelector('.media-toggle');
  let screen,stamp=-1,frame=-1;
  function poster(message){
    if(!screen)return;
    standby(screen.getContext('2d'),screen.width,screen.height,message);screen.pending=true;frame=-1;
  }
  const players=[...drawer.querySelectorAll('section')].map(s=>channel(s,listen,s.dataset.channel==='tv'?poster:()=>{}));
  function syncRole(){for(const p of players)p.controls()}
  const tv=players[0].el;
  listen(tv,'loadeddata',()=>{frame=-1;stamp=-Infinity});
  let generation=0,interval,active,enabled=!mobile;
  function enable(){
    if(enabled||signal.aborted)return;
    enabled=true;reload();
  }
  async function reload(force=false){
    if(!enabled||signal.aborted)return;
    const version=++generation;
    active?.abort();
    const request=active=new AbortController();
    const stop=()=>request.abort();
    signal.addEventListener('abort',stop,{once:true});
    const timeout=setTimeout(stop,8000);
    const backup=fetch(new URL('playlist.json?v='+Math.floor(Date.now()/180000),base),{cache:'no-store',signal:request.signal,mode:'same-origin'})
      .then(res=>res.ok?res.json():null).catch(()=>null);

    try{
      const cloud=await cloudList(mediaOrigin,request.signal);
      if(signal.aborted||generation!==version)return;
      await Promise.all(players.map(async p=>{
        if(cloud?.[p.kind].length){p.replace(cloud[p.kind]);return}
        const data=await backup;
        if(signal.aborted||generation!==version)return;
        const files=onPages?await readFolder(p.kind,request.signal,force,data?.[p.kind]):null;
        if(signal.aborted||generation!==version)return;

        if(files||data){
          const items=files||playlist(p.kind,data[p.kind]);
          p.replace(p.kind==='tv'?withCompat(items,data?.compat):items);
        }
      }));
    }finally{
      clearTimeout(timeout);
      signal.removeEventListener('abort',stop);
    }
  }
  function unlock(){
    for(const p of players)p.unlock();
  }
  listen(surface,'pointerdown',unlock,{capture:true});
  listen(surface,'touchend',unlock,{capture:true,passive:true});
  if(typeof window!=='undefined'){
    listen(window,'keydown',unlock,{capture:true});
    if(onPages||mediaOrigin){
      listen(window,'focus',()=>reload());
      interval=setInterval(()=>{if(!document.hidden)reload()},300000);
    }
  }
  function position(listener){
    const factor=speakerGain(listener,television);
    for(const p of players)p.position(factor);
  }
  function show(on){
    if(on)enable();
    drawer.hidden=!on;button.setAttribute('aria-expanded',String(on));
    if(on)drawer.querySelector('button').focus({preventScroll:true});
    else button.focus({preventScroll:true});
  }
  listen(button,'click',()=>show(drawer.hidden));
  listen(drawer,'click',e=>{
    const op=e.target.closest('[data-av]')?.dataset.av;
    if(op==='focus'){show(false);focus()}
    if(op==='close')show(false);
  });
  listen(drawer,'keydown',e=>{e.stopPropagation();if(e.key==='Escape')show(false)});
  syncRole();if(!mobile)reload();
  return {show,syncRole,position,enable,get open(){return !drawer.hidden},attach(pic){
    screen=pic;
    // Let the scene finish allocating its buffers before starting the video decoder.
    if(mobile&&!defer)requestAnimationFrame(enable);
    // Called by either rasterizer only when the panel is in its frustum.
    pic.sample=()=>{
      const now=performance.now();
      // Only allocate a Full HD upload surface in the dedicated TV view.
      const small=mobile&&!surface.classList.contains('tv-view');
      const w=small?640:1920,h=small?360:1080;
      const resize=pic.width!==w;
      if(tv.readyState>=2&&tv.videoWidth&&tv.videoHeight&&(resize||tv.currentTime!==frame&&now-stamp>=(small?65:32))){
        if(resize){pic.width=w;pic.height=h}
        const c=pic.getContext('2d');
        c.fillStyle='#090c0f';c.fillRect(0,0,w,h);
        try{c.drawImage(tv,...fitVideo(w,h,tv.videoWidth,tv.videoHeight))}
        catch(err){
          if(err.name!=='InvalidStateError')throw err;
          frame=-1;return false;
        }
        frame=tv.currentTime;stamp=now;pic.pending=true;
      }
      const changed=pic.pending;pic.pending=false;return changed;
    };
  },dispose(){
    generation++;clearInterval(interval);active?.abort();
    if(screen)delete screen.sample;
    for(const p of players)p.dispose();

  }};
}
