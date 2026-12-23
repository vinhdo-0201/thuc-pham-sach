import {buildExterior} from './arrival3.js?v=20261223-market3';
import {mats} from './life3.js?v=20261223-market3';
import {orchard} from './produce3.js?v=20261223-market3';
import {fitRegister} from './register3.js?v=20261223-market3';
import {person} from './people3.js?v=20261223-market3';
import {box,ball,tube,plane,group,half,tau,hoop,image,shade,seeded,bake} from './mesh3.js?v=20261223-market3';
import {booths,plants,visitors,register} from './plan3.js?v=20261223-market3';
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
    c.font='bold '+Math.round(H*(kind==='price'?.52:.58))+(kind==='price'?'px Inter,Arial,sans-serif':'px "Playfair Display",Georgia,serif');
    if(kind==='price'){
      c.font='bold '+Math.round(H*.415)+'px Inter,Arial,sans-serif';
      c.fillText(title.price,W/2,H*.667,W*.84);
      c.fillStyle='#edd5a0';c.font='bold '+Math.round(H*.204)+'px Inter,Arial,sans-serif';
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
let grain,slat,clothMap,marble;
function materials(){
  const rng=seeded();
  function timber(vertical){
    return image(512,512,c=>{
      c.fillStyle='#faeee1';c.fillRect(0,0,512,512);
      if(vertical){c.translate(512,0);c.rotate(half)}
      for(let j=0;j<315;j++){
        const y=rng()*510,a=rng()*360-150;
        c.strokeStyle=j%3?'#86391a23':'#fff9e767';c.lineWidth=.35+rng()*2;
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
    for(const [x,y,wid] of [[390,70,84],[512,91,67],[617,74,62],[745,60,103],[185,71,99]]){
      const grad=c.createRadialGradient(x,y,3,x,y,wid);
      grad.addColorStop(0,'#2518099a');grad.addColorStop(1,'#33251400');
      c.fillStyle=grad;c.fillRect(x-wid,y-wid,wid*2,wid*2);
    }
  });
  clothMap=image(128,512,c=>{
    c.fillStyle='#fffcfa';c.fillRect(0,0,128,512);
    for(let i=0;i<128;i++){
      c.fillStyle='rgba(60,30,10,'+(.051+.032*Math.cos(i*.124)+.017*rng())+')';
      c.fillRect(i,0,1,512);
    }
    for(let i=0;i<512;i+=3){c.fillStyle='#51271409';c.fillRect(0,i,128,1)}
  });
  clothMap.weave=true;
}
function floorMap(){
  return image(2048,2048,(ctx,W,H)=>{
    const unit=W/24;
    ctx.translate(W/2,H/2);ctx.scale(unit,unit);ctx.translate(0,-3.5);
    ctx.fillStyle='#a5937f';ctx.fillRect(-12,-8.5,24,24);
    for(let i=-10;i<=10;i++)for(let j=-7;j<=12;j++){
      const x=(i-.5)*1.2,z=j*1.2;
      ctx.fillStyle=shade('#dcceba',Math.round(wiggle(14)));ctx.fillRect(x+.009,z+.009,1.19,1.19);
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
      ctx.fillRect(wiggle(24),wiggle(24)+4,r,r*.7);
    }
    for(let j=0;j<440;j++){
      const x=wiggle(23),z=wiggle(23)+3.5;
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
      ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-b.angle);
      ctx.fillStyle='#43281422';ctx.beginPath();ctx.roundRect(-b.w/2+.8,-1.87,b.w+.58,2.62,.14);ctx.fill();
      for(let j=0;j<10;j++){
        ctx.fillStyle='#3d210d0c';ctx.beginPath();ctx.roundRect(-b.w/2-j*.04,-1.04-j*.036,b.w+j*.08,2.08+j*.072,.18);ctx.fill();
      }
      for(let i=-b.w/2+.23;i<b.w/2;i+=.62)shadow(i,.08,1.03,1.42,.32);
      ctx.restore();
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
      const x=(i-10.5)*3.15+wiggle(.6),h=rand()*5+3,d=(side%2?-22:-28)-rand()*9;
      let tone=['#95bacc','#8bacc1','#a6c6d5','#9bb4bf','#c2d5d9'][i%5];
      box(g,x,h-4.5,d,2.85,9,2.68,tone).pic=glass;
      if(i%3!==0)box(g,x,h+.37,d,1.72,.75,1.88,tone);
      for(let k=0;k<7;k++){
        const l=box(g,x+wiggle(2.12),h-.32-k*.72,d+1.365,.27,.121,.041,'#ffefbe');
        l.tone=lamp;l.unlit=true;
      }
    }
    for(let i=-17;i<18;i++){
      const h=.7+rand()*2.51;
      const z=side%2?-14.1-rand():-24.8-rand(),green=['#5f9568','#78a35b','#528d7b','#588168'][Math.abs(i)%4];
      ball(g,i*1.23,h*.31,z,1.85,h*.78,1.23,green,9);
      if(i%3===0){
        tube(g,i*1.23,h*.64,z+.35,.061,.13,h*1.26,'#876342',7);
        for(let j=0;j<5;j++)ball(g,i*1.23+.72*Math.cos(j*2.44),h*1.4+.64*Math.sin(j*2.44),z+.14,.82,.92,.76,shade(green,8*j-12),9);
      }
    }

  }
}
function room(root){
  const floor=group(root,0,0,0,0,true);floor.floor=true;
  plane(floor,0,0,3.5,24,24,floorMap(),-half);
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
    box(floor,x,.005,z,w,.01,d,'#314f40',.004).finish='linen';
    plane(floor,x,.012,z,w,d,textile,-half).finish='linen';
  }
  city(root);
  const panes=[],strings=[],pendants=[],pots=[];
  for(const k of [1,3]){
    const w=23.25;
    const z=-10.12;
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
  const outside=buildExterior(root,slat,plant);
  for(const side of [-1,1]){
    vine(outside.front.node,side*5.3-1.41,3.71,2.257,2.71);
    vine(outside.front.node,side*8.27-1.28,5.78,.734,2.54);
  }
  const roof=group(root,0,0,0,0,true);
  for(let i=-9;i<=9;i++)box(roof,i,6.31,3.5,.06,.09,22.86,'#304e4a');
  for(const x of [-8,-4,0,4,8])box(roof,x,6.13,3.5,.27,.28,23.1,wood);
  for(const z of [-6.5,-1.6,3.3,8.2,13.1])box(roof,0,6.12,z,20,.24,.36,wood);
  for(const [x,z] of plants){
    const pot=group(root,x,0,z,0,true);pots.push(pot);
    plant(pot,0,0,0,2.35+rand()*.55);
  }
  for(const z of [-5.5,-.7,6.8,11.3]){
    for(const x of [-7.15,-2.55,2.55,7.15]){
      const pendant=group(root,x,0,z,0,true);pendants.push(pendant);
      const height=4.42+wiggle(.4);
      tube(pendant,0,(6.16+height)/2,0,.024,.024,6.16-height,trim,6);
      tube(pendant,0,height+.06,0,.09,.1,.21,gold);
      tube(pendant,0,height-.13,0,.115,.432,.295,pine,16);
      tube(pendant,0,height-.29,0,.432,.437,.037,gold,16);
      pendant.bulbs=[[x,height-.31,z,.50]];
      const bulb=ball(pendant,0,height-.31,0,.18,.14,.18,'#fff1b5');bulb.unlit=true;bulb.tone=lamp;
    }
  }
  for(const z of [-3.4,4.9,10.2]){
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
  if(a.walking){
    const packet=a.packet=group(a.arms[1].wrist,0,-.112,0,0,true);
    box(packet,0,0,0,.092,.162,.107,'#efa655',.01);
    box(packet,0,-.004,0,.094,.066,.11,pine);
    const bag=a.paperBag=group(a.handle,0,-.284,0,0,true);
    box(bag,0,0,0,.225,.372,.288,'#ce9458',.012);
    for(const side of [-1,1]){
      hoop(bag,side*.066,.181,0,.096,.008,'#8d5429',pi,0,half);
      box(bag,side*.114,0,0,.007,.063,.287,pine);
      box(bag,0,0,side*.145,.228,.063,.006,pine);
      ball(bag,side*.041,.217,.041,.047,.085,.043,'#6a9c40',10,0,0,side*-.44);
    }
    box(bag,0,.187,0,.208,.006,.266,'#633b1e');
    ball(bag,.01,.19,-.073,.062,.067,.062,'#fa9235',12);
    bag.visible=packet.visible=false;
  }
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
function fill(g,x,y,z,w,what){
  const a=group(g,x,y,z);
  const colors=['#fbcb41','#e34429','#66a332'];
  if(['orange','avocado','guava','tomato','carrot'].includes(what))return harvest.crate(a,what,w);
  if(['cabbage','pepper','pumpkin','broccoli','egg'].includes(what)){
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const xx=w*(i-1.5)/4+wiggle(.028),zz=(j-.5)*.26+wiggle(.044),yy=.172+wiggle(.047);
      const f=group(a,xx,yy,zz,wiggle(1.3));
      if(what==='egg')ball(f,0,0,0,.106,.144,.108,i%2?'#f5dfb7':'#ecb77d',8);
      else if(what==='pepper'){
        for(const s of [-1,1])ball(f,.051*s,0,0,.098,.158,.116,colors[(i+j)%3],8);
        tube(f,0,.16,0,.018,.027,.086,'#447328',6);
      }else if(what==='broccoli'||what==='cabbage'){
        tube(f,0,-.035,0,.067,.052,.23,'#bad668',7);
        const broc=what==='broccoli';
        for(let t=0;t<5;t++){
          const k=t*1.25;
          ball(f,.092*Math.cos(k),.075+wiggle(.069),.091*Math.sin(k),.104,broc?.102:.147,.094,(broc?['#4b8f2f','#398036','#67a739']:['#79b444','#a8cf52','#c1d669'])[t%3],7,.39*Math.sin(k),0,-.39*Math.cos(k));
        }
        ball(f,0,.174,0,.118,.09,.119,broc?'#39863a':'#c5dd66',7);
      }else if(what==='pumpkin'){
        for(let t=0;t<5;t++)ball(f,.083*Math.cos(t*1.25),0,.083*Math.sin(t*1.25),.079,.14,.082,'#f88b1f',7);
        tube(f,0,.145,0,.026,.032,.082,'#836523',6);
      }
    }
  }else if(what==='greens'||what==='cuke'){
    for(let i=0;i<7;i++){
      const s=group(a,(i-3)*w/7,.141+wiggle(.048),0,wiggle(.23));
      if(what==='cuke')ball(s,0,.09,0,.111,.103,.312,'#458a35',8,.38).finish='produce';
      else {
        ball(s,0,.086,0,.072,.218,.081,'#e5eead',10,-1.03);
        for(let k=-2;k<=2;k++)harvest.leaf(s,k*.015,.176,-.05,.062,.156,pi+k*.47,-1.06+wiggle(.38),k%2?'#359039':'#79b332');
      }
    }
  }else if(what==='banana'){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const b=group(a,(i-1.5)*w/4+wiggle(.06),.285,(j-1.5)*.122,.24);
      hoop(b,0,0,0,.131,.055,'#ffcc2a',pi*.91,0,0,3.21+wiggle(.81));
      ball(b,.113,.013,0,.031,.04,.041,'#888326',6);
    }
  }else if(what==='prawn'||what==='squid'){
    for(let i=0;i<5;i++){
      const food=group(a,(i-2)*w*.19,.149+wiggle(.028),0,wiggle(.23));
      box(food,0,-.071,0,.252,.072,.499,'#e1ece8',.019);
      if(what==='squid'){
        ball(food,0,0,-.061,.084,.073,.183,'#e8d9c8',13);
        for(const s of [-1,1]){
          ball(food,.066*s,0,-.169,.045,.02,.089,'#c9907c',9,0,-s*.4);
          ball(food,.044*s,.045,.087,.014,.012,.016,'#392b29');
        }
        for(let k=-2;k<=2;k++)tube(food,k*.03,0,.152,.014,.006,.18,'#b97860',7,-half,k*.09);
      }else for(let j of [-1,1]){
        const shrimp=group(food,0,0,j*.113,j*1.34);
        for(let t=0;t<8;t++){
          const a=t*.34,r=.042-t*.0027;
          ball(shrimp,.069*Math.sin(a),0,.101*Math.cos(a),r,r,r*1.21,t%2?'#c57450':'#f0996f',7,0,half-a);
        }
        ball(shrimp,-.018,.024,.105,.011,.012,.011,'#261e22',6);
      }
    }
  }else if(what==='fish'){
    for(let i=-1;i<=1;i++){
      const x=i*w*.31;
      ball(a,x,.14,.015,.147,.124,.3,'#92bcc3',10,.16);
      tube(a,x,.2,-.285,.111,.02,.168,'#408496',7,-1.3);
      ball(a,x,.19,.255,.037,.034,.035,'#153d55',6);
    }
  }else if(what==='meat'||what==='salmon'||what==='tofu'||what==='chicken'){
    for(let k=0;k<3;k++){
      const x=(k-1)*w*.312;
      box(a,x,.089,0,w*.3,.082,.515,'#f8ede0',.025);
      const c={salmon:'#ff8c5d',meat:'#ba3740',tofu:'#fee8ac',chicken:'#fcbd86'}[what];
      box(a,x,.183,0,w*.274,.126,.47,c,.055,.08);
      if(what==='meat'||what==='salmon')for(let i=-1;i<=1;i++)box(a,x,.249-i*.01,i*.121,.287,.012,.029,'#ffdec9',0,.08,.25);
    }
  }else{
    for(let j=-1;j<=1;j++){
      const x=j*w*.313;
      if(what==='rice'){
        box(a,x,.293,0,.349,.55,.384,white,.067,-.125);
        box(a,x,.318,.209,.193,.226,.028,'#c34928',.01);
        box(a,x,.301,.231,.147,.04,.018,gold);
      }else if(what==='meal'){
        tube(a,x,.136,0,.186,.094,.111,white);
        ball(a,x,.244,0,.159,.166,.203,'#d88b30',9);
        for(let k=-1;k<=1;k+=2)ball(a,x+k*.117,.234,.123,.075,.089,.173,'#f3a534',8,.41);
      }else for(let i=0;i<2;i++){
        tube(a,x,.204+i*.252,0,.161,.161,.239,[pine,'#d44726','#498697'][j+1]);
        tube(a,x,.325+i*.252,0,.173,.173,.027,'#ffda89');
        tube(a,x,.177+i*.252,0,.164,.164,.055,white);
      }
    }
  }
}
const goods={
  veg:['tomato','carrot','greens','broccoli','pepper','pumpkin','cuke','cabbage','tomato'],
  fruit:['orange','avocado','banana','guava','banana','orange','avocado','orange','guava'],
  grain:['egg','rice','egg'],bean:['tofu'],tin:['tin'],meal:['meal'],fish:['prawn','salmon','squid','salmon','fish','salmon','squid','prawn','squid'],meat:['meat','chicken','meat']
};
const labels={
  veg:['CA-CHUA','CA-ROT','CAI-THIA'],fruit:['CAM-SANH','BO-SAP','CHUOI-TIEU'],
  meat:['BA-CHI-HEO','UC-GA','THAN-BO'],fish:['TOM-SU','CA-HOI','MUC-ONG'],
  grain:['TRUNG-GA','GAO-ST25','TRUNG-GA'],tin:['HEO-HOP','BO-HOP','PATE-HEO'],
  meal:['GA-LUOC-NGUYEN-CON'],bean:['DAU-HU']
};
const price=p=>!p?'Tạm ngưng':p.available?p.price.toLocaleString('vi-VN')+' đ':'Hết hàng';
function casework(g,b,products,tickets){
  const {w,id,color}=b;
  const plank=id==='pay'?trim:wood;
  const counter=id==='pay';
  box(g,0,.39,counter?.499:0,w-.18,.77,counter?.812:1.81,plank,.066);
  box(g,0,.098,counter?.5:0,w-.03,.138,counter?.88:1.858,trim,.025);
  for(let j=0,n=Math.floor(w/.19);j<n;j++){
    box(g,(j-(n-1)/2)*(w-.14)/n,.426,.91,(w-.14)/n-.012,.662,.058,shade(id==='pay'?'#814630':oak,Math.round(wiggle(18)))).pic=grain;
  }
  const table=box(g,0,counter?.874:.766,counter?.49:0,w+.045,.135,counter?1.01:1.99,counter?'#eee2c9':trim,.04);
  table.finish=counter?'stone':'wood';table.pic=counter?marble:slat;
  box(g,0,.133,.948,w-.09,.026,.027,gold);
  if(id==='pay'){
    sign(g,0,.449,.978,2.35,.401,'Thực phẩm sạch',pine);
    fitRegister(g,grain,slat,plant);
    return;
  }
  const cols=3,ww=(w-.3)/cols;
  g.bins=[];
  const assortment=[...products.values()].filter(p=>p.category===b.category);
  const display=[...new Set([...labels[id],...assortment.map(p=>p.sku)])];
  for(let j=0;j<3;j++)for(let i=0;i<cols;i++){
    const q=group(g,(i-1)*ww,.832+j*.235,.64-j*.63);
    q.rotation.x=.136;
    box(q,0,0,0,ww-.035,.072,.604,trim);
    for(const side of [-1,1]){
      box(q,side*(ww/2-.033),.107,0,.056,.222,.632,honey);
      box(q,0,.117,.286*side,ww-.038,.173,.043,oak).pic=slat;
      if(side===1)for(const end of [-1,1])ball(q,end*(ww/2-.074),.117,.311,.013,.013,.007,'#694225',6);
      box(q,0,.195,.286*side,ww-.028,.034,.047,honey);
    }
    const bin=group(q,0,0,0,0,true);
    const k=j*cols+i,sku=display[k%display.length];
    const min=1+Math.floor(k/display.length);
    bin.visible=(products.get(sku)?.available??0)>=min;
    g.bins.push({bin,sku,min});
    fill(bin,0,.071,0,ww-.08,goods[id][k%goods[id].length]);
  }
  const tags=labels[id];
  for(let i=-1;i<=1;i++){
    const item=products.get(tags.length===1?(i===0?tags[0]:null):tags[i+1]);
    if(item){
      const label=price(item),qty=item.available;
      const pic=sign(g,i*ww,.805,1.008,.896,.312,{price:label,name:item.name,qty},'#213831','price');
      tickets.push({sku:item.sku,name:item.name,label,qty,pic});
    }
  }
  box(g,0,.461,.96,w*.72,.367,.056,color,.026);
  for(const s of [-1,1])box(g,0,.455+s*.146,.995,w*.706,.012,.013,gold);
  for(let i=-2;i<=2;i++)if(i)box(g,i*.409,.454,.998,.063,.063,.019,gold,0,0,0,.785);
  for(const side of [-1,1]){
    ball(g,side*.063,.465,1.003,.053,.109,.017,'#ffe2a3',10,0,0,-side*.745);
    box(g,side*.052,.447,1.022,.007,.121,.009,color,0,0,0,-side*.749);
  }
  for(const side of [-1,1]){
    // A brass rim, fasteners and a narrow return panel on either end of the counter.
    box(g,side*(w/2-.058),.44,.951,.088,.631,.058,trim,.01);
    for(const y of [.184,.685])ball(g,side*(w/2-.058),y,.987,.024,.024,.011,gold,7);
    for(let j=-3;j<=3;j++)box(g,side*(w/2-.091),.429,j*.244,.027,.617,.237,j%2?oak:wood).pic=grain;
  }
}
function awning(g,b){
  const {w,color,id}=b;
  const y=id==='pay'?3.16:2.96;
  for(const s of [-1,1]){
    box(g,s*(w/2-.106),y/2,id==='pay'?-1.37:-.785,.122,y,.142,trim);
    box(g,s*(w/2-.106),y/2+.25,.799,.091,y-.94,.107,wood).pic=grain;
    tube(g,s*(w/2-.106),1.045,.799,.072,.072,.417,gold,8);
    box(g,s*(w/2-.106),y-.177,.04,.13,.147,2.218,trim,0,.21);
  }
  // Timber soffit, recessed lighting and a raised fascia above the display.
  box(g,0,y-.155,-.077,w+.18,.068,2.24,trim,0,.155).pic=slat;
  for(let j=-3;j<=3;j++){
    const x=j*w/7.6;
    tube(g,x,y-.253,.251,.098,.083,.077,gold,12);
    const led=tube(g,x,y-.3,.251,.071,.071,.03,'#fff4cf',12);
    led.unlit=true;led.tone=lamp;
  }
  const stripe=(w+.37)/13;
  for(let i=-6;i<=6;i++){
    const c=i%2?shade(white,-4):color;
    box(g,stripe*i,y+.018,-.036,stripe+.007,.094,2.474,c,0,.213).pic=clothMap;
    box(g,stripe*(i+.5),y+.068,-.032,.009,.008,2.45,shade(c,-37),0,.213);

    box(g,stripe*i,y-.325,1.165,stripe-.001,.193,.07,c).pic=clothMap;
    ball(g,stripe*i,y-.413,1.166,stripe*.495,.091,.032,c,16);
    box(g,stripe*i,y-.405,1.202,stripe*.986,.009,.009,shade(c,-31));
    box(g,stripe*i,y+.281,-1.231,stripe+.006,.11,.13,c);
  }
  box(g,0,y+.346,-1.22,w+.47,.077,.149,trim);
  box(g,0,y-.268,.957,w-.14,.05,.068,trim).pic=slat;
  box(g,0,y-.301,.954,w-.26,.017,.045,'#ffe4ab').unlit=true;
  for(const side of [-1,1]){
    box(g,side*(w/2-.106),y-.608,.532,.079,.075,.901,trim,0,.73);
    tube(g,side*(w/2-.106),y-.889,.799,.066,.069,.059,gold,12);
  }
  for(let s of [-1,1]){
    tube(g,s*.736,y-.517,1.195,.019,.019,.44,gold,8);
    ball(g,s*.736,y-.293,1.206,.043,.043,.043,gold,7);
  }
  if(['fruit','veg','meal','grain'].includes(id)){
    // Bay-leaf garlands stay clear of the central lettering.
    for(const s of [-1,1]){
      for(let j=0;j<13;j++){
        const x=s*(1.165+j*.095),y=yGarland(j);
        box(g,x,y,1.237,.104,.013,.017,trim,0,0,0,s*(j-6)*.061);
        harvest.leaf(g,x,y,1.253,.049,.097,s*(j%2?1:-1),.835+wiggle(.44),['#4f8544','#80a948','#3a7341'][j%3]);
        if(j%4===2)ball(g,x+.029,y-.118,1.275,.043,.05,.042,'#ffc863',8);
      }
      function yGarland(j){return y-.582+.0034*(j-6)**2}
    }
  }
  const ww=id==='pay'?2.71:id==='grain'?2.387:1.925;
  sign(g,0,y-.75,1.204,ww,.48,b.name,id==='pay'?'#15473a':shade(color,-18));
}
export function buildMarket(products=[]){
  const items=new Map(products.map(p=>[p.sku,p])),tickets=[];
  rand=seeded();materials();harvest=orchard();
  const world=group(null,0,0,0,0,true);
  const roomParts=room(world);
  const scanner=group(world,0,1.047,booths.find(b=>b.id==='pay').z+.362,0,true);
  scanner.visible=false;
  box(scanner,0,0,0,.148,.173,.119,'#eb9c48',.012);
  box(scanner,0,.009,0,.15,.084,.128,pine);
  box(scanner,0,-.03,.067,.151,.005,.003,'#ff6358').unlit=true;
  const stands=booths.map(b=>{
    const node=group(world,b.x,0,b.z,b.angle,true);node.gate=true;
    casework(node,b,items,tickets);awning(node,b);
    return {...b,node};
  });
  const visitorsStyle=[
    {style:'long',shirt:'#bd7481',pants:'#f3d8b5',size:1,basket:true},
    {style:'short',shirt:'#8eb7d1',pants:'#394358',woman:false,locks:'#261d19',size:1.068},
    {style:'bun',shirt:'#f2b454',pants:'#91604b',size:.967,locks:'#51301d'},
    {style:'short',shirt:'#b45f40',pants:'#3c514c',woman:false,size:1.04}
  ];
  const people=visitors.map(([x,z,yaw],i)=>person(world,x,z,yaw,{...visitorsStyle[i],basket:true,walking:true}));
  for(const shopper of people)shopper.carrying=hold(shopper);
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
  for(const a of [...people,player,seller])for(const leg of a.legs){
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
    for(const {node} of stands)for(const {bin,sku,min} of node.bins||[])
      bin.visible=(catalog.get(sku)?.available??0)>=min;
    for(const label of tickets){
      const value=price(catalog.get(label.sku)),qty=catalog.get(label.sku)?.available||0;
      if(value===label.label&&qty===label.qty)continue;
      const art=lettering({price:value,name:label.name,qty},'#213831',.896,.312,'price');
      const c=label.pic.getContext('2d');
      c.drawImage(art,0,0);label.label=value;label.qty=qty;invalidate(label.pic);
    }
  }
  return {world,stands,people,cashier,player,seller,shadow,trail,target,scanner,...roomParts,draws:bake(world),updatePrices};
}
