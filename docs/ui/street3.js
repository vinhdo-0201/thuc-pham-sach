// Shopfront at +Z. All street props stand outside the customer corridor.
import {group,box,ball,tube,hoop,plane,image,seeded,shade,half,tau} from './mesh3.js?v=20261226-aisle12';
import {bounds,frontZ} from './plan3.js?v=20261226-aisle12';

const dark='#203639',cream='#fff3d8',brass='#cfa164',metal='#899fa2',green='#17614e';
const lit=o=>{o.unlit=true;o.tone=[1,.93,.77];return o};
const chrome=o=>{o.finish='metal';return o};
function sign(title,tint,light=cream){
  return image(512,104,c=>{
    c.fillStyle=tint;c.fillRect(0,0,512,104);c.fillStyle=light;
    c.fillRect(0,0,512,4);c.fillRect(0,100,512,4);
    c.textAlign='center';c.font='bold 57px Inter,"DejaVu Sans",sans-serif';c.fillText(title,256,72,468);
  });
}
export function awning(node){
  // Each slat has its own curved valance, with one shared cloth draw.
  const cloth=group(node,0,3.988,1.434);
  // Preserve the sharp seam between two colours when distance LOD is on.
  const weave=image(64,64,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,64,64);
    c.fillStyle='#f0ede8';
    for(let i=0;i<64;i+=4)c.fillRect(i,0,1,64);
  });
  function panel(o){o.pic=weave;o.finish='linen'}
  for(let i=-15;i<=15;i++){
    const color=i%2?'#165647':'#f7e7bf',x=i*.452;
    panel(box(cloth,x,0,0,.452,.047,1.964,color,0,.135));
    panel(box(cloth,x,-.259,.967,.452,.273,.041,color));
    panel(ball(cloth,x,-.384,.966,.226,.098,.021,color,10));
    box(cloth,x,-.36,.99,.45,.014,.01,brass);
  }
  for(const s of [-1,1]){
    const a=group(node,s*8.37,3.2,.9,half*s);
    chrome(box(a,0,.64,0,1.9,.074,.081,dark));
    for(const x of [-.49,.49])tube(a,x,.45,0,.019,.019,.36,metal,8);
    box(a,0,0,0,1.4,.688,.14,green,.04);
    const pic=sign('RAU TƯƠI',green);
    for(const d of [-1,1])lit(plane(a,0,0,d*.073,1.35,.34,pic,0,d===1?0:Math.PI));
  }
}
function house(parent,x,yaw,z,n,random){
  const g=group(parent,x,0,z,yaw);
  const floors=2+n%3,w=5.72,h=3.35+floors*2.84;
  const tint=['#eee0c5','#bcd0c8','#ecc5a9','#d5d7cf','#cad6de'][n%5];
  const trim=['#477573','#8e5742','#4d6873','#756041'][n%4];
  box(g,0,h/2,-3.26,w,h,6.52,tint);
  box(g,0,1.51,.024,4.89,3.02,.08,dark);
  for(let i=-2;i<=2;i++){
    box(g,i*.94,1.35,.088,.899,2.59,.056,'#557881');
    box(g,i*.94,1.35,.122,.899,.05,.031,metal);
    for(const y of [.71,1.86])box(g,i*.94,y,.123,.52,.23,.008,'#688991');
  }
  const names=['CÀ PHÊ MỘC','BÁNH MÌ 24','NHÀ SÁCH','TIỆM HOA','BÚN CHẢ','TRÀ SEN'];
  box(g,0,2.99,.225,w-.27,.976,.43,trim);
  const board=sign(names[n%names.length],trim);
  const name=plane(g,0,2.99,.45,w-.36,.89,board);name.tone=[.9,.77,.59];
  for(let f=0;f<floors;f++){
    const y=3.51+f*2.84;
    box(g,0,y,.425,w,.176,1.16,shade(tint,-18));
    for(let i=-1;i<=1;i++){
      const u=i*1.44;
      box(g,u,y+1.201,.049,1.264,2.241,.109,trim);
      const window=box(g,u,y+1.201,.11,1.115,2.06,.035,random()>.43?'#7297a4':'#547382');
      if((i+n+f)%3===0)window.finish='window';
      box(g,u,y+1.21,.15,.054,2.102,.073,trim);
      box(g,u,y+1.88,.15,1.152,.049,.073,trim);
    }
    for(const side of [-1,1]){
      box(g,side*2.53,y+1.414,.08,.262,2.83,.22,shade(tint,-16));
      box(g,side*2.58,y+.62,.48,.044,1.127,.95,dark);
    }
    for(const k of [0,1,2])box(g,0,y+.208+k*.44,.96,5.207,.04,.046,dark);
    for(let k=-8;k<=8;k++)box(g,k*.31,y+.59,.96,.028,.986,.027,dark);
    const plant=group(g,(f%2?1:-1)*1.69,y+.09,.63);
    box(plant,0,.145,0,1.356,.29,.38,'#af6d4c');
    for(let i=0;i<5;i++)ball(plant,i*.253-.506,.42,.02,.2,.196+random()*.25,.195,i%2?'#6c934d':'#49704e',6);
  }
  box(g,0,h+.12,.18,w+.08,.28,.943,cream);
  if(n%2){
    tube(g,-1.31,h+.683,-1.56,.55,.55,1.366,metal,12);
    for(const j of [.156,.951,1.254])tube(g,-1.31,h+j,-1.56,.57,.57,.048,cream,14);
  }
}
function tree(g,x,z,random){
  const p=group(g,x,0,z);
  box(p,0,.064,0,1.14,.128,1.14,'#968674',.048);
  box(p,0,.133,0,.94,.034,.94,'#463827');
  tube(p,0,1.48,0,.105,.179,2.83,'#73513b',10);
  tube(p,0,.534,0,.168,.195,.822,'#e4ddd0',12);
  for(let i=0;i<9;i++){
    const a=i*2.4,h=2.16+.183*i;
    const b=group(p,0,h,0,a);
    tube(b,0,.478,.49,.044,.086,1.42,'#594432',8,.798);
    const leaves=group(b,0,1.03,.981);
    const color=['#517740','#70944b','#819d47','#537a47','#638945'][i%5];
    ball(leaves,0,0,0,.99,.716,.916,color,9);
    for(let j=0;j<9;j++){
      const t=j*tau/9;
      ball(leaves,.778*Math.sin(t),.44*(random()-.3),.77*Math.cos(t),.444,.35,.49,shade(color,Math.round(random()*43-14)),6);
    }
  }
}
function lamp(g,x,z){
  const p=group(g,x,0,z);
  for(const [r,h,y] of [[.184,.19,.095],[.117,.96,.59],[.063,4.79,2.395]])
    chrome(tube(p,0,y,0,r*.82,r,h,dark,12));
  tube(p,0,4.878,.566,.046,.052,1.255,dark,10,1.19);
  chrome(box(p,0,5.091,1.371,.416,.111,.93,dark,.049));
  lit(box(p,0,5.025,1.39,.328,.027,.73,'#fff4cf'));
  (g.bulbs??=[]).push([x,5.008,z+1.39,.99]);
}
function scooter(g,x,z,angle,color){
  const p=group(g,x,0,z,angle),tyre='#1c242a',rim='#bec7c4';
  for(const u of [-.585,.585]){
    hoop(p,u,.255,0,.207,.048,tyre);
    chrome(hoop(p,u,.255,0,.169,.014,rim));
    chrome(tube(p,u,.255,0,.071,.071,.114,metal,16,half));
    for(let j=0;j<5;j++)chrome(box(p,u,.255,0,.013,.327,.014,metal,0,0,0,j*Math.PI/5));
    hoop(p,u,.255,0,.286,.024,color,Math.PI*.8,0,0,.32);
  }
  chrome(box(p,-.39,.293,.108,.608,.145,.112,'#717d80',.047,0,0,.145));
  box(p,-.372,.563,0,.843,.268,.402,color,.122,0,0,-.143);
  box(p,-.352,.749,0,.825,.145,.392,tyre,.069,0,0,-.067);
  box(p,.125,.322,0,.79,.093,.343,tyre,.034);
  box(p,.435,.569,0,.19,.552,.416,color,.081,0,0,-.394);
  for(const d of [-1,1]){
    chrome(box(p,.557,.546,d*.067,.048,.61,.041,rim,0,0,0,.116));
    chrome(box(p,.488,1.11,.281*d,.018,.244,.018,dark,0,d*.48));
    ball(p,.49,1.236,.338*d,.044,.056,.105,dark,10);
    ball(p,.46,1.242,.338*d,.024,.045,.084,metal,10);
    box(p,.52,.691,d*.184,.045,.145,.048,'#f39432',.014);
    box(p,-.224,.168,d*.094,.035,.36,.034,tyre,0,0,0,-.34);
  }
  tube(p,.485,.967,0,.035,.035,.79,tyre,10,half);
  box(p,.524,.957,0,.231,.177,.362,color,.071);
  ball(p,.633,.96,0,.046,.07,.125,cream);
  box(p,-.777,.659,0,.081,.091,.269,'#bd3830',.023);
  box(p,-.867,.483,0,.029,.158,.218,cream,.007,0,0,-.26);
}
export function buildStreet(root){
  const random=seeded();
  const dome=group(root,0,0,0,0,true);
  dome.sky=true;dome.noShadow=true;
  // Negative X reverses the winding so only the interior is drawn.
  ball(dome,0,0,0,-68,68,68,'#ffffff',28).finish='sky';
  for(const s of [-1,1]){
    const row=group(root,0,0,0,0,true);
    row.tone=[.48,.529,.692];
    for(let j=0;j<4;j++)house(row,s*(18.09+j*5.76),0,14.42,(s+1)*2+j,random);
  }
  const facing=group(root,0,0,0,0,true);
  facing.tone=[.49,.534,.697];
  for(let i=-5;i<=5;i++)house(facing,i*5.76,Math.PI,32.31,i+5,random);
  const verge=group(root,0,0,0,0,true);
  verge.gate=true;
  for(const s of [-1,1]){
    tree(verge,s*9.92,18.2,random);lamp(verge,s<0?-6.973:9.54,19.943);
    tree(verge,s*10.8,30.02,random);lamp(verge,s*4.4,30.04);
    scooter(verge,s*11.9,17.79,.77*s,s>0?'#a93132':'#f9d7af');
    scooter(verge,s*13.04,17.92,.77*s,s>0?'#225c5a':'#33466a');
  }
  const paving=group(root,0,0,0,0,true);paving.floor=true;
  const road=image(2048,256,(c,w,h)=>{
    c.fillStyle='#404a53';c.fillRect(0,0,w,h);
    for(let i=0;i<60000;i++){
      c.fillStyle=i%2?'#eff7ff24':'#1b283b25';c.fillRect(w*random(),h*random(),random()*2,1.1);
    }
    for(let i=0;i<7;i++){
      c.fillStyle='#19263322';c.fillRect(0,28+random()*185,w,1+random()*3);
    }
  });
  const edge=bounds.bottom+.42;
  plane(paving,0,-.119,edge+4.1,80,8.2,road,-half).finish='asphalt';
  box(paving,0,-.078,30.94,80,.156,3.8,'#cfc0a9');
  for(const s of [-1,1]){
    box(paving,s*27.99,-.078,17.62,24,.156,6.44,'#ccc3b5');
    for(let j=0;j<30;j++)for(const z of [edge,edge+8.2]){
      box(paving,s*(2.61+j*1.25),-.058,z,1.242,.143,.215,j%2?'#bcb7a7':'#e2decd');
    }
    for(let j=0;j<9;j++){
      box(paving,s*(2.7+j*4.22),-.113,edge+4.1,2.29,.007,.11,'#e6bd61');
      box(paving,s*(3.51+j*4.21),-.112,edge+1.21,3.48,.007,.085,cream);
    }
    const x=s*5.28;
    box(paving,x,-.112,edge+.366,.89,.013,.42,'#25363f');
    for(let k=-6;k<=6;k++)box(paving,x+k*.064,-.102,edge+.366,.026,.009,.418,metal);
  }
  for(let j=0;j<12;j++)box(paving,0,-.11,edge+.51+j*.654,3.2,.01,.318,'#f2eee2');
  for(const s of [-1,1]){
    const slope=box(paving,0,-.068,edge+4.1-4.01*s,3.982,.055,.561,'#c8bca5',0,s*.283);
    slope.finish='stone';
  }
}
