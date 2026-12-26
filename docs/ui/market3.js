import {shelfLevels,capacity,chilledSlot} from './chilled3.js?v=20261226-aisle12';
import {extraItem} from './assortment3.js?v=20261226-aisle12';
import {Vector3} from './lib/three.core.min.js';
import {createAisles,buyerTrolley} from './carts3.js?v=20261226-aisle12';
import {mountTV} from './media3.js?v=20261226-aisle12';
import {kitFor} from './manutdKits3.js?v=20261226-aisle12';
import {addAccessories} from './jersey3.js?v=20261226-aisle12';
import {scaleAtTill,cabinetDetails,garnish,chilledPack,divider,foliage,counterShadows} from './storeEnvironment3.js?v=20261226-aisle12';
import {outfitCart,catalogue} from './shopping3.js?v=20261226-aisle12';
import {buildExterior} from './arrival3.js?v=20261226-aisle12';
import {mats} from './life3.js?v=20261226-aisle12';
import {stockBin,shelfProducts,rackOrigin} from './shelf3.js?v=20261226-aisle12';
import {orchard} from './produce3.js?v=20261226-aisle12';
import {fitRegister} from './register3.js?v=20261226-aisle12';
import {person} from './people3.js?v=20261226-aisle12';
import {mobile,box,ball,tube,plane,group,half,tau,hoop,image,shade,seeded,bake} from './mesh3.js?v=20261226-aisle12';
import {booths,plants,visitors,register,frontZ,backZ} from './plan3.js?v=20261226-aisle12';
const pi=Math.PI,white='#fff5d9',wood='#ad6639',oak='#ca884d',honey='#e8ad68',trim='#75422b',pine='#175641',gold='#eabb6e';
const lamp=[1,.96,.76],skyline=[.28,.385,.58],signLight=[.86,.86,.95];
let rand=seeded(),harvest;
const wiggle=n=>(rand()-.5)*n;
function lettering(title,tone,w,h,kind='sign'){
  const resolution=kind==='price'?640:1280;
  return image(resolution,Math.round(resolution*h/w),(c,W,H)=>{
    c.fillStyle=tone;c.fillRect(0,0,W,H);
    for(let j=0;j<18;j++){c.fillStyle='rgba(255,248,218,'+(.012*j/18)+')';c.fillRect(0,0,W,H*(1-j/18))}

    c.strokeStyle=kind==='price'?'#cb9c65':'#e6bf7e';
    c.lineWidth=kind==='price'?8:3;
    c.beginPath();c.roundRect(9,9,W-18,H-18,14);c.stroke();
    c.fillStyle='#fff8df';c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+Math.round(H*(kind==='price'?.52:.58))+(kind==='price'?'px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif':'px "Playfair Display",Inter,"DejaVu Sans",serif');
    if(kind==='price'){
      c.font='bold '+Math.round(H*.415)+'px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
      c.fillText(title.price,W/2,H*.667,W*.84);
      c.fillStyle='#edd5a0';c.font='bold '+Math.round(H*.204)+'px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
      c.fillText(title.name||'',W*.406,H*.269,W*.68);
      c.fillStyle='#ffdc7e';c.fillText('×'+title.qty,W*.858,H*.269,W*.193);
    }else c.fillText(title,W/2,H*.535,W*.81);
    if(kind!=='price')for(const x of [W*.054,W*.946]){
      c.save();c.translate(x,H*.5);c.rotate(.75);c.fillStyle='#efcb87';c.fillRect(-6,-6,12,12);c.restore();
    }
  });
}
function sign(g,x,y,z,w,h,title,color,kind='sign'){
  box(g,x,y,z,w+.068,h+.068,.118,kind==='price'?oak:trim,.035);
  const face=plane(g,x,y,z+.063,w,h,lettering(title,color,w,h,kind));
  face.tone=signLight;return face.pic;
}
let grain,slat,marble;
function materials(){
  const rng=seeded();
  function timber(vertical){
    return image(512,512,c=>{
      c.fillStyle='#faeee1';c.fillRect(0,0,512,512);
      if(vertical){c.translate(512,0);c.rotate(half)}
      for(let j=0;j<498;j++){
        const y=rng()*510,a=rng()*360-150;
        c.strokeStyle=j%3?'#78301633':'#fff9e767';c.lineWidth=.35+rng()*2;
        c.beginPath();c.moveTo(a,y);c.bezierCurveTo(a+156,y+rng()*9,a+260,y-rng()*10,a+150+rng()*540,y);c.stroke();
      }
      const v=c.createLinearGradient(0,0,0,512);
      v.addColorStop(0,'#471b0d37');v.addColorStop(.07,'#471b0d08');
      v.addColorStop(.94,'#471b0d08');v.addColorStop(1,'#51281244');c.fillStyle=v;c.fillRect(0,0,512,512);
    });
  }
  grain=timber(true);slat=timber(false);
  marble=image(1024,256,(c,w,h)=>{
    c.fillStyle='#f5f3ec';c.fillRect(0,0,w,h);
    for(let i=0;i<12800;i++){
      const a=rng()*w,b=rng()*h;
      c.fillStyle=i%3?'#98887428':'#41342b1c';c.fillRect(a,b,rng()*3,rng()*2);
    }
    for(let i=0;i<86;i++){
      const a=rng()*w;
      c.strokeStyle='#9b868112';c.lineWidth=rng()*2.6;
      c.beginPath();c.moveTo(a,0);c.bezierCurveTo(a+63,92,a+122,36+rng()*180,a+240,h);c.stroke();
    }
    counterShadows(c,w,h);

  });

}
function floorMap(){
  return image(2048,2048,(ctx,W,H)=>{
    ctx.translate(W/2,H/2);ctx.scale(W/30.24,H/(frontZ-backZ));ctx.translate(0,-(frontZ+backZ)/2);
    ctx.fillStyle='#a5937f';ctx.fillRect(-15.12,backZ,30.24,frontZ-backZ);
    for(let i=-13;i<=13;i++)for(let j=-7;j<=12;j++){
      const x=(i-.5)*1.2,z=j*1.2;
      ctx.fillStyle=shade('#e1ddcf',Math.round(wiggle(11)));ctx.fillRect(x+.009,z+.009,1.19,1.19);
      ctx.fillStyle='#ffffff49';ctx.fillRect(x+.014,z+.018,1.179,.014);
      ctx.fillStyle='#75533d0b';ctx.fillRect(x+.012,z+.014,.014,1.172);
    }
    // Warm shafts of light and the mullions of the greenhouse windows.
    ctx.save();ctx.transform(1,-.32,.19,1,0,0);
    for(let i=-6;i<6;i++)for(let j=-5;j<9;j++){
      ctx.fillStyle='#fffae644';ctx.fillRect(i*2.3,j*2.8,2.16,2.69);
    }
    ctx.restore();
    for(let j=0;j<47000;j++){
      const r=.009+.035*rand();
      ctx.fillStyle=['#fffaf662','#70554522','#9e724522','#f6efdd66'][j%4];
      ctx.fillRect(wiggle(30),wiggle(24)+4,r,r*.7);
    }
    for(let j=0;j<440;j++){
      const x=wiggle(30),z=wiggle(23)+3.5;
      const glow=ctx.createRadialGradient(x,z,.015,x,z,rand()*.87+.33);
      glow.addColorStop(0,j%2?'#fffaee27':'#6a411711');glow.addColorStop(1,'#eedcc500');
      ctx.fillStyle=glow;ctx.fillRect(x-1.2,z-1.2,2.4,2.4);
    }
    for(const [x,z,w,d] of mats){
      ctx.fillStyle='#4728134c';ctx.fillRect(x-w/2-.02,z-d/2-.012,w+.06,d+.038);
    }
    function shadow(x,z,w,h,alpha){
      ctx.save();ctx.translate(x,z);ctx.scale(w,h);
      let g=ctx.createRadialGradient(0,0,.05,0,0,1);
      g.addColorStop(0,'rgba(58,30,14,'+alpha+')');g.addColorStop(.65,'rgba(68,41,26,'+(alpha*.45)+')');g.addColorStop(1,'rgba(68,41,26,0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    for(const b of booths){
      if(b.chilled)continue;
      ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-b.angle);
      ctx.fillStyle='#43281422';ctx.beginPath();ctx.roundRect(-b.w/2+.8,-1.87,b.w+.58,2.62,.14);ctx.fill();
      for(let j=0;j<10;j++){
        ctx.fillStyle='#3d210d0c';ctx.beginPath();ctx.roundRect(-b.w/2-j*.04,-1.04-j*.036,b.w+j*.08,2.08+j*.072,.18);ctx.fill();
      }
      for(let i=-b.w/2+.23;i<b.w/2;i+=.62)shadow(i,.08,1.03,1.42,.32);
      ctx.restore();
    }
    for(const i of [-1,1])for(let j=-8;j<15;j++){
      shadow(i*14.93,j,1.15,1.42,.34);
    }
    for(const [x,z] of plants)shadow(x+.15,z-.11,.95,.68,.51);
  });
}
function plant(g,x,y,z,h=1.8){
  const t=group(g,x,y,z);t.scale.setScalar(h/1.8);
  tube(t,0,.255,0,.36,.25,.51,'#c77349',12);
  tube(t,0,.493,0,.389,.386,.115,'#e59667',12);
  tube(t,0,.553,0,.347,.347,.014,'#593e30');
  for(let j=0;j<21;j++){
    const a=j*2.4,f=j/21;
    const leaf=group(t,0,.55,0,a);
    const len=.55+rand()*.25+f*.65;
    const tilt=1.27-f+rand()*.16;
    harvest.leaf(leaf,0,0,0,.113,.43*len,0,tilt-half,['#326845','#6e903f','#50703b','#8ca647'][j%4]);
  }
}
function vine(g,x,y,z,width){
  for(let i=0;i<width*6;i++){
    const h=rand()*.62+.14;
    let a=x+i/6;
    for(let k=0;k<h*6;k++)ball(g,a+wiggle(.11),y-k*.125,z+wiggle(.13),.092,.135,.06,['#668f40','#37724b','#a8b247'][i%3],6,0,0,wiggle(1.5));
  }
}
function city(root){
  const glass=image(384,768,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#e2f3fc');grad.addColorStop(1,'#829eb6');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    const rng=seeded();
    for(let j=0;j<22;j++){
      for(let i=0;i<8;i++){
        c.fillStyle=rng()<.25?'#fff6de7c':'#284b603f';
        c.fillRect(i*48+2,j*35+3,43,27);
      }
      c.fillStyle='#30465849';c.fillRect(0,j*35+31,w,2);
    }
    c.fillStyle='#fff9e844';c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(0,h);c.fill();
  });
  for(let side=0;side<4;side++){
    const g=group(root,0,0,3.5,side*half,true);g.tone=skyline;g.city=true;
    for(let i=0;i<22;i++){
      const x=(i-10.5)*3.15+wiggle(.6),h=rand()*5+3,d=(side===2?-42:side%2?-34:-28)-rand()*9;
      let tone=['#95bacc','#8bacc1','#a6c6d5','#9bb4bf','#c2d5d9'][i%5];
      box(g,x,h-4.5,d,2.85,9,2.68,tone).pic=glass;
      if(i%3!==0)box(g,x,h+.37,d,1.72,.75,1.88,tone);
      for(let k=0;k<7;k++){
        const l=box(g,x+wiggle(2.12),h-.32-k*.72,d+1.365,.27,.121,.041,'#ffefbe');
        l.tone=lamp;l.unlit=true;
      }
    }
    if(side===2)continue;
    for(let i=-17;i<18;i++){
      const h=.7+rand()*2.51;
      const z=side%2?-20.1-rand():-24.8-rand(),green=['#5f9568','#78a35b','#528d7b','#588168'][Math.abs(i)%4];
      foliage(g,i*1.23,z,h,green,i%3===0);

    }

  }
}
// Shallow display refrigerators stay behind the collision line along each wall.
function cooler(g,b,products,tickets){
  const edge='#2a4748',silver='#bccdc5';
  cabinetDetails(g);
  box(g,0,1.236,.073,4.818,2.472,.193,edge,.032);
  box(g,0,1.303,.175,4.61,1.92,.046,'#c8e8e8');
  box(g,0,.336,.254,4.801,.664,.43,edge,.022);
  for(let j=0;j<5;j++)box(g,0,.095+j*.048,.48,4.49,.015,.021,silver).finish='metal';
  for(const y of shelfLevels){
    box(g,0,y,.353,4.72,.074,.327,silver).finish='metal';
    box(g,0,y,.52,4.688,.042,.017,white).unlit=true;
  }
  // One door per SKU. Each display unit doubles as the package carried to the till.
  g.bins=[];
  for(const [door,sku] of shelfProducts(b.id).entries()){
    const product=extraItem(sku),item=products.get(sku);
    const center=(door-1.5)*1.17;
    for(let min=1;min<=capacity;min++){
      const {x,y,z}=chilledSlot(door,min);
      const bin=group(g,x,y+.038,z,0,true),pack=group(bin);
      const {wrap,height}=chilledPack(pack,product);
      bin.position.y+=height/2;pack.position.y=-height/2;
      bin.packLabel=wrap;bin.repeatSku=sku;bin.rackPosition=bin.position.clone();
      bin.rackLight=-1;bin.visible=(item?.available||0)>=min;
      g.bins.push({sku,min,bin,size:new Vector3(.117,height,.117)});
    }
    if(item){
      const label=price(item),qty=item.available;
      const pic=sign(g,center,.49,.492,1.027,.253,{price:label,name:item.name,qty},'#213831','price');
      tickets.push({sku,name:item.name,label,qty,pic});
    }
    box(g,center,1.942,.231,1.106,.282,.03,b.color,.008);
    sign(g,center,1.941,.253,1.065,.24,product.name,b.color);
  }
  for(let i=-2;i<=2;i++){
    const x=i*1.17;
    box(g,x,1.33,.53,.055,1.995,.069,edge);
    box(g,x-.034,1.33,.501,.013,1.903,.021,'#f4ffff').unlit=true;
    if(i<2)box(g,x+.079,1.18,.57,.028,.561,.035,silver).finish='metal';
  }
  const pane=group(g,0,0,0,0,true);pane.transparent=pane.pane=true;
  box(pane,0,1.338,.524,4.653,1.979,.006,'#b7e5ee').finish='glass';
  pane.fridge=true;
  for(let i=-2;i<=2;i++){
    const strip=box(g,i*1.17+.03,1.309,.475,.014,1.766,.021,'#edffff');
    strip.unlit=true;strip.tone=[.93,1,1];
  }
  box(g,0,2.344,.275,4.812,.285,.627,edge,.021);
  box(g,0,2.224,.587,4.693,.022,.022,'#e2fbeb').unlit=true;
  const pic=image(640,64,(c,w,h)=>{
    c.fillStyle=edge;c.fillRect(0,0,w,h);
    c.fillStyle=white;c.font='bold 44px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';c.textAlign='center';
    c.fillText(b.name.toUpperCase()+' | 4°C',320,48,602);
  });
  plane(g,0,2.36,.594,2.11,.21,pic);
}
function room(root,photos){
  const floor=group(root,0,0,0,0,true);floor.floor=true;
  plane(floor,0,0,(frontZ+backZ)/2,30.24,frontZ-backZ,floorMap(),-half);
  const textile=image(768,512,(c,w,h)=>{
    c.fillStyle='#416c59';c.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=3){
      c.fillStyle=y%2?'#c1d29736':'#1632254d';c.fillRect(0,y,w,1);
      for(let x=y%2?0:3;x<w;x+=6)c.fillRect(x,y,2,2);
    }
    for(const [d,color,weight] of [[2,'#264e3f',5],[9,'#79927a',6],[18,'#eac589',4],[26,'#a9b589',2],[32,'#345744',3]]){
      c.lineWidth=weight;c.strokeStyle=color;c.strokeRect(d,d,w-2*d,h-2*d);
    }
  });
  for(const [x,z,w,d] of mats){
    box(floor,x,.0056,z,w,.0112,d,'#213f34',.0055).finish='linen';
    plane(floor,x,.012,z,w-.014,d-.014,textile,-half).finish='linen';
  }
  city(root);
  const panes=[],strings=[],pendants=[],pots=[];
  for(const k of [1,3]){
    const w=23.25;
    const z=-15.12;
    const frame=group(root,0,0,3.285,k*half,true);
    frame.gate=true;frame.noShadow=true;panes.push(frame);
    const pane=group(frame,0,0,0,0,true);
    pane.transparent=true;pane.pane=true;
    box(pane,0,3.23,z-.09,w,5.03,.012,'#ccedff').finish='glass';
    box(frame,0,.35,z,w,.7,.26,'#608377');
    box(frame,0,.71,z,w,.1,.45,honey).pic=slat;
    for(let j=-3;j<=3;j++){
      const x=j*w/8;
      box(frame,x,4.658,z,.035,2.164,.072,'#525957');
      box(frame,x,3.741,z,w/8-.094,.046,.084,'#684931');
      for(const side of [-1,1])box(frame,x+side*.32,3.65,z+.072,.073,.22,.12,gold);
    }
    for(let j=0;j<=8;j++){
      const x=(j/8-.5)*w;
      box(frame,x,3.18,z,j%2?.082:.19,6.4,.22,j%2?'#587576':trim);
      if(j%2===0)box(frame,x,.43,z,.34,.86,.42,oak);
    }
    for(const y of [3.56,5.83])box(frame,0,y,z,w,.105,.22,'#52716b');
    box(frame,0,5.92,z,w,.33,.53,trim);
    box(frame,0,5.78,z+.13,w,.085,.49,honey);
    for(const i of [-1,1])vine(frame,i*(w/2-2.15)-1,5.7,z+.34,2.28);
  }
  const outside=buildExterior(root,slat,plant,photos);
  for(const side of [-1,1]){
    vine(outside.front.node,side*5.3-1.41,3.71,2.257,2.71);
    vine(outside.front.node,side*8.27-1.28,5.78,.734,2.54);
  }
  const roof=group(root,0,0,0,0,true);
  for(let i=-7;i<7;i++){
    const x=i*2+1;
    box(roof,x,6.399,3.285,1.988,.076,23.22,'#eeeadd');
    for(let j=0;j<5;j++)box(roof,x,6.354,-7.1+j*4.64,1.984,.018,.023,'#9eaba3');
  }
  for(const s of [-1,1])box(roof,s*14.55,6.399,3.285,1.1,.076,23.22,'#eeeadd');
  for(let i=-14;i<=14;i++)box(roof,i,6.31,3.5,.06,.09,22.86,'#304e4a');
  for(const x of [-13,-9,-5,-1,1,5,9,13]){
    for(let j=-2;j<=2;j++){
      const z=3.3+j*4.9;
      box(roof,x,6.125,z,.242,.192,4.25,'#36504e');
      box(roof,x,6.024,z,.182,.022,4.19,'#fff8df').unlit=true;
    }
  }
  for(const x of [-12,-8,-4,0,4,8,12])box(roof,x,6.13,3.5,.27,.28,23.1,wood);
  for(const z of [-6.5,-1.6,3.3,8.2,13.1])box(roof,0,6.12,z,30,.24,.36,wood);
  for(const [x,z] of plants){
    const pot=group(root,x,0,z,0,true);pots.push(pot);
    plant(pot,0,0,0,2.35+rand()*.55);
  }
  for(const z of [-5.5,-.7,6.8,11.3]){
    for(const x of [-7.15,-2.55,2.55,7.15]){
      const px=z===6.8&&x===2.55?5.05:x;
      const pendant=group(root,px,0,z,0,true);pendants.push(pendant);
      const height=4.42+wiggle(.4);
      tube(pendant,0,(6.16+height)/2,0,.024,.024,6.16-height,trim,6);
      tube(pendant,0,height+.06,0,.09,.1,.21,gold);
      tube(pendant,0,height-.13,0,.115,.432,.295,pine,16);
      tube(pendant,0,height-.29,0,.432,.437,.037,gold,16);
      pendant.bulbs=[[px,height-.31,z,.50]];
      const bulb=ball(pendant,0,height-.31,0,.18,.14,.18,'#fff1b5');bulb.unlit=true;bulb.tone=lamp;
    }
  }
  for(const z of [-5.07,.25,10.2]){
    const row=group(root,0,0,z,0,true);strings.push(row);
    for(let i=-14;i<14;i++){
      const start=4.25+.0063*i*i,end=4.25+.0063*(i+1)**2;
      box(row,(i+.5)*.72,(start+end)/2,0,.75,.026,.021,'#524732',0,0,0,Math.atan((end-start)/.72));
      tube(row,i*.72,start-.075,0,.042,.04,.155,trim,6);
      (row.bulbs??=[]).push([i*.72,start-.2,z,.31]);
      const bulb=ball(row,i*.72,start-.2,0,.084,.109,.084,'#fff1ad',7);bulb.unlit=true;bulb.tone=lamp;
    }
  }
  return {panes,strings,pendants,pots,roof,outside};
}
function basket(g,x,y,z){
  const b=group(g,x,y,z);
  b.finish='wicker';
  tube(b,0,0,0,.29,.212,.34,'#985724',32);
  for(let j=0;j<15;j++){
    const r=.22+j*.0054;
    hoop(b,0,-.154+.023*j,0,r,.014,j%2?'#e6af69':'#d89851',tau,half);
  }
  for(let j=0;j<24;j++){
    const v=group(b,0,0,0,j*tau/24);
    box(v,0,0,.267,.012,.338,.015,j%2?'#a76736':'#bf803f',0,.228);
  }
  tube(b,0,.171,0,.311,.308,.044,'#ebb166',32);
  tube(b,0,.196,0,.28,.27,.01,'#75441e',32);
  hoop(b,0,.19,0,.295,.016,'#f6c685',tau,half);
  hoop(b,0,.16,0,.282,.022,'#774224',pi,0,half);
  for(const s of [-1,1]){
    ball(b,0,.168,s*.294,.035,.036,.025,gold,10).finish='metal';
  }
  return b;
}
function hold(a){
  const hand=a.arms[0].wrist;
  a.handle=group(hand,.032,-.08317,.004,0,true);
  const carrying=basket(a.handle,0,-.27183,0);
  carrying.moving=true;
  carrying.scale.set(.515,.615,.71);
  a.contents=[];
  for(let i=0;i<5;i++){
    const d=i*tau/5,r=group(carrying,Math.cos(d)*.171,.22,Math.sin(d)*.151,d,true);a.contents.push(r);
    const color=['#ea5632','#82a52d','#ed9028','#be331e','#91b34e'][i];
    ball(r,0,0,0,.106,.098,.095,color,14).finish='produce';
    tube(r,0,.099,0,.007,.01,.046,trim,6,.3);
    ball(r,.043,.103,0,.063,.008,.028,'#4b812d',9,0,.27,.17).finish='leaf';
  }
  for(let i=0;i<3;i++)harvest.leaf(a.contents[1],0,.077,0,.055,.123,1.37*i,-1.13,'#78a341');
  return carrying;
}
const price=p=>!p?'Tạm ngưng':p.available?p.price.toLocaleString('vi-VN')+' đ':'Hết hàng';
// The three price cards identify the front row. The slim strip beneath them
// lists the remaining SKUs, including their complete quantities on the shelf.
function shelfStrip(node,width,items,color){
  const pic=image(1248,116,()=>{});
  const face=plane(node,0,.309,.995,width*.701,.258,pic);
  face.tone=signLight;
  const c=pic.getContext('2d'),cols=Math.min(3,items.length),cell=1248/cols;
  const rows=Math.ceil(items.length/cols),h=116/rows;
  let old=[];
  node.refreshStrip=(catalog,invalidate)=>{
    const counts=items.map(p=>catalog.get(p.sku)?.available??0);
    if(counts.every((n,i)=>n===old[i]))return;
    old=counts;
    c.fillStyle=shade(color,-23);c.fillRect(0,0,1248,116);
    c.textBaseline='middle';
    for(let i=0;i<items.length;i++){
      const x=i%cols*cell,y=h*(.5+Math.floor(i/cols));
      if(x){c.fillStyle='#eace9b77';c.fillRect(x,y-.3*h,2,.6*h)}
      c.font='bold '+Math.min(47,Math.round(h*.61))+'px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
      c.fillStyle='#fff7de';c.textAlign='left';c.fillText(items[i].name||'',x+16,y,cell*.69);
      c.fillStyle=counts[i]?'#ffdc7e':'#ff9681';c.textAlign='right';
      c.fillText('×'+counts[i],x+cell-16,y,cell*.2);
    }
    invalidate?.(pic);
  };
}
// A ticket belongs to the SKU. Repeated facings share a single painted label.
function edgeLabel(item,photo,tint){
  const pic=image(576,106,()=>{});
  let shown;
  const refresh=(p,invalidate)=>{
    const label=price(p);
    if(label===shown)return;
    shown=label;
    const c=pic.getContext('2d');
    c.fillStyle='#fff9e9';c.fillRect(0,0,576,106);
    c.fillStyle=tint;c.fillRect(0,0,104,106);c.fillRect(104,98,472,8);
    if(photo){
      const edge=Math.min(photo.width,photo.height);
      c.drawImage(photo,(photo.width-edge)/2,(photo.height-edge)/2,edge,edge,4,4,96,96);
    }else{
      c.fillStyle='#ffe9a1';
      for(const s of [-1,1]){
        c.save();c.translate(52+s*13,50);c.rotate(s*.61);
        c.beginPath();c.ellipse(0,0,11,26,0,0,tau);c.fill();c.restore();
      }
    }
    c.fillStyle='#1a3d33';c.textBaseline='middle';c.textAlign='left';
    c.font='bold 32px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';c.fillText(item.name||item.sku,118,29,295);
    c.fillStyle='#605942';c.font='23px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
    c.fillText(item.unit||item.sku,118,72,124);
    c.fillStyle=p?.available?tint:'#a83928';c.font='bold 40px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
    c.textAlign='right';c.fillText(label,416,72,167);
    c.fillStyle='#29322b';
    for(let x=438,i=0;x<559;i++){
      const n=item.sku.charCodeAt(i%item.sku.length);
      const bar=2+((n>>i%5)&3);
      c.fillRect(x,17,bar,47);x+=bar+2+(n%3);
    }
    c.textAlign='center';c.font='bold 15px Inter,"DejaVu Sans",Arial,sans-serif';c.fillText(item.sku,500,81,126);
    invalidate?.(pic);
  };
  refresh(item);
  return {pic,sku:item.sku,refresh};
}
// Paint contact shadows into the removable shelf liner. A stock change
// updates only affected liners and the shadow never travels with the item.
function shelfLiner(q,width,bins,cold){
  const w=width-.05,d=.382;
  const pic=image(mobile?144:384,mobile?42:112,()=>{});
  const liner=plane(q,0,.03,-.02,w,d,pic,-half);
  liner.tone=cold?[.69,.84,.99]:[.84,.75,.62];
  let previous=-1;
  function refresh(invalidate){
    const count=bins.reduce((n,r)=>n+Number(r.bin.visible),0);
    if(count===previous)return;
    previous=count;
    const c=pic.getContext('2d'),W=pic.width,H=pic.height;
    const grad=c.createLinearGradient(0,0,0,H);
    grad.addColorStop(0,cold?'#526365':'#67402a');
    grad.addColorStop(.48,cold?'#a5bbb9':'#c68d52');
    grad.addColorStop(.94,cold?'#cad9d6':'#d2995e');
    grad.addColorStop(1,cold?'#687e83':'#804723');
    c.fillStyle=grad;c.fillRect(0,0,W,H);
    for(let i=1;i<19;i++){
      c.fillStyle='#31170447';c.fillRect(i*W/19,0,2,H);
      c.fillStyle='#fff7c963';c.fillRect(i*W/19+2,0,1,H);
    }
    for(const {bin,size} of bins)if(bin.visible){
      const {x,z}=bin.position;
      c.save();c.translate((.5+x/w)*W,(.5+(z+.02)/d)*H);
      c.scale((.018+size.x*.79)*W/w,(.017+size.z*.74)*H/d);
      const shadow=c.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#180c06b6');shadow.addColorStop(.47,'#20100777');shadow.addColorStop(1,'#20100700');
      c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
    }
    invalidate?.(pic);
  }
  refresh();
  return refresh;
}
function backPanel(cold){
  return image(512,112,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);
    g.addColorStop(0,cold?'#d7f4f3':'#ffd88a');g.addColorStop(.21,cold?'#8bafae':'#99663d');
    g.addColorStop(.95,cold?'#435859':'#513326');g.addColorStop(1,'#232627');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    if(cold){
      for(let y=10;y<H;y+=12)for(let x=4;x<W;x+=19){
        c.fillStyle='#e0fff962';c.fillRect(x,y,10,5);
        c.fillStyle='#213535cc';c.fillRect(x,y,10,4);
      }
    }else{
      for(let i=0;i<18;i++){
        const x=i*W/18;
        c.fillStyle='#2d120866';c.fillRect(x,0,2,H);
        c.fillStyle='#ffe5b54f';c.fillRect(x+2,0,1.5,H);
        c.fillStyle='#2410031a';c.fillRect(x+6,0,1.5,H);c.fillRect(x+11,0,3,H);
      }
    }
  });
}
function casework(g,b,products,tickets,photos){
  const {w,id,color}=b;
  garnish(g,b,slat);
  const plank=id==='pay'?trim:wood;
  const counter=id==='pay';
  box(g,0,counter?.39:.35,counter?.499:0,w-.18,counter?.77:.69,counter?.812:1.81,plank,.066);
  box(g,0,.098,counter?.5:0,w-.03,.138,counter?.88:1.858,trim,.025);
  for(let j=0,n=Math.floor(w/.19);j<n;j++){
    box(g,(j-(n-1)/2)*(w-.14)/n,.426,.91,(w-.14)/n-.012,.662,.058,shade(id==='pay'?'#814630':oak,Math.round(wiggle(18)))).pic=grain;
  }
  const table=box(g,0,counter?.874:.686,counter?.49:0,w+.045,.135,counter?1.01:1.99,counter?'#eee2c9':trim,.04);
  table.finish=counter?'stone':'wood';table.pic=counter?marble:slat;
  box(g,0,.133,.948,w-.09,.026,.027,gold);
  if(id==='pay'){
    sign(g,0,.449,.978,2.35,.401,'Thực phẩm sạch',pine);
    fitRegister(g,grain,slat,plant);scaleAtTill(g);
    return;
  }
  const cols=3,ww=(w-.3)/cols;
  g.bins=[];
  const tags=shelfProducts(id);
  const cold=['fish','meat','bean'].includes(id);
  const panel=backPanel(cold),cards=new Map(),liners=[];
  g.refreshDisplay=(catalog,invalidate)=>{
    for(const card of cards.values())card.refresh(catalog.get(card.sku),invalidate);
    for(const refresh of liners)refresh(invalidate);
  };
  const lining=cold?'#557076':'#604135',rim=cold?'#b9cdcc':'#db9856';
  box(g,0,1.26,.489,w-.087,1.156,.102,lining,.024);
  box(g,0,1.224,-.153,w-.132,.897,1.196,cold?'#476965':wood,.041).pic=slat;
  box(g,0,1.693,-.156,w-.064,.063,1.206,oak).pic=slat;
  for(let j=-12;j<=12;j++)box(g,(w-.29)*j/25,1.218,-.761,.076,.932,.04,cold?'#639393':oak).pic=grain;
  for(const side of [-1,1]){
    box(g,side*(w/2-.106),1.245,.109,.096,1.07,1.614,lining,.016);
    box(g,side*(w/2-.101),1.245,.95,.075,1.08,.065,rim,.009);
  }
  for(let j=0;j<3;j++)for(let i=0;i<cols;i++){
    const index=j*cols+i,{x,y,z}=rackOrigin(w,index);
    const q=group(g,x,y,z);
    q.tone=cold?[.76,.875,.999]:[.93,.806,.716];
    box(q,0,0,-.044,ww-.012,.055,.483,lining);
    box(q,0,.012,-.02,ww-.045,.029,.397,cold?'#bac6ca':'#b5763d').pic=slat;
    for(const side of [-1,1])divider(q,side*(ww/2-.029),cold,id);
    box(q,0,.018,.184,ww-.021,.077,.032,rim).pic=slat;
    box(q,0,.006,.202,ww-.045,.026,.011,cold?'#3c686c':trim);
    box(q,0,.043,.201,ww-.044,.008,.009,cold?'#c1dad7':gold).finish='metal';
    box(q,0,.306,-.039,ww-.02,.038,.469,lining);
    const rail=box(q,0,.284,.096,ww-.143,.015,.058,cold?'#edffff':'#fff1cf');
    rail.unlit=true;rail.tone=lamp;
    const wall=plane(q,0,.158,-.282,ww-.052,.298,panel);
    wall.tone=cold?[.86,.96,.99]:[.91,.82,.72];
    const count=g.bins.length;
    stockBin(q,id,index,ww-.08,products,g.bins,harvest,rand);
    liners.push(shelfLiner(q,ww,g.bins.slice(count),cold));
    const sku=tags[index%tags.length],item=products.get(sku);
    if(item){
      if(!cards.has(sku))cards.set(sku,edgeLabel(item,photos?.get(sku.toLowerCase()),color));
      const rail=group(q,0,j?.006:.018,.218);
      rail.rotation.x=-.136;
      box(rail,0,0,0,.525,.103,.023,lining,.006);
      plane(rail,0,0,.013,.508,.093,cards.get(sku).pic).tone=signLight;
      for(const side of [-1,1]){
        box(rail,0,side*.049,.015,.516,.005,.004,rim);
        tube(q,side*(ww/2-.089),.01,.21,.009,.009,.009,gold,8,half).finish='metal';
      }
    }
  }
  box(g,0,1.756,.738,w-.148,.077,.61,lining,.012);
  box(g,0,1.784,.74,w-.153,.038,.627,rim).pic=slat;
  const front=tags.slice(0,3);
  for(const [index,sku] of front.entries()){
    const i=index-(front.length-1)*.5;
    const item=products.get(sku);
    if(item){
      const label=price(item),qty=item.available;
      const pic=sign(g,i*ww,.624,1.008,.896,.221,{price:label,name:item.name,qty},'#213831','price');
      tickets.push({sku:item.sku,name:item.name,label,qty,pic});
    }
  }
  box(g,0,.308,.96,w*.72,.314,.056,color,.026);
  for(const s of [-1,1])box(g,0,.308+s*.139,.995,w*.706,.012,.013,gold);
  const other=tags.slice(3).map(sku=>products.get(sku)).filter(Boolean);
  if(other.length){
    shelfStrip(g,w,other,color);
    g.refreshStrip(products);
  }else{
    for(let i=-2;i<=2;i++)if(i)box(g,i*.409,.307,.998,.063,.063,.019,gold,0,0,0,.785);
    for(const side of [-1,1]){
      ball(g,side*.063,.318,1.003,.053,.109,.017,'#ffe2a3',10,0,0,-side*.745);
      box(g,side*.052,.3,1.022,.007,.121,.009,color,0,0,0,-side*.749);
    }
  }
  for(const side of [-1,1]){
    // A brass rim, fasteners and a narrow return panel on either end of the counter.
    box(g,side*(w/2-.058),.44,.951,.088,.631,.058,trim,.01);
    for(const y of [.184,.685])ball(g,side*(w/2-.058),y,.987,.024,.024,.011,gold,7);
    for(let j=-3;j<=3;j++)box(g,side*(w/2-.091),.429,j*.244,.027,.617,.237,j%2?oak:wood).pic=grain;
  }
}
// Numbered islands with a timber ceiling, a diffused light strip and a
// double-sided direction sign so the aisle can be read from both approaches.
function canopy(g,b){
  const {w,color,id}=b,till=id==='pay',y=till?3.21:2.99;
  const iron='#223f3c',warm='#ffefd1';
  const number=String(booths.filter(a=>a.category).indexOf(b)+1).padStart(2,'0');
  const board=image(1024,140,(c,W,H)=>{
    c.fillStyle='#103f34';c.fillRect(0,0,W,H);
    c.fillStyle=till?'#e6b750':color;c.fillRect(0,0,147,H);
    c.fillStyle=till?'#193e37':'#fffce7';
    c.font='bold 75px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(till?'₫':number,73,74);
    c.fillStyle='#fff9ea';c.font='bold 83px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';
    c.fillText(b.name,569,74,712);
    c.fillStyle='#a8d77e';
    for(const r of [-1,1]){
      c.save();c.translate(954+r*11,70-r*6);c.rotate(.75*r);
      c.beginPath();c.ellipse(0,0,10,22,0,0,tau);c.fill();c.restore();
    }
  });
  box(g,0,y+.051,-.048,w+.21,.197,2.24,iron,.04);
  for(let j=-5;j<=5;j++)box(g,0,y-.066,j*.184-.056,w-.114,.056,.159,oak).pic=slat;
  for(const side of [-1,1]){
    const x=side*(w/2-.098);
    for(const z of [till?-1.37:-.82,.81]){
      box(g,x,y/2,z,.097,y,.108,iron,.009);
      box(g,x,y/2,z+.055,.045,y,.006,honey).pic=grain;
      for(const h of [1.041,y-.184])box(g,x,h,z,.103,.087,.118,gold,.008);
    }
    const sideSign=group(g,0,y-.153,side>0?1.071:-1.161,side>0?0:pi);
    box(sideSign,0,0,0,w+.22,.612,.13,iron,.027);
    const sign=plane(sideSign,0,0,.069,w+.174,.557,board);sign.tone=signLight;
    box(sideSign,0,-.29,.069,w+.155,.023,.013,gold);
    box(sideSign,0,.252,-.34,w+.15,.077,.44,wood).pic=slat;
    box(g,0,y-.102,side*.681,w-.512,.036,.102,iron);
    const strip=box(g,0,y-.125,side*.681,w-.53,.015,.078,warm);
    strip.tone=lamp;strip.unlit=true;
    for(const k of [-1,1]){
      tube(g,k*w*.333,y-.112,side*.205,.111,.119,.061,iron,14);
      const led=tube(g,k*w*.333,y-.147,side*.205,.09,.09,.017,warm,14);
      led.unlit=true;led.tone=lamp;
    }
  }
  for(let j=-3;j<=3;j++)box(g,0,y+.159,j*.205-.061,w+.125,.033,.173,oak).pic=slat;
}
// The synchronous path remains useful for the desktop and the software renderer.
export function buildMarket(products=[],photos){
  const steps=marketSteps(products,photos);
  let step;
  do{step=steps.next()}while(!step.done);
  return step.value;
}
export function* marketSteps(products=[],photos,gpuOnly=false){
  const items=new Map(products.map(p=>[p.sku,p])),tickets=[];
  rand=seeded();materials();harvest=orchard();
  // Bake independent sections before allocating the next one. Only the
  // moving skeletons and packed buffers survive each frame boundary.
  const root=group(null,0,0,0,0,true),draws=[];
  let world=mobile?group(root,0,0,0,0,true):root;
  function commitSection(){
    draws.push(...bake(world,gpuOnly));
    world=group(root,0,0,0,0,true);
  }
  const roomParts=room(world,photos);
  if(mobile){commitSection();yield 'Đang chuẩn bị xe đẩy…'}
  roomParts.tv=mountTV(world);
  const aisles=createAisles(world);
  const scanner=group(world,0,.961,booths.find(b=>b.id==='pay').z+.318,0,true);
  scanner.visible=false;scanner.noShadow=true;
  for(const z of [-.04,0,.04])box(scanner,0,.002,z,.426,.005,.009,'#77ffc1').unlit=true;
  const changeCard=group(world,0,0,0,0,true);
  changeCard.visible=false;
  box(changeCard,0,0,0,.085,.004,.056,'#315f86',.001);
  box(changeCard,-.018,.003,0,.017,.002,.012,gold);
  box(changeCard,.016,.003,.014,.033,.002,.004,white);
  if(mobile){commitSection();yield 'Đang xếp hàng lên kệ…'}
  const stands=[];
  for(const b of booths){
    const node=group(world,b.x,0,b.z,b.angle,true);node.gate=true;
    if(b.chilled)cooler(node,b,items,tickets);
    else{casework(node,b,items,tickets,photos);canopy(node,b)}
    stands.push({...b,node});
    if(mobile&&stands.length%3===0){commitSection();yield 'Đang xếp hàng · '+stands.length+'/'+booths.length}
  }
  const visitorsStyle=[
    {style:'long',shirt:'#b35368',pants:'#f3d8b5',size:1,basket:true},
    {style:'short',shirt:'#6393b3',tone:'#f1e2d1',pants:'#394358',woman:false,locks:'#261d19',size:1.068},
    {style:'bun',shirt:'#df9937',tone:'#fcefe4',pants:'#91604b',size:.967,locks:'#51301d'},
    {style:'short',glasses:true,shirt:'#986045',tone:'#ddc8bc',locks:'#554639',pants:'#3c514c',woman:false,size:1.04},
    {style:'ponytail',glasses:true,shirt:'#338678',tone:'#f7e4d9',pants:'#35445a',size:1.017,locks:'#39221e'},
    {style:'short',shirt:'#855880',tone:'#ffede4',pants:'#303b4b',woman:false,size:1.009},
    {style:'bun',glasses:true,shirt:'#5978af',tone:'#f5d6c2',pants:'#3e3946',size:.94,locks:'#201919'},
    {style:'short',shirt:'#287058',tone:'#e9c6b0',pants:'#414247',woman:false,size:1.056},
    {style:'long',shirt:'#c76b46',pants:'#f6ceb7',size:.982,locks:'#4a2517'},
    {style:'short',woman:false,shirt:'#137b54',pants:'#193830',size:1.084,tone:'#f3cbad',locks:'#1c1922'},
    {style:'bun',shirt:'#f5ead3',pants:'#263552',size:.955,tone:'#ffebe1',locks:'#6c3528'},
    {style:'short',woman:false,shirt:'#8e1223',pants:'#20242d',size:1.02,tone:'#e8c1a8',locks:'#3e241b'},
    {style:'ponytail',shirt:'#246a94',pants:'#ece6d2',size:1.045,tone:'#ffdfce',locks:'#251121'}
  ];
  const people=[];
  for(const [i,[x,z,yaw]] of visitors.entries()){
    const kit=kitFor(i),style=visitorsStyle[i];
    const shopper=person(world,x,z,yaw,{...style,kit,shirt:kit?.red||style.shirt,pants:kit?.pants||style.pants,basket:true,walking:true});
    outfitCart(shopper,i);addAccessories(shopper);people.push(shopper);
    if(mobile&&people.length%3===0){commitSection();yield 'Đang đón khách · '+people.length+'/'+visitors.length}
  }
  const employee={style:'bun',shirt:'#faf9f4',pants:'#43372b',employee:true};
  const cashier=person(world,register.x,register.z,0,employee);
  people.push(cashier);

  const cloth=image(128,128,(c,W,H)=>{
    const grd=c.createRadialGradient(64,64,18,64,64,64);
    grd.addColorStop(0,'#4e2d1b7a');grd.addColorStop(.48,'#573a2560');grd.addColorStop(1,'#53352100');
    c.fillStyle=grd;c.fillRect(0,0,W,H);
  });
  const shadow=group(world,0,.014,0,0,true);
  shadow.transparent=true;
  plane(shadow,0,0,0,.922,.623,cloth,-half);
  const seller=person(world,0,0,pi,{...employee,player:true,basket:true,locks:'#3b221c'});
  seller.body.visible=false;
  const player=person(world,0,0,pi,{style:'ponytail',shirt:'#195642',pants:'#242f48',basket:true,player:true,locks:'#3b221c'});
  player.carrying=hold(player);
  player.handle.accessory=true;
  player.role='thu';
  const trolley=buyerTrolley(world);
  for(const a of [...people,...aisles.people,player,seller])for(const leg of a.legs){
    const disc=leg.shade=group(world,0,.002,0,0,true);
    disc.noShadow=disc.transparent=true;
    plane(disc,0,0,0,.33,.465,cloth,-half);
  }
  // One reusable destination marker and a short trail in world space.
  const target=group(world,0,.031,0,0,true);
  target.visible=false;target.noShadow=true;
  for(const [r,c] of [[.268,'#1a6553'],[.232,'#fff2b0']])
    hoop(target,0,0,0,r,.019,c,tau,half).unlit=true;
  const trail=Array.from({length:14},()=>{
    const dot=group(world,0,.028,0,0,true);
    ball(dot,0,0,0,.053,.012,.053,'#287761',8).unlit=true;
    dot.visible=false;return dot;
  });
  function updatePrices(products,invalidate){
    const catalog=new Map(products.map(p=>[p.sku,p]));
    for(const {node} of stands){
      for(const {bin,sku,min} of node.bins||[])bin.visible=(catalog.get(sku)?.available??0)>=min;
      node.refreshStrip?.(catalog,invalidate);
      node.refreshDisplay?.(catalog,invalidate);
    }
    for(const label of tickets){
      const value=price(catalog.get(label.sku)),qty=catalog.get(label.sku)?.available||0;
      if(value===label.label&&qty===label.qty)continue;
      const art=lettering({price:value,name:label.name,qty},'#213831',.896,.221,'price');
      const c=label.pic.getContext('2d');
      c.save();c.resetTransform();c.drawImage(art,0,0);c.restore();label.label=value;label.qty=qty;invalidate(label.pic);
    }
  }
  const showSale=stands.find(b=>b.id==='pay').node.showSale;
  draws.push(...bake(world,gpuOnly));
  const goods=catalogue(stands,draws);
  return {world:root,stands,people,aisles,trolley,roster:[...people,...aisles.people,player],cashier,player,seller,shadow,trail,target,scanner,changeCard,showSale,...roomParts,draws,goods,updatePrices};
}
