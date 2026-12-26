// Stamps, trim and foliage are shared and merged by mesh3.bake. No runtime
// material or draw per bottle, leaf or individual contact shadow.
import {LatheGeometry,Float32BufferAttribute,Vector2} from './lib/three.core.min.js';
import {mobile,shape,plane,image,box,ball,tube,half,group,shade,seeded} from './mesh3.js?v=20261226-mu11';

const labels=new Map();
const font='px Inter,"Segoe UI","DejaVu Sans",sans-serif';
export function label(title,tint,caption){
  const key=title+tint+caption;
  if(!labels.has(key))labels.set(key,image(256,152,(c,w,h)=>{
    c.fillStyle='#fff4d7';c.fillRect(0,0,w,h);
    c.fillStyle=tint;c.fillRect(0,0,w,43);c.fillRect(0,143,w,9);
    c.fillStyle='#fffbe5';c.textAlign='center';
    c.font='700 23'+font;c.fillText(caption,128,30,228);
    c.fillStyle='#153c32';c.font='700 37'+font;c.fillText(title,128,91,235);
    for(let i=0;i<49;i++)c.fillRect(62+i*2.7,107,1+(i*17%5)*.28,23);
    for(const x of [26,230]){
      c.save();c.translate(x,118);c.rotate(.69);
      c.fillStyle=tint;c.beginPath();c.ellipse(0,0,7,13,0,0,Math.PI*2);c.fill();c.restore();
    }
    c.fillStyle='#fff';c.fillRect(0,0,12,12);
  }));
  return labels.get(key);
}
export function labelPack(g,kind,w){
  const names={prawn:'Tôm sú',squid:'Mực ống',salmon:'Cá hồi',enoki:'Nấm kim châm',meal:'Gà luộc'};
  if(!names[kind])return;
  const fish=['prawn','squid','salmon'].includes(kind);
  const sticker=label(names[kind],fish?'#13566a':'#1a644d',fish?'HẢI SẢN':kind==='meal'?'BẾP NHÀ':'RAU CỦ');
  g.packLabel=sticker;
  if(kind==='enoki')plane(g,0,.143,.101,.15,.078,sticker,-.32);
  else plane(g,0,.053,kind==='meal'?.269:.254,Math.min(w*.71,.31),.076,sticker);
}
// One shared profile per package and colour, including the rim and cap.
// Keep real depth for side views through the refrigerator glass.
const packages=new Map();
function bottle(g,x,y,style,color,wrap){
  const key=style+color;
  if(!packages.has(key)){
    const cap='#144635',rim='#dfebf0';
    const rings=style==='milk'?
      [[.1,0],[.1,.279],[.096,.304],[.069,.352,'#fffdec'],[0,.352,'#fffdec']]:
      style==='can'?[[.066,0,rim],[.071,.016],[.071,.246],[.067,.264,rim],[0,.264,rim]]:
      [[.07,0],[.073,.223],[.038,.28],[.038,.311,cap],[.04,.34,cap],[0,.34,cap]];
    const geo=new LatheGeometry(rings.map(([r,h])=>new Vector2(r,h)),style==='milk'?4:7,style==='milk'?Math.PI/4:0);
    const colors=[];
    for(let n=0;n<geo.attributes.position.count;n++){
      const rgb=parseInt((rings[n%rings.length][2]||color).slice(1),16);
      colors.push((rgb>>16)/255,(rgb>>8&255)/255,(rgb&255)/255);
    }
    geo.setAttribute('color',new Float32BufferAttribute(colors,3));
    packages.set(key,geo);
  }
  shape(g,packages.get(key),x,y+.038,.364,1,1,1,'#ffffff');
  const milk=style==='milk';
  plane(g,x,y+(milk?.202:.171),.439,milk?.135:.114,.098,wrap);
}
export function drinks(g,cold,x,y,i,j,special=false){
  const k=special?(Math.floor(i/7)+2*j)%6:(Math.floor(i/6)+j)%4;
  if(special&&!cold){
    const color=['#bc2035','#087c58','#ea6616','#45329e','#db5774','#d89910'][k];
    const title=['Cola','Chanh ga','Soda cam','Soda nho','Soda đào','Soda dứa'][k];
    if(mobile)return bottle(g,x,y,'can',color,label(title,color,'CÓ GA • 330 ml'));
    const can=group(g,x,y+.038,.37);
    tube(can,0,.133,0,.071,.071,.248,color,10);
    for(const h of [.006,.26])tube(can,0,h,0,.069,.069,.012,'#ccd9dd',10).finish='metal';
    plane(can,0,.139,.072,.112,.087,label(title,color,'CÓ GA • 330 ml'));
    return;
  }
  const color=special?['#ff94b1','#97563b','#94c76f','#fad462','#87c2e3','#ffe9b0'][k]:(cold?['#d5ebea','#8ac0ae','#77a9ce','#e0d6bf']:['#ffac39','#cb5340','#f1ce57','#83af45'])[k];
  const name=special?['Sữa dâu','Sữa cacao','Sữa đậu','Sữa chuối','Sữa gạo','Sữa vani'][k]:(cold?['Sữa tươi','Hạt sen','Ít đường','Yến mạch']:['Cam','Dâu','Dứa','Ổi'])[k];
  const wrap=label(name,special?['#b82155','#703623','#387540','#945e11','#225a98','#735240'][k]:cold?'#225576':'#285844',cold?'SỮA • 4°C':'ÉP LẠNH');
  if(mobile)return bottle(g,x,y,cold?'milk':'juice',color,wrap);
  const item=group(g,x,y+.038,.355,.042*Math.sin(i*43+j));
  if(cold){
    box(item,0,.144,0,.144,.286,.15,color);
    box(item,0,.309,0,.143,.054,.148,color,0,.22);
    box(item,0,.347,0,.136,.019,.018,'#fffbe8');
    box(item,0,.059,.076,.141,.015,.004,'#185079');
    plane(item,0,.172,.077,.138,.104,wrap);
  }else{
    tube(item,0,.115,0,.071,.073,.23,color,10);
    tube(item,0,.257,0,.036,.071,.054,color,10);
    tube(item,0,.302,0,.036,.036,.036,color,10);
    tube(item,0,.331,0,.039,.039,.029,'#174339',10);
    tube(item,0,.112,0,.073,.074,.108,'#fff0c2',10);
    plane(item,0,.112,.074,.111,.093,wrap);
  }
}
export function divider(q,x,cold,id){
  const side=group(q,x,0,-.036);
  if(cold){
    // Low ventilated stainless runners keep the trays visible from the side.
    for(const z of [-.203,-.065,.065,.203])
      box(side,0,.069,z,.017,.093,.014,'#74979a').finish='metal';
    for(const y of [.043,.076,.111])
      box(side,0,y,0,.022,.012,.426,'#bad0ca').finish='metal';
    box(side,0,.07,.21,.028,.091,.013,'#175469');
  }else{
    for(const z of [-.203,.203])box(side,0,.083,z,.034,.123,.038,'#834529');
    for(const y of [.064,.121])box(side,0,y,0,.031,.046,.427,'#b97a41');
    if(id==='meal'){
      const mark=label('Bếp nhà','#93472a','MÓN CHÍN');
      for(const sign of [-1,1])plane(side,.017*sign,.091,0,.171,.092,mark,0,sign*half);
    }
  }
}

