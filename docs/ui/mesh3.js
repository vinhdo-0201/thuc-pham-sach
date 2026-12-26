import {Group,Vector3,Matrix4,Matrix3,BoxGeometry,SphereGeometry,CylinderGeometry,TorusGeometry,PlaneGeometry,CapsuleGeometry} from './lib/three.core.min.js';
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js';
import {mobile} from './device3.js?v=20261226-mu11';
export {mobile};
const models=new Map();
const reuse=(key,fn)=>{if(!models.has(key))models.set(key,fn());return models.get(key)};
const sunlight=new Matrix3(),localNormal=new Vector3();
const V=new Vector3(),N=new Vector3(),normal=new Matrix3(),mx=new Matrix4(),inv=new Matrix4();
export const tau=2*Math.PI,half=Math.PI/2;
export function group(parent,x=0,y=0,z=0,ry=0,moving=false){
  const g=new Group();g.position.set(x,y,z);g.rotation.y=ry;g.moving=moving;
  if(parent)parent.add(g);return g;
}
export function shape(p,geo,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
  const o=group(p,x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(w,h,d);o.geo=geo;o.tint=c;return o;
}
const cube=new BoxGeometry(),flat=new PlaneGeometry();
export function box(p,x,y,z,w,h,d,c,r=0,rx=0,ry=0,rz=0){
  if(mobile||!r)return shape(p,cube,x,y,z,w,h,d,c,rx,ry,rz);
  const g=reuse('round'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,1,r));
  return shape(p,g,x,y,z,1,1,1,c,rx,ry,rz);
}
export function ball(p,x,y,z,w,h,d,c,n=10,rx=0,ry=0,rz=0){
  if(mobile)n=Math.min(n,6);
  const g=reuse('ball'+n,()=>new SphereGeometry(1,n,Math.max(4,Math.round(n*.67))));
  return shape(p,g,x,y,z,w,h,d,c,rx,ry,rz);
}
export function tube(p,x,y,z,top,base,h,c,n=12,rx=0,ry=0,rz=0){
  if(mobile)n=Math.min(n,7);
  const ratio=top/base;
  const g=reuse('tube'+[n,ratio],()=>new CylinderGeometry(ratio,1,1,n));
  return shape(p,g,x,y,z,base,h,base,c,rx,ry,rz);
}
export function capsule(p,x,y,z,r,h,c,rx=0,rz=0){
  const g=reuse('capsule'+[r,h],()=>new CapsuleGeometry(r,Math.max(.001,h-r*2),mobile?2:4,mobile?6:12));
  return shape(p,g,x,y,z,1,1,1,c,rx,0,rz);
}
export function hoop(p,x,y,z,r,d,c,arc=tau,rx=0,ry=0,rz=0){
  const g=reuse('ring'+[r,d,arc],()=>new TorusGeometry(r,d,mobile?3:6,mobile?12:24,arc));
  return shape(p,g,x,y,z,1,1,1,c,rx,ry,rz);
}
export function plane(p,x,y,z,w,h,texture,rx=0,ry=0,rz=0){
  const o=shape(p,flat,x,y,z,w,h,1,'#ffffff',rx,ry,rz);o.pic=texture;o.unlit=true;return o;
}
export function image(w,h,fn,full=false){
  const canvas=document.createElement('canvas');const scale=mobile&&!full?Math.min(1,(w>2.6*h?256:w===h?256:160)/Math.max(w,h)):1;
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const c=canvas.getContext('2d',{willReadFrequently:true});
  if(!c)throw Error('Không đủ bộ nhớ để vẽ cửa hàng.');
  if(!c.roundRect)c.roundRect=(x,y,w,h)=>c.rect(x,y,w,h);
  if(scale<1)c.scale(canvas.width/w,canvas.height/h);
  fn(c,w,h);return canvas;
}
export function shade(color,d){
  const v=parseInt(color.slice(1),16);
  return '#'+[v>>16,(v>>8)&255,v&255].map(q=>Math.max(0,Math.min(255,q+d)).toString(16).padStart(2,'0')).join('');
}
export function seeded(){
  let state=974341;
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
}
// Sample every other row and column of the produce profiles. Retain the UV
// seam at both ends instead of collapsing it into the opposite side of a fruit.
function simplifyProfiles(b){
  if(!b.profiles)return;
  const data=[],surface=[],indices=[];
  for(const [start,w,h] of b.profiles){
    const row=w/2+1;
    for(let y=0;y<=h;y+=2)for(let x=0;x<=w;x+=2){
      const a=data.length/8,i=8*(start+y*(w+1)+x);
      for(let j=0;j<8;j++){data.push(b.data[i+j]);surface.push(b.surface[i+j])}
      if(y&&x){
        if(y!==2)indices.push(a-row,a-1-row,a);
        if(y!==h)indices.push(a-1-row,a-1,a);
      }
    }
  }
  delete b.profiles;
  b.fast={...b,surface:new Uint8ClampedArray(surface),data:new Float32Array(data),idx:new Uint32Array(indices)};
}
// Collapse vertices that project to a few pixels on small or distant objects.
// Never merge textured UVs. The original buffers stay available for close views.
function simplify(b){
  if(b.profiles)return simplifyProfiles(b);
  if(b.pic || b.idx.length<900)return;
  const src=b.data,ids=new Uint32Array(src.length/8);
  const n=b.radius<.8?70:b.radius>6?9:24;
  const grid=new Map(),out=[],idx=[],surface=[];
  for(let i=0;i<src.length;i+=8){
    const key=(Math.round(src[i]*n)*8192+Math.round(src[i+1]*n))*8192+Math.round(src[i+2]*n);
    let id=grid.get(key);
    if(id===undefined){
      id=out.length/8;grid.set(key,id);
      for(let k=0;k<8;k++)surface.push(b.surface[i+k]);
      out.push(src[i],src[i+1],src[i+2],src[i+3],src[i+4],src[i+5],0,1);
    }else{
      const j=id*8,m=1/++out[j+7];
      for(let k=0;k<7;k++)if(k!==3)surface[j+k]+=(b.surface[i+k]-surface[j+k])*m;
      for(let k=0;k<6;k++)out[j+k]+=(src[i+k]-out[j+k])*m;
    }
    ids[i/8]=id;
  }
  for(let i=0;i<b.idx.length;i+=3){
    const a=ids[b.idx[i]],c=ids[b.idx[i+1]],d=ids[b.idx[i+2]];
    if(a!==c&&a!==d&&c!==d)idx.push(a,c,d);
  }
  if(idx.length && idx.length<b.idx.length*.82){
    for(let j=7;j<out.length;j+=8)out[j]=0;
    b.fast={...b,surface:new Uint8ClampedArray(surface),data:new Float32Array(out),idx:new Uint32Array(idx)};
  }
}

