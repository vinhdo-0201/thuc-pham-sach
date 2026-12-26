import {CanvasTexture,MeshStandardMaterial,SRGBColorSpace,RepeatWrapping,
  LinearMipmapLinearFilter,Float32BufferAttribute,Color} from './lib/three.core.min.js';
import {mobile,image,group,box,tube,hoop,half} from './mesh3.js?v=20261226-aisle12';

const gold='#ffcc54',navy='#191e2b',cream='#fff6de';
const face='px "DejaVu Sans",Arial,sans-serif';
function stroke(c,color,width,points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.stroke();
}
function crest(c,x,y){
  c.save();c.translate(x,y);
  // Original shield, ship and fork. Keep a high-contrast border at mip levels.
  c.beginPath();c.moveTo(-31,-29);c.quadraticCurveTo(0,-40,31,-29);
  c.lineTo(27,11);c.quadraticCurveTo(24,28,0,38);
  c.quadraticCurveTo(-24,28,-27,11);c.closePath();
  c.fillStyle='#af111d';c.fill();c.lineWidth=7;c.strokeStyle=navy;c.stroke();
  c.lineWidth=4;c.strokeStyle=gold;c.stroke();
  c.textAlign='center';c.fillStyle=gold;c.font='900 10'+face;
  c.fillText('MANCHESTER',0,-19,49);
  stroke(c,gold,3,[[-22,-14],[22,-14]]);
  c.fillRect(-14,-8,28,4);c.fillRect(-2,-13,4,6);
  for(const d of [-1,0,1])stroke(c,gold,3,[[d*9,-1],[d*8,8],[0,10],[0,18]]);
  for(const d of [-1,1]){c.beginPath();c.arc(d*18,6,3,0,2*Math.PI);c.fill()}
  c.fillText('UNITED',0,25,31);c.restore();
}
// Draw each motif on both UV panels, leaving a readable field behind the number.
function motif(c,k,back){
  c.save();
  c.globalAlpha=back?.52:1;
  if(k.style==='night'){
    for(let i=-5;i<=5;i++)for(const s of [-1,1])
      stroke(c,'#e0b86560',3,[[i*78,0],[i*78+s*300,660]]);
    c.fillStyle='#e3b457';c.fillRect(-256,513,512,9);
  }else if(k.style==='treble'){
    for(const s of [-1,1]){
      stroke(c,'#20202d',44,[[s*214,26],[s*114,92],[s*188,239]]);
      stroke(c,cream,9,[[s*203,57],[s*139,98],[s*192,215]]);
    }
    c.fillStyle='#850820';c.fillRect(-256,456,512,88);
  }else if(k.style==='halves'){
    c.fillStyle='#f8c238';c.fillRect(-256,0,256,665);
    c.fillStyle='#123d32';c.fillRect(-256,245,512,99);
    for(let i=0;i<3;i++)stroke(c,'#12533e',6,[[-10-i*13,0],[-10-i*13,610]]);
  }else if(k.style==='ice'){
    for(let y=0;y<648;y+=84){
      for(let x=-240;x<=204;x+=80)
        stroke(c,'#2678b23a',19,[[x-40,y],[x,y+42],[x+40,y]]);
    }
    stroke(c,k.trim,10,[[-221,394],[220,524]]);
    stroke(c,'#c61d3e',7,[[-221,410],[220,540]]);
  }else if(k.style==='wine'){
    for(let y=62;y<570;y+=55)
      stroke(c,'#f45853a0',20,[[-232,y-88],[0,y],[232,y-88]]);
    stroke(c,k.trim,6,[[-224,349],[0,435],[224,349]]);
  }else if(k.style==='royal'){
    stroke(c,'#0b2558',82,[[-225,90],[225,521]]);
    for(const dy of [-52,52])stroke(c,dy>0?k.trim:cream,10,[[-225,90+dy],[225,521+dy]]);
  }
  c.restore();
}
export function jerseyCanvas(k,size=1024){
  return image(size,size,c=>{
    c.scale(size/1024,size/1024);
    const retro=k.style==='retro',away=k.style==='away'||k.style==='ice';
    const trim=k.trim,ink=k.ink;
    c.fillStyle=k.red;c.fillRect(0,0,1024,1024);
    for(const back of [false,true]){
      c.save();c.translate(back?768:256,0);
      c.beginPath();c.rect(-256,0,512,664);c.clip();
      for(let i=-260;i<260;i+=retro?14:51){
        c.fillStyle=retro?'#ffb5763b':'#360b260d';c.fillRect(i,0,retro?2:24,666);
        if(away)stroke(c,'#d2a45d42',1,[[i,0],[i+36,600]]);
      }
      if(k.style==='classic'){
        stroke(c,'#60092250',33,[[-246,162],[0,358],[246,162]]);
        stroke(c,'#eea84761',3,[[-246,187],[0,383],[246,187]]);
      }
      motif(c,k,back);
      const glow=c.createLinearGradient(-182,0,182,0);
      for(const [at,col] of [[0,'#16031d55'],[.18,'#18041600'],[.42,'#fff4e817'],[.63,'#30052400'],[.91,'#1b092228'],[1,'#22092255']])glow.addColorStop(at,col);
      c.fillStyle=glow;c.fillRect(-256,0,512,657);
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          stroke(c,k.style==='classic'?gold:away?trim:cream,5,[[s*70,51+i*10],[s*165,86+i*10],[s*246,91+i*10]]);
        }
        stroke(c,trim,7,[[s*163,170],[s*128,359],[s*157,595]]);
        stroke(c,'#ffda994d',2,[[s*156,170],[s*121,359],[s*150,595]]);
        for(let i=0;i<5;i++){
          const y=385+i*32;
          stroke(c,'#3706221f',5,[[s*175,y],[s*108,y+30],[s*46,y+33]]);
          stroke(c,'#ffefd52e',2,[[s*175,y+4],[s*108,y+34],[s*46,y+37]]);
        }
      }
      const collar=back?[[-81,48],[0,91],[81,48]]:[[-76,61],[-53,131],[0,174],[53,131],[76,61]];
      stroke(c,trim,25,collar);stroke(c,away?gold:cream,6,collar);
      c.textAlign='center';
      if(!back){
        crest(c,77,197);
        for(let i=0;i<3;i++)stroke(c,ink,10,[[-104+i*14,205],[-83+i*14,181-i*5]]);
        c.fillStyle=ink;c.font='900 42'+face;c.fillText('UNITED',0,298,224);
        c.fillStyle=away?trim:gold;c.font='bold 13'+face;c.fillText('M A N C H E S T E R',0,322,182);
        if(k.accessory==='sling'){
          const strap=[[-139,64],[-101,186],[24,368],[128,495]];
          stroke(c,navy,30,strap);stroke(c,'#404352',21,strap);stroke(c,'#776f61',2,strap);
          c.save();c.translate(-48,262);c.rotate(-.59);c.strokeStyle='#c5b98f';c.lineWidth=4;c.strokeRect(-14,-10,28,20);c.restore();
        }
      }else{
        c.strokeStyle=away?cream:k.style==='halves'?k.red:'#660516';c.lineWidth=6;c.lineJoin='round';
        c.fillStyle=ink;c.font='900 49'+face;
        const name=k.name.toUpperCase(),n=String(k.number);
        // The long hair of the first supporter covers the shoulder blades.
        const baseline=k.role==='female'?235:182;
        c.strokeText(name,0,baseline,241);c.fillText(name,0,baseline,241);
        c.font=(k.role==='female'?'900 216':'900 276')+face;c.lineWidth=12;c.strokeText(n,0,419,218);
        c.strokeStyle=away?trim:k.style==='halves'?k.red:gold;c.lineWidth=5;c.strokeText(n,0,419,218);c.fillText(n,0,419,218);
        c.font='bold 14'+face;c.fillText('M U F C',0,453);
      }
      c.restore();
    }
    // The lower strip is reserved for trouser legs and sleeve edges.
    c.fillStyle=k.pants;c.fillRect(0,680,1024,344);
    for(let j=0;j<340;j+=3)stroke(c,'#fff6e70b',1,[[0,680+j],[1024,710+j]]);
    for(const [y,h,color] of [[676,50,k.red],[700,11,trim],[715,6,ink],[726,7,trim]]){
      c.fillStyle=color;c.fillRect(0,y,1024,h);
    }
    c.fillStyle=k.red;c.fillRect(0,740,1024,18);
    c.fillStyle='#ffffee19';
    if(!mobile)for(let y=0;y<1024;y+=5)for(let x=(y%2)*2;x<1024;x+=5)c.fillRect(x,y,1,2);
  });
}