// Paint one leafy branch texture and layer it in world space. The transparent
// cards face inward from the four skyline strips, behind the window glass.
let leaves;
function canopy(){
  const random=seeded();
  return image(384,320,c=>{
    for(let j=0;j<44;j++){
      const angle=j*2.4,r=Math.sqrt(random());
      const cx=192+Math.cos(angle)*119*r,cy=163+Math.sin(angle)*91*r;
      c.strokeStyle='#493b25';c.lineWidth=4;
      c.beginPath();c.moveTo(192,248);c.lineTo(cx,cy);c.stroke();
      for(let k=0;k<114;k++){
        const t=random()*6.283,f=Math.sqrt(random());
        const x=cx+Math.sin(t)*51*f,y=cy+Math.cos(t)*42*f;
        const light=Math.floor(53+159*(1-y/320)+43*random());
        c.fillStyle=shade('#ffffff',light-255);
        c.beginPath();c.ellipse(x,y,4+4*random(),2+4*random(),t,0,6.283);c.fill();
      }
    }
  });
}
export function foliage(g,x,z,h,color,tree){
  if(!g.canopy){
    g.canopy=group(g,0,0,0,0,true);
    g.canopy.transparent=true;g.canopy.tone=g.tone;
  }
  leaves??=canopy();
  function layer(x,y,z,w,d,tilt,tone){
    const f=plane(g.canopy,x,y,z,w,d,leaves,0,tilt*.65,tilt);
    f.tint=tone;f.finish='foliage';
  }
  layer(x,h*.31,z,3.96,h*1.41,.11*Math.sin(x),shade(color,21));
  layer(x+.53,h*.23,z+.52,2.51,h*1.29,-.17,shade(color,55));
  if(!tree)return;
  tube(g,x,h*.62,z+.33,.066,.126,h*1.24,'#67513d',8);
  for(let j=0;j<6;j++){
    const a=2.4*j,r=1.07-j*.12,u=x+Math.cos(a)*r;
    layer(u,h*1.14+j*.27,z+.33+j*.13,2.76,2.23,.24*Math.sin(a),shade(color,j*8+18));
  }
}

