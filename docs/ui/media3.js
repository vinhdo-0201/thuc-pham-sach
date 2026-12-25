import {group,box,plane,image} from './mesh3.js?v=20261225-tv5';
import {Vector3} from './lib/three.core.min.js';
import {speakerGain,soundLevel} from './roomSound3.js?v=20261225-tv5';
import {folder,playlist,readFolder,onPages,withCompat} from './githubMedia3.js?v=20261225-tv5';
import {videoAccept} from './videoFormats3.js?v=20261225-tv5';
import {compatibleVideo} from './videoCompat3.js?v=20261225-tv5';
export {playlist};
import {createDeviceMedia} from './deviceMedia3.js?v=20261225-tv5';

// Suspend the screen over the front-right island, clear of its sign and the ceiling.
export const television={x:3.6,y:4.59,z:2.42,yaw:-.37,w:4.64,h:2.61};
const base=new URL('../media/',import.meta.url);
export function fitVideo(w,h,vw,vh){
  const scale=Math.min(w/vw,h/vh);
  return [(w-vw*scale)/2,(h-vh*scale)/2,vw*scale,vh*scale];
}
function standby(c,w,h,message){
  const shade=c.createLinearGradient(0,0,w,h);
  shade.addColorStop(0,'#082c28');shade.addColorStop(1,'#166044');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.textAlign='center';c.fillStyle='#ccef86';c.font='bold 32px Inter,sans-serif';
  c.fillText('GÓC BẾP  /  TV',w/2,144);
  c.fillStyle='#fff4d7';c.font='bold 78px "Playfair Display",serif';c.fillText('Thực phẩm sạch',w/2,268);
  c.font='32px Inter,sans-serif';c.fillText(message||'Tươi ngon mỗi ngày',w/2,348,w-80);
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
  const pic=image(960,540,standby);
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
    <button data-av="remove" aria-label="Gỡ tệp đang chọn · ${title}" hidden>Gỡ</button></div>
    <div class="av-line"><button data-av="prev" aria-label="Bài trước · ${title}">‹</button>
      <button data-av="play">Phát</button><button data-av="next" aria-label="Bài sau · ${title}">›</button>
      <button data-av="mute">Bật tiếng</button><input type="range" min="0" max="100" aria-label="Âm lượng ${title}"></div>
    <div class="av-seek"><input type="range" min="0" max="1000" value="0" aria-label="Tua ${title}"><small>0:00</small></div>
    ${kind==='tv'?'<button data-av="repair" hidden title="Chuyển video trên máy nếu hình ảnh hoặc âm thanh gặp lỗi">Sửa lỗi hình hoặc tiếng</button>':''}
    <small class="av-note" role="status"></small></section>`;
}
function staffView(){
  return `<strong>Phát chung qua GitHub</strong>
  <div class="av-add">
    <a href="${folder('tv')}" target="_blank" rel="noopener noreferrer">Đăng video</a>
    <a href="${folder('music')}" target="_blank" rel="noopener noreferrer">Đăng nhạc</a>
  </div>
  <small>Tệp đăng lên GitHub sẽ công khai. Cần quyền ghi vào nhánh main. Sau khi Pages cập nhật, bấm <button data-av="reload">Làm mới</button>.</small>
  <strong>Chỉ trên máy này</strong><div class="av-add">
    <button type="button" data-pick="tv">Thêm video</button>
    <button type="button" data-pick="music">Thêm nhạc</button>
    <input type="file" data-file="tv" multiple accept="${videoAccept}" hidden>
    <input type="file" data-file="music" multiple accept=".mp3,audio/mpeg" hidden>
  </div>
  <small>Nhận MP4, MOV, MKV, AVI, WebM và nhiều loại video khác. Nhạc dùng MP3. Tệp riêng chỉ lưu trong trình duyệt này. Tệp trùng tên sẽ thay bản đã thêm.</small>`;
}
export function mediaView(){
  return `<button class="media-toggle" aria-controls="media-player" aria-expanded="false">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <rect x="2" y="4" width="20" height="14" rx="3"/><path d="M8 21h8M10 8l5 3-5 3z"/></svg><span>TV &amp; nhạc</span></button>
    <aside id="media-player" hidden aria-label="Điều khiển TV và nhạc">
      <div class="av-line"><button data-av="focus">Xem TV trong cửa hàng</button>
      <button data-av="close" aria-label="Đóng trình phát">×</button></div>
      <div class="av-staff" hidden><div class="av-tools"></div><small class="av-status" role="status"></small></div>
      ${row('tv','TV cửa hàng')}
      ${row('music','Nhạc nền')}
      <p>Âm thanh chỉ nghe được trong siêu thị. Đến gần TV để nghe to hơn. Thanh âm lượng đặt mức tối đa.</p>
    </aside>`;
}
function timer(t){
  const pad=n=>String(Math.floor(n)).padStart(2,'0');
  return (t>=3600?Math.floor(t/3600)+':'+pad(t/60%60):Math.floor(t/60))+':'+pad(t%60);
}
function channel(section,listen,refresh,staff){
  const kind=section.dataset.channel,isTV=kind==='tv';
  const el=document.createElement(isTV?'video':'audio');
  el.preload='metadata';el.playsInline=true;
  const sound=soundLevel(el,.65,isTV);
  let userPaused=false,unlocked=false,pickedHere=false;
  const find=s=>section.querySelector(s);
  const select=find('select'),note=find('.av-note');
  const level=find('.av-line input[type=range]'),seek=find('.av-seek input'),clock=find('.av-seek small');
  const play=find('[data-av=play]'),mute=find('[data-av=mute]');
  const repeat=find('[data-av=loop]'),remove=find('[data-av=remove]');
  const repair=isTV&&find('[data-av=repair]');
  let single=true;
  let requested=false,conversion,source='',failed=false;
  const converted=new Map();
  let list=[],shared=[],local=[],i=0,version=0,errors=0,disposed=false;
  function controls(){
    play.textContent=conversion?'Hủy chuyển':failed?'Thử lại':el.paused?'Phát':'Tạm dừng';
    mute.textContent=sound.muted?'Bật tiếng':'Tắt tiếng';
    level.value=Math.round(sound.level*100);
    for(const b of section.querySelectorAll('button, select, input[type=range]'))b.disabled=!list.length;
    if(repair)repair.hidden=source!=='original'||!list.length;
    remove.hidden=!staff()||!list[i]?.local;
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
    el.src=url;el.loop=single||list.length===1;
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
    if(!(list[i]?.local&&single)&&++errors<list.length)return choose(i+1,run);
    release();failed=true;note.textContent=message;refresh(message);controls();
  }
  async function recover(){
    if(disposed||!list.length||conversion||!source)return;
    const entry=list[i],run=requested&&!userPaused;
    if(!isTV)return failure('Không đọc được nhạc MP3. Kiểm tra tệp hoặc thử lại sau.',run);
    const previous=source;
    release();
    if(previous==='compat')return load(entry.url,'original',run);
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
  function replace(entries,device=false,added=false){
    const current=list[i],resume=added||(!userPaused&&(isTV||unlocked||!el.paused));
    if(added)pickedHere=true;
    const original=shared[0]?.url;
    if(device)local=entries;else shared=entries;
    const official=shared.length&&(!isTV||shared[0].name!=='Cho-tuoi.mp4');
    list=official?[...shared,...local]:[...local,...shared];errors=0;
    for(const url of converted.keys())if(!list.some(e=>e.url===url))forget(url);
    select.replaceChildren(...list.map(e=>new Option(e.local?'Trên máy · '+e.name:e.name)));
    if(!list.length){
      release();select.add(new Option(isTV?'Chưa có video':'Chưa có nhạc MP3'));
      note.textContent='';controls();refresh();return;
    }
    // The published playlist and local files may arrive in either order.
    // A late response must never restart a file just chosen by the employee.
    const preserve=list.findIndex(e=>e.url===current?.url);
    if(!added&&!failed&&!el.error&&current&&preserve>=0&&current.compat===list[preserve].compat&&
      (device?(current.local||official):original===shared[0]?.url||current.url===list[0].url||(current.local&&pickedHere))){
      i=preserve;select.selectedIndex=i;
      el.loop=single||list.length===1;controls();return;
    }
    choose(added?list.indexOf(local[0]):0,resume);
  }
  listen(select,'change',()=>{errors=0;pickedHere=!!list[select.selectedIndex]?.local;choose(select.selectedIndex)});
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
    if(!isTV&&!userPaused&&list.length&&el.paused&&!requested&&!el.error)start();
  }
  return {el,kind,replace,controls,unlock,position:sound.distance,get current(){return list[i]},
    dispose(){disposed=true;list=local=shared=[];release();for(const url of converted.keys())forget(url);sound.dispose()}};
}
export function createMedia(surface,listen,focus,signal,staff=()=>false){
  const drawer=surface.querySelector('#media-player'),button=surface.querySelector('.media-toggle');
  const manager=drawer.querySelector('.av-staff'),tools=drawer.querySelector('.av-tools');
  const status=drawer.querySelector('.av-status');
  let screen,stamp=-1,frame=-1;
  function poster(message){
    if(!screen)return;
    standby(screen.getContext('2d'),screen.width,screen.height,message);screen.pending=true;frame=-1;
  }
  const players=[...drawer.querySelectorAll('section')].map(s=>channel(s,listen,s.dataset.channel==='tv'?poster:()=>{},staff));
  const byKind=kind=>players.find(p=>p.kind===kind);
  const device=createDeviceMedia(staff,(kind,list,added)=>byKind(kind).replace(list,true,added),
    message=>{status.textContent=message});
  function syncRole(){
    const visible=staff();
    if(manager.hidden===visible){
      manager.hidden=!visible;
      tools.innerHTML=visible?staffView():'';
      button.querySelector('span').textContent=visible?'Thêm nhạc & video':'TV & nhạc';
      drawer.scrollTop=0;
    }
    for(const p of players)p.controls();
  }
  const tv=players[0].el;
  listen(tv,'loadeddata',()=>{frame=-1;stamp=-Infinity});
  let generation=0,interval,active;
  async function reload(force=false){
    const version=++generation;
    active?.abort();
    const request=active=new AbortController();
    const stop=()=>request.abort();
    signal.addEventListener('abort',stop,{once:true});
    const timeout=setTimeout(stop,8000);
    const backup=fetch(new URL('playlist.json?v=tv5',base),{cache:'no-store',signal:request.signal,mode:'same-origin'})
      .then(res=>res.ok?res.json():null).catch(()=>null);
    let unavailable=false;
    try{
      await Promise.all(players.map(async p=>{
        const files=await readFolder(p.kind,request.signal,force);
        const data=files&&p.kind!=='tv'?null:await backup;
        if(signal.aborted||generation!==version)return;
        if(!files&&onPages)unavailable=true;
        if(files||data){
          const items=files||playlist(p.kind,data[p.kind]);
          p.replace(p.kind==='tv'?withCompat(items,data?.compat):items);
        }
      }));
    }finally{
      clearTimeout(timeout);
      signal.removeEventListener('abort',stop);
    }
    if(force&&!signal.aborted&&generation===version)status.textContent=unavailable?
      'Chưa đọc được GitHub. Đang dùng danh sách dự phòng.':
      'Đã đọc lại danh sách. Nếu tệp vừa đăng chưa phát được, hãy chờ GitHub Pages cập nhật.';
  }
  function unlock(){
    for(const p of players)p.unlock();
  }
  listen(surface,'pointerdown',unlock,{capture:true});
  if(typeof window!=='undefined'){
    listen(window,'keydown',unlock,{capture:true});
    if(onPages){
      listen(window,'focus',()=>reload());
      interval=setInterval(()=>{if(!document.hidden)reload()},300000);
    }
  }
  function position(listener){
    const factor=speakerGain(listener,television);
    for(const p of players)p.position(factor);
  }
  function show(on){
    drawer.hidden=!on;button.setAttribute('aria-expanded',String(on));
    if(on)drawer.querySelector('button').focus({preventScroll:true});
    else button.focus({preventScroll:true});
  }
  listen(button,'click',()=>show(drawer.hidden));
  listen(drawer,'change',e=>{
    const picker=e.target.closest('[data-file]');
    if(!picker)return;
    device.add(picker.dataset.file,[...picker.files]);
    picker.value='';
  });
  listen(drawer,'click',e=>{
    const op=e.target.closest('[data-av]')?.dataset.av;
    if(op==='focus'){show(false);focus()}
    if(op==='close')show(false);
    if(!staff())return;
    if(op==='reload'){status.textContent='Đang đọc danh sách…';reload(true);return}
    const kind=e.target.closest('[data-pick]')?.dataset.pick;
    if(byKind(kind))tools.querySelector('[data-file="'+kind+'"]').click();
    if(op==='remove'){
      const player=byKind(e.target.closest('section')?.dataset.channel);
      if(player)device.remove(player.kind,player.current);
    }
  });
  listen(drawer,'keydown',e=>{e.stopPropagation();if(e.key==='Escape')show(false)});
  syncRole();reload();device.restore();
  return {show,syncRole,position,get open(){return !drawer.hidden},attach(pic){
    screen=pic;
    // Called by either rasterizer only when the panel is in its frustum.
    pic.sample=()=>{
      const now=performance.now();
      if(tv.readyState>=2&&tv.videoWidth&&tv.videoHeight&&tv.currentTime!==frame&&now-stamp>=32){
        const c=pic.getContext('2d');
        c.fillStyle='#090c0f';c.fillRect(0,0,pic.width,pic.height);
        c.drawImage(tv,...fitVideo(pic.width,pic.height,tv.videoWidth,tv.videoHeight));
        frame=tv.currentTime;stamp=now;pic.pending=true;
      }
      const changed=pic.pending;pic.pending=false;return changed;
    };
  },dispose(){
    generation++;clearInterval(interval);active?.abort();
    if(screen)delete screen.sample;
    for(const p of players)p.dispose();
    device.dispose();
  }};
}