// Extra normal, surface type, albedo and cavity term for the GPU. Keep
// pre-lit colours in the original buffer for the software renderer.
export const finish={flat:0,cloth:1,paint:2,produce:3,stone:4,skin:5,metal:6,wood:7,city:8,hair:9,eye:10,denim:11,linen:12,wicker:13,leaf:14,glass:15,screen:16,foliage:17,asphalt:18,window:19,sky:20};
function material(o,gate,node){
  if(o.finish)return finish[o.finish];
  if(o.pic?.weave)return finish.cloth;
  if(gate?.character)for(let p=o.parent;p&&p!==gate;p=p.parent)if(p.finish)return finish[p.finish];
  if(node.floor)return finish.stone;
  if(o.unlit)return finish.flat;
  if(node.city)return finish.city;
  if(gate?.character)return o.geo.attributes.color||o.tint==='#e7af8c'?finish.skin:finish.cloth;
  if(o.tint==='#eabb6e'||o.tint==='#dda759')return finish.metal;
  return o.pic?finish.wood:finish.paint;
}
// Bake the light on the mesh normals, weld each static subscene into one draw per texture.
// Moving limbs retain their own transform. No scene graph traversal per frame for scenery.
export function bake(root,gpuOnly=false){
  // CPU rasterization needs baked RGB. On mobile WebGL only position and
  // UVs need float precision. Albedo and normals already live in surface.
  const compact=mobile&&gpuOnly;
  root.updateMatrixWorld(true);
  const packets=[],clamp=v=>Math.min(255,v);
  function visit(node,gate,dark,avatar=false){
    avatar=!node.accessory&&(avatar||!!node.avatar);
    if(node.gate)gate=node;
    const set=new Map(),next=[];
    inv.copy(node.matrixWorld).invert();
    function walk(o,tone){
      if(o!==node&&o.moving){next.push([o,gate,tone,avatar]);return}
      if(o.tone)tone=o.tone;
      if(o.geo){
        // The corner of a packing stamp is reserved for untextured faces.
        const stamp=node.packLabel;
        const key=o.pic||stamp||tone;
        if(!set.has(key))set.set(key,{node,gate,avatar,pic:o.pic||stamp,dark:tone,
          parts:[],vertices:0,indices:0,min:new Vector3(1e4,1e4,1e4),max:new Vector3(-1e4,-1e4,-1e4)});
        const b=set.get(key);
        b.parts.push(o);
        b.vertices+=o.geo.attributes.position.count;
        b.indices+=o.geo.index?.count??o.geo.attributes.position.count;
      }
      for(const child of o.children)walk(child,tone);
    }
    walk(node,dark);
    // Write each batch directly into its final buffers. Growing JS arrays and
    // then copying every vertex doubled peak memory on the long fridge walls.
    for(const b of set.values()){
      b.stride=compact?5:8;
      b.data=new Float32Array(b.vertices*b.stride);
      b.surface=new Uint8ClampedArray(b.vertices*8);
      b.idx=mobile&&b.vertices<65536?new Uint16Array(b.indices):new Uint32Array(b.indices);
      let off=0,index=0;
      const stamp=node.packLabel;
      for(const o of b.parts){
        const {position,normal:norm,uv,color:tones}=o.geo.attributes;
        const color=parseInt(o.tint.slice(1),16),r=color>>16,g=color>>8&255,blue=color&255;
        mx.multiplyMatrices(inv,o.matrixWorld);
        const kind=material(o,gate,node);
        if(!mobile&&o.pic&&kind===finish.produce&&o.geo.type==='SphereGeometry'){
          const {widthSegments:w,heightSegments:h}=o.geo.parameters;
          if(!(w%2||h%2))(b.profiles??=[]).push([off,w,h]);
        }
        normal.getNormalMatrix(mx);
        if(!compact)sunlight.getNormalMatrix(o.matrixWorld);
        for(let i=0;i<position.count;i++){
          V.fromBufferAttribute(position,i).applyMatrix4(mx);b.min.min(V);b.max.max(V);
          N.fromBufferAttribute(norm,i);
          localNormal.copy(N).applyNormalMatrix(normal);
          const ao=kind===finish.produce?.83+.17*N.y:kind===finish.skin?.95+.05*N.y:1;
          const red=r*(tones?tones.getX(i):1);
          const green=g*(tones?tones.getY(i):1);
          const navy=blue*(tones?tones.getZ(i):1);

          const a=8*(off+i),s=b.surface,d=b.data;
          s[a]=127.5*(1+localNormal.x);s[a+1]=127.5*(1+localNormal.y);s[a+2]=127.5*(1+localNormal.z);
          s[a+3]=kind;s[a+4]=red;s[a+5]=green;s[a+6]=navy;s[a+7]=255*ao;
          const pos=b.stride*(off+i);
          d[pos]=V.x;d[pos+1]=V.y;d[pos+2]=V.z;
          if(!stamp||o.pic){d[pos+b.stride-2]=uv.getX(i);d[pos+b.stride-1]=1-uv.getY(i)}
          if(compact)continue;
          N.applyNormalMatrix(sunlight);
          const sun=Math.max(0,-.54*N.x+.77*N.y+.349*N.z);
          const rim=Math.max(0,.7*N.x+.5*N.y-.5*N.z);
          const curved=kind===finish.produce||kind===finish.leaf||kind===finish.hair;
          const light=o.unlit?1:(.754+.144*N.y+.307*sun+.071*rim)*(curved?.915+.121*N.y:1);
          const warmth=o.unlit?0:.13*sun+.036*N.y;
          const gloss=kind===finish.metal?48:kind===finish.produce?32:kind===finish.hair?13:10;
          const glow=o.unlit?0:Math.pow(sun,12)*gloss+Math.pow(rim,10)*(curved?17:9);
          d[a+3]=clamp(red*(light+.16*warmth)+glow);d[a+4]=clamp(green*light+glow);
          d[a+5]=clamp(navy*(light-warmth+.047*!o.unlit)+glow);
        }
        if(o.geo.index)for(const i of o.geo.index.array)b.idx[index++]=off+i;
        else for(let i=0;i<position.count;i++)b.idx[index++]=off+i;
        off+=position.count;
      }
      b.parts=null;
      b.center=b.min.clone().lerp(b.max,.5);b.radius=b.max.distanceTo(b.center);
      if(!mobile)simplify(b);
      packets.push(b);
    }

    for(const child of next)visit(...child);
  }
  visit(root,null,[.63,.67,.855]);
  // Keep transforms for articulated parts only.
  const keep=m=>{m.children=m.children.filter(keep);return m.moving||m.children.length>0};keep(root);
  return packets;
}