// In the +Z-facing bind pose an observer sees the wearer's left at +X.
// Split triangles on the side seam, never interpolate across the two prints.
// The plain lower band also avoids stretching a number onto a bent sleeve.
// Source GLBs use distinct indexed UV islands for each trouser leg, cuff
// and panel. Classify whole islands rather than clipping at a waist height.
function panels(source){
  const ids=source.index.array,p=source.attributes.position;
  const parent=Int32Array.from({length:p.count},(_,i)=>i);
  function find(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i;
  }
  for(let i=0;i<ids.length;i+=3){
    const a=find(ids[i]);parent[find(ids[i+1])]=a;parent[find(ids[i+2])]=a;
  }
  const regions=new Map();
  for(let i=0;i<p.count;i++){
    const id=find(i),h=p.getY(i);
    if(!regions.has(id))regions.set(id,{lo:h,hi:h});
    const r=regions.get(id);r.lo=Math.min(h,r.lo);r.hi=Math.max(h,r.hi);
  }
  return i=>regions.get(find(ids[i]));
}
export function projectKit(source,k,proxy=false){
  const geo=source.index?source.toNonIndexed():source.clone();
  const {position:p,uv}=geo.attributes;
  const region=!proxy&&source.index?panels(source):null;
  for(let i=0;i<p.count;i+=3){
    const r=region?.(i);
    const front=p.getZ(i)+p.getZ(i+1)+p.getZ(i+2)>.025;
    const pants=r?r.hi<1:false;
    const sleeve=r&&!pants&&r.hi<1.37;
    for(let a=i;a<i+3;a++){
      const x=p.getX(a),h=p.getY(a)+(proxy?.878:0);
      let u=(front?256:768)+(front?1:-1)*Math.max(-.272,Math.min(.272,x))*925;
      let v=(1.47-h)*925;
      if(pants)v=785+190*(1-h);
      else if(sleeve)v=Math.max(684,735+(r.lo-h)*870);
      uv.setXY(a,u/1024,proxy?1-v/1024:v/1024);
    }
  }
  return geo;
}

