import {frontZ,backZ} from './plan3.js?v=20261226-aisle12';

// Measure at the shopper's feet, never at the orbit camera or the guest being watched.
export function speakerGain(listener,speaker){
  if(!listener||!Number.isFinite(listener.x)||!Number.isFinite(listener.z))return 0;
  const depth=Math.min(frontZ-listener.z,listener.z-backZ,15.12-Math.abs(listener.x));
  if(depth<=0)return 0;
  const inside=Math.min(1,depth/1.35);
  const distance=Math.hypot(listener.x-speaker.x,listener.z-speaker.z);
  return inside*inside*(3-2*inside)/(1+(distance/5)**2);
}

// Keep the volume slider independent from attenuation and the master mute.
// Some mobile browsers ignore volume writes. Use a gain node there when available.
export function soundLevel(el,initial,muted){
  let level=initial,factor=0,context=null,source=null,gain=null;
  function apply(){
    const levelNow=level*factor;
    el.muted=muted||levelNow===0;
    if(gain){
      gain.gain.setTargetAtTime(muted?0:levelNow,context.currentTime,.046);
    }else if(el.volume!==levelNow)el.volume=levelNow;
  }
  apply();
  return {
    get level(){return level},get muted(){return muted},
    set(n){level=Math.max(0,Math.min(1,n));muted=level===0;apply()},
    toggle(){muted=!muted;if(!muted&&!level)level=.4;apply()},
    distance(n){if(n!==factor){factor=n;apply()}},
    unlock(){
      if(!context&&Math.abs(el.volume-level*factor)>.001){
        const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext;
        if(!Ctx)return;
        try{
          context=new Ctx();
          const node=context.createGain();node.gain.value=0;
          source=context.createMediaElementSource(el);
          source.connect(node);node.connect(context.destination);gain=node;el.volume=1;apply();
        }catch{context?.close().catch(()=>{});context=null}
      }
      if(context?.state==='suspended')context.resume().catch(()=>{});
    },
    dispose(){source?.disconnect();gain?.disconnect();context?.close().catch(()=>{})}
  };
}