// RG = tangent slope, B = roughness. A periodic tile avoids texture seams.
export function floorRelief(size=256){
  const data=new Uint8Array(size*size*4),rand=seeded();
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const edge=n=>n<3?1-n/3:n>=size-3?-(n-size+3)/3:0;
    const u=edge(x),v=edge(y),f=rand()-.5;
    const rough=.35+.085*f+.055*Math.cos(.09817477*x)*Math.sin(.049087*y);
    const k=(x+y*size)*4;
    data[k]=128+u*91+f*9;data[k+1]=128+v*91+(rand()-.5)*9;
    data[k+2]=255*(rough+.38*Math.max(Math.abs(u),Math.abs(v)));data[k+3]=255;
  }
  return data;
}
export function counterShadows(c,w,h){
  // RoundedBoxGeometry maps the top from local (-X,-Z) towards (+X,+Z).
  for(const [x,z,a,b] of [[-.565,.231,.4,.22],[.709,.196,.18,.18],[-.517,.785,.134,.145],
    [1.127,.211,.26,.19],[1.583,.243,.26,.19],[-1.59,.289,.32,.27],[1.267,.756,.31,.24]]){
    c.save();c.translate(w*(.5+x/4.545),h*(.5+(z-.49)/1.01));c.scale(w*a/4.545,h*b/1.01);
    const penumbra=c.createRadialGradient(0,0,.22,0,0,1);
    penumbra.addColorStop(0,'#27160699');penumbra.addColorStop(.65,'#3c241640');penumbra.addColorStop(1,'#3c241600');
    c.fillStyle=penumbra;c.fillRect(-1,-1,2,2);c.restore();
  }
}

// Counter equipment and cabinet refinements share the original island gate.
export function scaleAtTill(g){
  const base=group(g,-1.034,.9415,.69,.07);
  box(base,0,.058,0,.48,.116,.386,'#202e32',.022);
  box(base,0,.132,0,.498,.035,.397,'#b7c7c9',.013).finish='metal';
  box(base,0,.154,0,.461,.012,.368,'#d1dbd7',.004).finish='metal';
  const display=image(288,66,c=>{
    c.fillStyle='#05231c';c.fillRect(0,0,288,66);
    c.font='bold 45px monospace';c.fillStyle='#adff96';c.textAlign='center';c.fillText('0.000 kg',144,49);
  });
  plane(base,0,.057,.194,.334,.079,display).finish='screen';
  for(const x of [-.193,.193])box(base,x,.055,.196,.027,.028,.01,x>0?'#a6da72':'#f57f4c');
}
export function cabinetDetails(g){
  for(let i=-2;i<2;i++){
    const x=i*1.17;
    for(const d of [-1,1]){
      const u=x+.585+d*.543;
      box(g,u,1.32,.537,.014,1.89,.018,'#13282f');
      box(g,x+.079,1.18+d*.257,.556,.029,.034,.051,'#9cb2b6').finish='metal';
    }
    for(let j=0;j<4;j++){
      for(let k=-8;k<=8;k++)box(g,x+.585+k*.061,.321+j*.452,.433,.009,.013,.168,'#81989a').finish='metal';
    }
  }
}
export function garnish(g,b,wood){
  const counter=b.id==='pay',cold=['meat','bean','fish'].includes(b.id);
  for(const side of [-1,1]){
    for(const z of counter?[.14,.85]:[-.822,.82]){
      const x=side*(b.w/2-.127);
      box(g,x,.027,z,.199,.054,.148,'#30312a',.009);
      box(g,x,.054,z,.21,.023,.153,'#c79553',.005).finish='metal';
    }
  }
  if(counter)return;
  const fresh=['veg','fruit'].includes(b.id);
  const color=cold?'#1f5e71':fresh?'#225741':'#975832';
  const card=image(640,82,c=>{
    c.fillStyle=color;c.fillRect(0,0,640,82);
    c.fillStyle='#fff6d8';c.textAlign='center';c.font='bold 41px Inter,"DejaVu Sans",sans-serif';
    c.fillText(cold?'BẢO QUẢN LẠNH  •  2 – 4°C':fresh?'VietGAP   /   NÔNG SẢN VIỆT':'GỢI Ý HÔM NAY',320,56,606);
    for(const x of [14,626]){c.beginPath();c.arc(x,41,4,0,6.29);c.fill()}
  });
  box(g,0,1.925,.69,1.785,.244,.082,color,.018);
  plane(g,0,1.925,.733,1.743,.217,card);
  for(const s of [-1,1]){
    box(g,s*1.34,1.766,.992,.684,.029,.025,cold?'#c2d7d6':'#e2ab64').finish='metal';
    if(!fresh)continue;
    const bin=group(g,s*1.34,1.803,.709);
    // Angled slatted end panels sit on a flat sole. The contents are held
    // on that sole, not on an inclined mathematical plane.
    box(bin,0,.021,0,.717,.042,.441,'#8f512d',.01).pic=wood;
    for(const d of [-1,1]){
      for(const j of [0,1])box(bin,0,.063+j*.056,d*(.208+j*.011),.731,.049,.026,'#d6a066',0,d*.17).pic=wood;
      box(bin,d*.35,.092,0,.031,.181,.439,'#ae713e',0,0,0,-d*.115).pic=wood;
    }
    for(let i=0;i<4;i++)for(const j of [-1,1]){
      const x=(i-1.5)*.153,z=.093*j,skin=b.id==='fruit'?['#efa43c','#ef8632']:['#689535','#86ae49'];
      ball(bin,x,.115,z,.075,.073,.077,skin[(i+(j>0))%2],10).finish='produce';
      tube(bin,x,.196,z,.006,.009,.028,'#715636',6);
      ball(bin,x+.023,.201,z,.033,.009,.016,'#447630',6,0,.28,.25).finish='leaf';
    }
  }
}