function map(pic,aniso){
  const t=new CanvasTexture(pic);
  t.flipY=false;t.anisotropy=Math.min(8,aniso);t.minFilter=LinearMipmapLinearFilter;
  return t;
}
function knit(aniso){
  const t=map(image(128,128,c=>{
    c.fillStyle='#b5b5b5';c.fillRect(0,0,128,128);
    for(let y=0;y<128;y+=4)for(let x=y%8?2:0;x<128;x+=4){
      c.fillStyle='#858585';c.fillRect(x,y,2,2);
      c.fillStyle='#e9e9e9';c.fillRect(x+1,y+2,2,1);
    }
  }),aniso);
  t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(12,12);return t;
}

// SkeletonUtils shares the source mesh and materials. Replace only the
// instance's garment and shoes. The loader remains owner of all source maps.
export function dressSupporter(root,actor,anisotropy){
  const k=actor.kit,shirt=root.getObjectByName('Outfit');
  if(!k||!shirt?.isSkinnedMesh||!root.getObjectByName('Hips')?.userData.marketRig)return null;
  const tex=map(actor.jersey,anisotropy);
  tex.colorSpace=SRGBColorSpace;
  const weave=knit(anisotropy);
  const geo=projectKit(shirt.geometry,k);
  const fabric=new MeshStandardMaterial({name:'MU '+k.style,map:tex,bumpMap:weave,
    bumpScale:.00125,roughnessMap:weave,roughness:.94,side:shirt.material.side});
  shirt.geometry=geo;shirt.material=fabric;
  const owned=[tex,weave,geo,fabric];
  const shoe=root.getObjectByName('Shoes');
  if(shoe?.isSkinnedMesh){
    const g=shoe.geometry.clone(),p=g.attributes.position,colors=new Float32Array(p.count*3);
    const stripe=k.accessory==='trainers'?'#ca2028':k.style==='away'?'#bf8445':'#2a3442';
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      const color=y<.029||y>.087||z>.105?cream:Math.abs(y-.054+z*.17)<.012?navy:stripe;
      new Color(color).toArray(colors,i*3);
    }
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    const upper=new MeshStandardMaterial({vertexColors:true,roughness:.65,side:shoe.material.side});
    shoe.geometry=g;shoe.material=upper;owned.push(g,upper);
  }
  return {quality(value){
    const big=value==='ultra';
    if(big===(tex.image.width===2048))return;
    tex.dispose();tex.image=big?jerseyCanvas(k,2048):actor.jersey;tex.needsUpdate=true;
  },dispose(){for(const item of owned)item.dispose()}};
}

export function addAccessories(a){
  const k=a.kit;
  if(k?.accessory==='bottle'){
    // Clip the flask to the outside of the basket, clear of the reserved SKUs.
    const b=group(a.carrying,.145,.022,-.221);
    tube(b,0,0,0,.037,.037,.193,'#437683',16);
    tube(b,0,.099,0,.022,.037,.025,'#99cac6',16);
    tube(b,0,.118,0,.023,.023,.019,gold,16);
    tube(b,0,-.01,0,.038,.038,.063,cream,16);
    hoop(b,0,.048,.018,.027,.004,navy,Math.PI,0,half);
  }
  if(k?.accessory==='sling'){
    const b=group(a.core,.112,.082,.152,.41,true);b.accessory=true;
    b.rotation.z=.28;
    box(b,0,0,0,.177,.125,.061,navy,.021);
    box(b,0,-.012,.03,.149,.073,.023,'#363c46',.01);
    box(b,0,.019,.043,.134,.004,.004,gold);
    box(b,-.059,.008,.047,.008,.026,.005,cream);
  }
}
