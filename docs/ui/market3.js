import {person} from './people3.js?v=20261217-play';
import {box,ball,tube,plane,group,half,tau,capsule,hoop,image,shade,seeded,bake} from './mesh3.js?v=20261217-play';
import {booths,plants,visitors} from './plan3.js?v=20261217-play';
const pi=Math.PI,white='#fff5d9',wood='#ad6639',oak='#ca884d',honey='#e8ad68',trim='#75422b',pine='#175641',gold='#eabb6e';
const lamp=[1,.96,.76],skyline=[.28,.385,.58],signLight=[.86,.86,.95];
let rand=seeded();
const wiggle=n=>(rand()-.5)*n;
function lettering(title,tone,w,h,kind='sign'){
  const resolution=kind==='price'?480:1024;
  return image(resolution,Math.round(resolution*h/w),(c,W,H)=>{
    c.fillStyle=tone;c.fillRect(0,0,W,H);
    for(let j=0;j<18;j++){c.fillStyle='rgba(255,248,218,'+(.012*j/18)+')';c.fillRect(0,0,W,H*(1-j/18))}

    c.strokeStyle=kind==='price'?'#cb9c65':'#e6bf7e';
    c.lineWidth=kind==='price'?8:3;
    c.beginPath();c.roundRect(9,9,W-18,H-18,14);c.stroke();
    c.fillStyle='#fff8df';c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+Math.round(H*(kind==='price'?.52:.58))+(kind==='price'?'px Inter,Arial,sans-serif':'px Georgia, "Times New Roman",serif');
    c.fillText(title,W/2,H*.535,W*.81);
    if(kind!=='price')for(const x of [W*.054,W*.946]){
      c.save();c.translate(x,H*.5);c.rotate(.75);c.fillStyle='#efcb87';c.fillRect(-6,-6,12,12);c.restore();
    }
  });
}
function sign(g,x,y,z,w,h,title,color,kind='sign'){
  box(g,x,y,z,w+.068,h+.068,.118,kind==='price'?oak:trim,.035);
  const face=plane(g,x,y,z+.061,w,h,lettering(title,color,w,h,kind));
  face.tone=signLight;return face.pic;
}
let grain,slat,clothMap;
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
  clothMap=image(128,512,c=>{
    c.fillStyle='#fffcfa';c.fillRect(0,0,128,512);
    for(let i=0;i<128;i++){
      c.fillStyle='rgba(60,30,10,'+(.051+.032*Math.cos(i*.124)+.017*rng())+')';
      c.fillRect(i,0,1,512);
    }
    for(let i=0;i<512;i+=3){c.fillStyle='#51271409';c.fillRect(0,i,128,1)}
  });
}
function floorMap(){
  return image(2048,2048,(ctx,W,H)=>{
    const unit=W/24;
    ctx.translate(W/2,H/2);ctx.scale(unit,unit);ctx.translate(0,-3.5);
    ctx.fillStyle='#bfae97';ctx.fillRect(-12,-8.5,24,24);
    for(let i=-10;i<=10;i++)for(let j=-7;j<=12;j++){
      const x=(i-.5)*1.2,z=j*1.2;
      ctx.fillStyle=shade('#ebdfc9',Math.round(wiggle(8)));ctx.fillRect(x+.009,z+.009,1.19,1.19);
      ctx.fillStyle='#ffffff49';ctx.fillRect(x+.014,z+.018,1.179,.014);
      ctx.fillStyle='#75533d0b';ctx.fillRect(x+.012,z+.014,.014,1.172);
    }
    // Warm shafts of light and the mullions of the greenhouse windows.
    ctx.save();ctx.transform(1,-.32,.19,1,0,0);
    for(let i=-6;i<6;i++)for(let j=-5;j<9;j++){
      ctx.fillStyle='#fffae658';ctx.fillRect(i*2.3,j*2.8,2.16,2.69);
    }
    ctx.restore();
    for(let j=0;j<3800;j++){
      ctx.fillStyle='#8b65320c';ctx.fillRect(wiggle(24),wiggle(24)+4,.03,.018);
    }
    function rug(x,z,w,h){
      const round=(d,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x-w/2+d,z-h/2+d,w-2*d,h-2*d,.24);ctx.fill()};
      round(0,'#9c8462');round(.018,'#789080');round(.068,'#d6c594');round(.093,'#799787');round(.14,'#8fa695');
      for(let j=0;j<1200;j++){ctx.fillStyle=j%2?'#f5f1c01e':'#16322610';ctx.fillRect(x+wiggle(w-.32),z+wiggle(h-.4),.065,.012)}
    }
    rug(0,-2.97,4.45,1.62);rug(0,8.09,3.17,3.85);
    function shadow(x,z,w,h,alpha){
      ctx.save();ctx.translate(x,z);ctx.scale(w,h);
      let g=ctx.createRadialGradient(0,0,.05,0,0,1);
      g.addColorStop(0,'rgba(58,30,14,'+alpha+')');g.addColorStop(.65,'rgba(68,41,26,'+(alpha*.45)+')');g.addColorStop(1,'rgba(68,41,26,0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    for(const b of booths){
      ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-b.angle);
      ctx.fillStyle='#5a463334';ctx.beginPath();ctx.roundRect(-b.w/2+.8,-1.87,b.w+.58,2.62,.14);ctx.fill();
      for(let i=-b.w/2+.23;i<b.w/2;i+=.62)shadow(i,.08,1.03,1.42,.32);
      ctx.restore();
    }
    for(const [x,z] of plants)shadow(x+.15,z-.11,.95,.68,.51);
    for(const [x,z] of visitors){
      shadow(x,z,.438,.261,.43);
      for(const d of [-1,1])shadow(x+d*.117,z,.135,.177,.56);
      shadow(x+.209,z-.2,.314,.248,.14);
    }
  });
}
function plant(g,x,y,z,h=1.8){
  const t=group(g,x,y,z);t.scale.setScalar(h/1.8);
  tube(t,0,.255,0,.36,.25,.51,'#c77349',12);
  tube(t,0,.493,0,.389,.386,.115,'#e59667',12);
  tube(t,0,.553,0,.347,.347,.014,'#593e30');
  for(let j=0;j<12;j++){
    const a=j*2.4,f=j/12;
    const leaf=group(t,0,.55,0,a);
    const len=.55+rand()*.25+f*.65;
    const tilt=1.27-f+rand()*.16;
    ball(leaf,0,len*.48*Math.cos(tilt),len*.48*Math.sin(tilt),.146,len*.56,.068,['#327452','#709c40','#467c3b','#97b743'][j%4],7,tilt);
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
  for(let side=0;side<4;side++){
    const g=group(root,0,0,3.5,side*half,true);g.tone=skyline;
    for(let i=0;i<22;i++){
      const x=(i-10.5)*3.15+wiggle(.6),h=rand()*5+3,d=-22-rand()*9;
      let tone=['#95bacc','#8bacc1','#a6c6d5','#9bb4bf','#c2d5d9'][i%5];
      box(g,x,h-4.5,d,2.85,9,2.68,tone);
      if(i%3!==0)box(g,x,h+.37,d,1.72,.75,1.88,tone);
      for(let k=0;k<10;k++){
        const l=box(g,x,h-.32-k*.72,d+1.365,2.23,.21,.059,k%3===0?'#fff3c4':'#bed7d9');
        if(k%3===0){l.tone=lamp;l.unlit=true}
      }
    }
    for(let i=-17;i<18;i++){
      const h=.7+rand()*2.05;
      ball(g,i*1.23,h*.31,-14.1-rand(),1.85,h*.78,1.23,['#78a676','#87b57d','#73a596','#699a83'][i%4+3>3?0:Math.abs(i)%4],7);
    }
    for(let i=0;i<6;i++){
      const stack=group(g,wiggle(65),8+rand()*5,-35);
      for(let j=0;j<4;j++)ball(stack,j*2,rand()*.83,0,2.8,rand()+.58,2,'#fffdf4',8).unlit=true;
    }
  }
}
function room(root){
  const floor=group(root,0,0,0,0,true);floor.floor=true;
  plane(floor,0,0,3.5,24,24,floorMap(),-half);
  city(root);
  const panes=[],strings=[],pendants=[],pots=[];
  for(let k=0;k<4;k++){
    const w=k%2?22.7:20.24;
    const z=k===2?-14.91:k===0?-7.91:-10.12;
    const frame=group(root,0,0,k%2?3.5:0,k*half,true);
    frame.gate=true;frame.noShadow=true;panes.push(frame);
    box(frame,0,.35,z,w,.7,.26,'#608377');
    box(frame,0,.71,z,w,.1,.45,honey);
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
  const roof=group(root,0,0,0,0,true);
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
      const bulb=ball(pendant,0,height-.31,0,.18,.14,.18,'#fff1b5');bulb.unlit=true;bulb.tone=lamp;
    }
  }
  for(const z of [-3.4,4.9,10.2]){
    const row=group(root,0,0,z,0,true);strings.push(row);
    for(let i=-14;i<14;i++){
      const start=4.25+.0063*i*i,end=4.25+.0063*(i+1)**2;
      box(row,(i+.5)*.72,(start+end)/2,0,.75,.026,.021,'#524732',0,0,0,Math.atan((end-start)/.72));
      tube(row,i*.72,start-.075,0,.042,.04,.155,trim,6);
      const bulb=ball(row,i*.72,start-.2,0,.084,.109,.084,'#fff1ad',7);bulb.unlit=true;bulb.tone=lamp;
    }
  }
  return {panes,strings,pendants,pots,roof};
}
function basket(g,x,y,z){
  const b=group(g,x,y,z);
  tube(b,0,0,0,.29,.212,.34,'#c0833c',14);
  for(let j=0;j<7;j++){
    const r=.219+j*.013;
    tube(b,0,-.145+.05*j,0,r+.009,r,.026,j%2?'#f6c575':'#e5a54f',14);
  }
  for(let j=0;j<10;j++){
    const v=group(b,0,0,0,j*tau/10);
    box(v,0,0,.25,.021,.33,.017,'#a86d36',0,.232);
  }
  tube(b,0,.171,0,.311,.308,.053,'#efba6e',16);
  tube(b,0,.201,0,.278,.27,.01,'#8c572e',16);
  hoop(b,0,.16,0,.282,.026,trim,pi,0,half);
  return b;
}
function hold(a){
  const hand=a.arms[0].wrist;
  const carrying=basket(hand,.032,-.355,.004);
  carrying.scale.set(.515,.615,.71);
  return carrying;
}
function tomato(g,x,y,z,c){
  ball(g,x,y,z,.152,.133,.15,c,13);
  ball(g,x-.049,y+.085,z+.092,.016,.01,.015,shade(c,50),7,.5);
  for(let i=0;i<3;i++)box(g,x,y+.131,z,.041,.023,.149,'#50803e',0,.07,i*1.1);
}
function fill(g,x,y,z,w,what){
  const a=group(g,x,y,z);
  const colors=['#fbcb41','#e34429','#66a332'];
  if(['cabbage','orange','tomato','apple','avocado','guava','pepper','pumpkin','broccoli','egg'].includes(what)){
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const xx=w*(i-1.5)/4+wiggle(.028),zz=(j-.5)*.26+wiggle(.044),yy=.172+wiggle(.047);
      const f=group(a,xx,yy,zz,wiggle(1.3));
      if(what==='tomato')tomato(f,0,0,0,shade('#ed3d1e',Math.round(wiggle(23))));
      else if(what==='egg')ball(f,0,0,0,.106,.144,.108,i%2?'#f5dfb7':'#ecb77d',8);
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
      }else{
        const c=({orange:'#ff9221',avocado:'#42642e',apple:'#e1482d',guava:'#aec838'})[what];
        ball(f,0,0,0,.146,what==='avocado'?.19:.146,.144,shade(c,Math.round(wiggle(22))),13);
        ball(f,.046,.148,0,.084,.021,.041,'#3b843a',8,0,0,.37);
        tube(f,0,.154,0,.009,.014,.044,'#644320',6);
      }
    }
    if(what==='orange'||what==='tomato'||what==='guava'){
      for(let i=-1;i<=1;i++){
        const x=i*.312;
        if(what==='tomato')tomato(a,x,.389,0,'#ec451f');
        else {
          ball(a,x,.387,0,.148,.148,.148,what==='orange'?'#ff9518':'#b9d643',10);
          ball(a,x+.04,.532,0,.098,.023,.047,'#447127',6,0,0,.33);
        }
      }
    }
  }else if(what==='carrot'||what==='greens'||what==='cuke'){
    for(let i=0;i<7;i++){
      const s=group(a,(i-3)*w/7,.141+wiggle(.048),0,wiggle(.23));
      if(what==='carrot'){
        tube(s,0,.085,0,.107,.024,.61,'#f97714',9,-1.05);
        for(let k=-1;k<2;k++)ball(s,k*.035,.304,-.287,.038,.181,.049,'#5b9927',6,-.61,0,k*.19);
      }else if(what==='cuke')ball(s,0,.09,0,.111,.103,.312,'#458a35',8,.38);
      else {
        ball(s,0,.106,0,.083,.28,.091,'#d1ec8f',7,-1);
        for(let k=-1;k<2;k++)ball(s,k*.052,.287,-.16,.077,.224,.096,k?'#388d36':'#65b935',7,-.89,0,k*.35);
      }
    }
  }else if(what==='banana'){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const b=group(a,(i-1.5)*w/4+wiggle(.06),.285,(j-1.5)*.122,.24);
      hoop(b,0,0,0,.131,.055,'#ffcc2a',pi*.91,0,0,3.21+wiggle(.81));
      ball(b,.113,.013,0,.031,.04,.041,'#888326',6);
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
  grain:['egg','rice','egg'],bean:['tofu'],tin:['tin'],meal:['meal'],fish:['fish','salmon','fish'],meat:['meat','chicken','meat']
};
const labels={
  veg:['CA-CHUA','CA-ROT','CAI-THIA'],fruit:['CAM-SANH','BO-SAP','CHUOI-TIEU'],
  meat:['BA-CHI-HEO','UC-GA','THAN-BO'],fish:['TOM-SU','CA-HOI','MUC-ONG'],
  grain:['TRUNG-GA','GAO-ST25','TRUNG-GA'],tin:['HEO-HOP','BO-HOP','PATE-HEO'],
  meal:['GA-LUOC-NGUYEN-CON'],bean:['DAU-HU']
};
const price=p=>!p?'Tạm ngưng':p.available?p.price.toLocaleString('vi-VN')+' đ':p.sku==='GA-LUOC-NGUYEN-CON'?'Liên hệ':'Hết hàng';
function casework(g,b,products,tickets){
  const {w,id,color}=b;
  const plank=id==='pay'?trim:wood;
  const counter=id==='pay';
  box(g,0,.39,counter?.499:0,w-.18,.77,counter?.812:1.81,plank,.066);
  box(g,0,.098,0,w-.03,.138,1.858,trim,.025);
  for(let j=0,n=Math.floor(w/.19);j<n;j++){
    box(g,(j-(n-1)/2)*(w-.14)/n,.426,.91,(w-.14)/n-.012,.662,.058,shade(id==='pay'?'#814630':oak,Math.round(wiggle(18)))).pic=grain;
  }
  box(g,0,counter?.874:.766,counter?.49:0,w+.045,.135,counter?1.01:1.99,counter?white:trim,.04);
  box(g,0,.133,.948,w-.09,.026,.027,gold);
  if(id==='pay'){
    sign(g,0,.449,.978,2.35,.401,'Thực phẩm sạch',pine);
    const base=group(g,0,.106,0);g=base;
    box(g,-.715,.876,.36,.74,.097,.48,'#293f3c',.041);
    box(g,-.715,1.045,.33,.135,.34,.118,trim);
    box(g,-.715,1.19,.347,.76,.452,.093,'#293d40',.048,-.32);
    box(g,-.715,1.19,.403,.66,.364,.014,'#8bc1ae',0,-.32);
    for(let k=0;k<3;k++)box(g,-.823,1.29-k*.081,.378+k*.027,.345,.024,.029,white,0,-.318);
    for(let i=0;i<2;i++){
      const x=1+i*.495;
      box(g,x,1.133,.31,.444,.634,.369,'#d89b52',.022);
      box(g,x,1.44,.31,.394,.04,.315,'#80502f');
      hoop(g,x,1.437,.31,.134,.019,wood,pi);
      for(let k=0;k<3;k++)ball(g,x+wiggle(.24),1.5,wiggle(.22)+.31,.086,.166,.066,['#72ad44','#f48830','#488748'][k],7,.51,0,wiggle(.55));
    }
    plant(g,-1.704,.844,.25,.861);
    return;
  }
  const cols=3,ww=(w-.3)/cols;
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
    fill(q,0,.071,0,ww-.08,goods[id][(j*cols+i)%goods[id].length]);
  }
  const tags=labels[id];
  for(let i=-1;i<=1;i++){
    const item=products.get(tags.length===1?(i===0?tags[0]:null):tags[i+1]);
    if(item){
      const label=price(item);
      const pic=sign(g,i*ww,.819,1.008,.74,.222,label,'#213831','price');
      tickets.push({sku:item.sku,label,pic});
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
    box(g,s*(w/2-.106),y/2,-.785,.122,y,.142,trim);
    box(g,s*(w/2-.106),1.86,.799,.091,2.229,.107,wood).pic=grain;
    tube(g,s*(w/2-.106),1.045,.799,.072,.072,.417,gold,8);
    box(g,s*(w/2-.106),y-.177,.04,.13,.147,2.218,trim,0,.21);
  }
  const stripe=(w+.37)/13;
  for(let i=-6;i<=6;i++){
    const c=i%2?white:color;
    box(g,stripe*i,y+.018,-.036,stripe+.007,.094,2.474,c,0,.213).pic=clothMap;
    box(g,stripe*(i+.5),y+.068,-.032,.009,.008,2.45,shade(c,-37),0,.213);
    box(g,stripe*i,y-.394,1.203,stripe,.011,.008,shade(c,-27));
    box(g,stripe*i,y-.325,1.165,stripe+.006,.193,.07,c);
    ball(g,stripe*i,y-.405,1.165,stripe*.51,.107,.044,c,12);
    box(g,stripe*i,y+.281,-1.231,stripe+.006,.11,.13,c);
  }
  box(g,0,y+.346,-1.22,w+.47,.077,.149,trim);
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
        ball(g,x,y-.032,1.26,.048,.109,.023,['#4f8544','#80a948','#3a7341'][j%3],7,-.21,0,s*(j%2?.8:-.7));
        if(j%4===2)ball(g,x+.029,y-.118,1.275,.043,.05,.042,'#ffc863',8);
      }
      function yGarland(j){return y-.582+.0034*(j-6)**2}
    }
  }
  const ww=id==='pay'?2.71:id==='grain'?2.387:1.925;
  sign(g,0,y-.75,1.204,ww,.48,b.name,id==='pay'?'#15473a':shade(color,-18));
  if(id==='pay'){
    for(let i=-2;i<=2;i++){
      box(g,i*.75,1.618,-1.068,.084,1.76,.14,wood);
      for(const j of [0,1]){
        box(g,i*.754,1.204+j*.537,-1.055,.751,.069,.278,honey);
        for(let n=-1;n<2;n++){
          tube(g,i*.754+n*.216,1.396+j*.537,-1,.075,.075,.312,n===0?pine:'#87362a',8);
          tube(g,i*.754+n*.216,1.563+j*.537,-1,.048,.066,.077,gold,8);
          tube(g,i*.754+n*.216,1.396+j*.537,-1,.076,.076,.105,white,12);
          const label=group(g,i*.754+n*.216,1.396+j*.537,-.925);
          ball(label,0,0,0,.029,.033,.005,n===0?'#42774a':'#c65230');
          ball(label,.014,.028,.006,.017,.008,.004,'#326232',6,0,0,.35);
        }
      }
    }
  }
}
export function buildMarket(products=[]){
  const items=new Map(products.map(p=>[p.sku,p])),tickets=[];
  rand=seeded();materials();
  const world=group(null,0,0,0,0,true);
  const roomParts=room(world);
  const stands=booths.map(b=>{
    const node=group(world,b.x,0,b.z,b.angle,true);node.gate=true;
    casework(node,b,items,tickets);awning(node,b);
    return {...b,node};
  });
  const visitorsStyle=[
    {style:'long',shirt:'#ba6672',pants:'#f3d8b5',size:1,basket:true},
    {style:'short',shirt:'#7ca6bd',pants:'#394358',woman:false,locks:'#261d19',size:1.068},
    {style:'bun',shirt:'#f2b454',pants:'#91604b',size:.967,locks:'#51301d'},
    {style:'short',shirt:'#b45f40',pants:'#3c514c',woman:false,size:1.04}
  ];
  const people=visitors.map(([x,z,yaw],i)=>person(world,x,z,yaw,visitorsStyle[i]));
  const filled=hold(people[0]);
  for(let i=0;i<4;i++)ball(filled,wiggle(.21),.233,wiggle(.25),.109,.107,.106,i%2?'#80b640':'#f4752d',10);
  const employee={style:'bun',shirt:'#fff7dd',pants:'#43372b',employee:true};
  const cashier=person(world,.055,-5.123,0,employee);
  cashier.body.position.y=.085;people.push(cashier);
  const second=person(world,5.37,-4.26,-.29,{...employee,woman:false,style:'short',size:1.04});
  second.body.position.y=.136;people.push(second);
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
  const player=person(world,0,0,pi,{style:'ponytail',shirt:'#217761',pants:'#2d394d',basket:true,player:true,locks:'#3b221c'});
  player.carrying=hold(player);
  player.contents=[];
  for(let i=0;i<5;i++){
    const add=group(player.carrying,Math.cos(i*2.5)*.126,.239+Math.floor(i/3)*.16,Math.sin(i*2.5)*.126,0,true);
    ball(add,0,0,0,.128,i===2?.232:.126,.125,['#ec4a27','#f49422','#72ad39','#ffc135','#6e9b31'][i],9);
    player.contents.push(add);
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
    for(const label of tickets){
      const value=price(catalog.get(label.sku));
      if(value===label.label)continue;
      const art=lettering(value,'#213831',.74,.222,'price');
      const c=label.pic.getContext('2d');
      c.drawImage(art,0,0);label.label=value;invalidate(label.pic);
    }
  }
  return {world,stands,people,player,seller,shadow,trail,target,...roomParts,draws:bake(world),updatePrices};
}
