// Reuse each sculpted profile and its UV map across a full crate.
import {SphereGeometry} from './lib/three.core.min.js';
import {shape,group,tube,ball,shade,image,seeded,tau} from './mesh3.js?v=20261217-motion2';

function profile(fn,n=16){
  const geo=new SphereGeometry(1,n,12);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,...fn(x,y,z,Math.atan2(z,x)));
  }
  geo.computeVertexNormals();return geo;
}
const lobe=profile((x,y,z,a)=>{
  const d=1+.044*Math.cos(6*a)*(.32+y*y);
  return [x*d,y*(1-.23*y**8),z*d];
},24);
const pear=profile((x,y,z)=>{
  const width=.93-.32*y;
  return [x*width,y,z*width];
});
const blade=profile((x,y,z)=>[x*(1-z*z*.37),y+.29*x*x+.48*z-.76*z*z,z],10);
const cane=profile((x,y,z)=>{
  const r=Math.sqrt(1-y*y)||1;
  const width=(.55+.36*y)*Math.min(1,r*2.2)/r;
  return [width*x+.094*y*y,y,width*z];
},12);
const sphere=new SphereGeometry(1,16,12);
function fruit(g,mesh,x,y,z,w,h,d,color,map,rx=0,rz=0){
  const m=shape(g,mesh,x,y,z,w,h,d,color,rx,0,rz);
  m.finish=mesh===blade?'leaf':'produce';m.pic=map;return m;
}
function skin(rand,kind){
  return image(256,160,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,kind==='tomato'?'#be8834':'#dbcf97');
    gradient.addColorStop(.22,'#fff7de');
    gradient.addColorStop(.57,'#ffefec');
    gradient.addColorStop(1,'#b89364');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    const rough=kind==='avocado';
    for(let i=0;i<2300;i++){
      const x=rand()*w,y=rand()*h,r=rand()*(rough?3.7:1.88);
      c.fillStyle=rough?'#38200c66':kind==='tomato'?'#c043140e':'#7729042f';
      c.fillRect(x,y,r,kind==='carrot'?.9:r*.63);
      c.fillStyle=rough?'#fff5b953':'#ffeeab55';
      c.fillRect(x,y+r*.63,r*.85,r*.43);
    }
    if(kind==='carrot')for(let i=0;i<29;i++){
      c.fillStyle='#81371949';c.fillRect(w*rand(),h*rand(),rand()*72,.97);
    }
  });
}
export function orchard(){
  const rng=seeded();
  const decals={};
  const leafMap=image(128,256,(c,w,h)=>{
    c.fillStyle='#e0e8b7';c.fillRect(0,0,w,h);
    c.strokeStyle='#8faf6259';c.lineWidth=2;
    for(let i=0;i<12;i++){
      c.beginPath();c.moveTo(i*11,0);c.lineTo(i*11-24,128);c.lineTo(i*11,256);c.stroke();
    }
    c.fillStyle='#fff9a9';c.fillRect(0,123,128,6);
  });
  function leaf(g,x,y,z,w,l,angle,tip,c){
    const t=group(g,x,y,z,angle);
    return fruit(t,blade,0,0,l*.62,w,l*.135,l,c,leafMap,tip);
  }
  function place(g,kind,size=1){
    const map=decals[kind]??=skin(rng,kind);
    const tone=(c,spread=28)=>shade(c,Math.round((rng()-.5)*spread));
    const ob=group(g,0,0,0,rng()*tau);
    ob.scale.setScalar(size);
    ob.rotation.z=(rng()-.5)*(kind==='avocado'?1.42:.67);
    if(kind==='carrot'){
      ob.rotation.set(-.97+rng()*.347,0,.21*(rng()-.5));
      fruit(ob,cane,0,0,0,.093,.275,.098,tone('#ff8a27'),map);
      for(let i=-1;i<=1;i++){
        tube(ob,i*.015,.282,0,.007,.014,.11,'#9db442',7,0,0,-i*.25);
        leaf(ob,i*.026,.335,0,.042,.068,i*2,-.95,tone('#568432'));
      }
      return;
    }
    if(kind==='tomato'){
      fruit(ob,lobe,0,0,0,.111,.107,.111,tone('#ed3822'),map);
      for(let j=0;j<5;j++)leaf(ob,0,.094,0,.011,.04,j*tau/5,.052,'#4e6e21');
      tube(ob,0,.109,0,.006,.011,.052,'#577024',6,.45);
    }else{
      const avo=kind==='avocado',orange=kind==='orange',h=avo?.155:.101;
      fruit(ob,avo?pear:sphere,0,0,0,avo?.096:.105,h,.105,tone(avo?'#384e1d':orange?'#ff9513':'#bcce39'),map);
      ball(ob,0,h,0,.019,.009,.017,'#7e681c',7);
      if(rng()>.57){
        tube(ob,0,h+.009,0,.006,.01,.035,'#594221',7,.23);
        leaf(ob,0,h+.02,0,.034,.062,0,-.28,'#366929');
      }
    }
  }
  function crate(g,kind,w){
    if(kind==='carrot'){
      for(let j=0;j<2;j++)for(let i=0;i<8-j;i++){
        const f=group(g,(i-(7-j)*.5)*w/8,.11+j*.11,(rng()-.5)*.063,(rng()-.5)*.26);
        place(f,kind,.86+rng()*.17);
      }
      return;
    }
    for(let row=0;row<3;row++)for(let i=0;i<6;i++){
      const f=group(g,w*(i-2.5)/6,.121+rng()*.024,(row-1)*.184+(rng()-.5)*.028);
      place(f,kind,.86+.17*rng());
    }
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      if(rng()<.16)continue;
      const f=group(g,w*i/6,(kind==='avocado'?.318:.286)+.021*rng(),(j-.5)*.187);
      place(f,kind,.91+rng()*.15);
    }
  }
  return {leaf,crate};
}
