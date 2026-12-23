// Street, glazed entrance and receiving bay. All dimensions use the floor plan in metres.
import {group,box,tube,ball,plane,hoop,image,half,tau,seeded,shade} from './mesh3.js?v=20261223-visual1';
import {frontZ,backZ,bounds} from './plan3.js?v=20261223-visual1';
const green='#124a3c',teal='#216958',mint='#9bc997',brass='#eabb6e',ivory='#fff4d6',iron='#253f40',copper='#ac643a';
const light=[1,.94,.77];
function emissive(o){o.unlit=true;o.tone=light;return o}
function type(g,x,y,z,w,h,title,ink=ivory,color=green,bold=false){
  const pic=image(1152,Math.round(1152*h/w),(c,W,H)=>{
    c.fillStyle=color;c.fillRect(0,0,W,H);c.fillStyle=ink;
    c.font='700 '+Math.floor(H*(bold?.72:.57))+'px '+(bold?'"Playfair Display",Inter,"DejaVu Sans",serif':'Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif');
    c.textAlign='center';c.textBaseline='middle';c.fillText(title,W/2,H*.52,W*.935);
  });
  return emissive(plane(g,x,y,z,w,h,pic));
}
function emblem(g,x,y,z,size){
  const med=group(g,x,y,z);med.scale.setScalar(size);
  tube(med,0,0,0,1,1,.09,brass,48,half);
  tube(med,0,0,.055,.923,.923,.089,green,48,half);
  for(const s of [-1,1]){
    ball(med,s*.285,s*.09,.12,.257,.52,.056,s<0?ivory:'#bada76',16,0,0,-s*.65);
    box(med,s*.21,-.16+s*.09,.177,.038,.65,.02,green,0,0,0,-s*.65);
  }
}
function panes(g,w){
  const panel=group(g,0,0,0,0,true);panel.transparent=panel.pane=true;
  box(panel,0,1.465,0,w,2.93,.02,'#86babc').finish='glass';
  for(const y of [.16,1,1.09,2.89])box(g,0,y,.03,w,y===1?.063:.032,.053,y===1?teal:brass);
  for(const s of [-1,1])box(g,s*(w/2-.021),1.49,0,.052,2.98,.073,iron);
}
function lightbox(node,side,photo){
  if(!photo)return;
  const x=side*5.92,sign=group(node,x,1.888,.139);
  const pic=image(480,640,(c,w,h)=>{
    const crop=Math.min(photo.width/w,photo.height/h);
    c.drawImage(photo,(photo.width-w*crop)/2,(photo.height-h*crop)/2,w*crop,h*crop,0,0,w,h);
    const vignette=c.createLinearGradient(0,230,0,640);
    vignette.addColorStop(0,'#082f2600');vignette.addColorStop(1,'#092c25f7');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    c.fillStyle='#ffecae';c.font='bold 24px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';c.fillText('TƯƠI MỖI NGÀY',35,491);
    c.fillStyle='#fffbec';c.font='bold 55px "Playfair Display",Inter,"DejaVu Sans",serif';
    c.fillText(side>0?'Cam sành':'Cà chua',33,560,408);
    c.font='bold 27px Inter,"Segoe UI","DejaVu Sans",Arial,sans-serif';c.fillText(side>0?'Vĩnh Long':'Đà Lạt',35,604);
  });
  box(sign,0,0,0,1.531,2.052,.088,iron,.019);
  for(const d of [-1,1]){
    box(sign,d*.732,0,.05,.021,1.967,.018,brass);
    box(sign,d*.494,1.339,.055,.014,.63,.014,iron);
  }
  emissive(plane(sign,0,0,.054,1.427,1.91,pic));
}
function carts(g){
  const chrome='#9aabae';
  for(let j=0;j<4;j++){
    const cart=group(g,7.68,0,5.13-.39*j);
    for(const d of [-1,1]){
      const x=d*.312;
      box(cart,x,.193,0,.032,.037,.907,chrome);
      box(cart,x,.561,.358,.038,.872,.039,chrome,0,.239);
      for(const z of [-.351,.339]){
        tube(cart,x,.093,z,.083,.083,.059,iron,9,0,0,half);
        box(cart,x,.146,z,.079,.104,.034,chrome);
      }
      for(let k=-4;k<=4;k++)box(cart,x,.638,k*.099-.066,.012,.417,.014,chrome);
      for(let k=0;k<=4;k++)box(cart,x,.435+k*.102,-.065,.014,.014,.849,chrome);
    }
    for(const z of [-.482,.345]){
      for(let k=-4;k<=4;k++)box(cart,k*.077,.64,z,.016,.432,.012,chrome);
      for(const y of [.433,.648,.848])box(cart,0,y,z,.656,.023,.025,chrome);
    }
    tube(cart,0,.973,.454,.031,.031,.704,teal,9,0,0,half);
    box(cart,0,.431,-.064,.635,.014,.846,'#708584');
  }
}
function portal(world,staff,wood,plant,photos){
  const z=staff?backZ:frontZ,span=staff?1.67:1.84;
  const node=group(world,0,0,z,staff?Math.PI:0,true);
  node.gate=true;node.noShadow=true;
  const leaves=[];
  for(const side of [-1,1]){
    const w=10.11-span;
    const bay=group(node,side*(span+w/2),0,0);
    box(bay,0,.36,0,w,.72,.24,teal);
    box(bay,0,.732,0,w,.068,.38,brass);
    const glass=group(bay,0,0,0,0,true);glass.transparent=glass.pane=true;
    box(glass,0,3.21,0,w,4.93,.02,'#87b5c8').finish='glass';
    for(let i=-2;i<=2;i++){
      box(bay,i*w/4,3.27,0,.092,5.91,.145,iron);
      box(bay,i*w/4,1.68,.095,.022,1.9,.039,brass);
    }
    for(const y of [3.02,4.95,5.87])box(bay,0,y,0,w,.111,.168,iron);
    box(node,side*(span+.079),1.57,0,.172,3.14,.33,iron);
    box(node,side*(span+.087),1.51,.182,.052,3.02,.038,brass);
    if(staff){
      for(let i=0;i<9;i++)box(node,side*(span+.08),.11+.162*i,-.17,.177,.153,.038,i%2?iron:'#f6b740');
    }else{
      lightbox(node,side,photos?.get(side>0?'cam-sanh':'ca-chua'));
      for(const x of [3.94,7.85])for(let i=-3;i<=3;i++){
        box(node,side*x+i*.119,2.92,.147,.083,5.42,.173,copper).pic=wood;
      }
      for(const x of [3.94,7.85])emissive(box(node,side*x,2.135,.263,.059,2.28,.04,'#ffe2aa'));
      plant(node,side*7.86,.06,1.33,3.22);
    }
    const leaf=group(node,side*span/2,0,.035,0,true);
    leaf.noShadow=true;
    if(staff){
      box(leaf,0,1.47,0,span,2.94,.085,teal);
      for(let i=0;i<12;i++)box(leaf,0,.12+.242*i,0,span-.05,.22,.1,i%2?'#427d74':'#37756d');
      for(const d of [-1,1]){
        box(leaf,0,1.8,d*.074,span*.7,.69,.09,iron,.044);
        box(leaf,0,1.8,d*.127,span*.62,.58,.016,'#94c4ce',.006);
        box(leaf,0,.56,d*.073,span,.086,.04,'#ffbc38');
      }
    }else panes(leaf,span);
    leaves.push({leaf,side});
  }
  box(node,0,5.97,0,20.35,.36,.5,iron);
  box(node,0,4.47,0,span*2,3.03,.17,green);
  box(node,0,3.06,0,span*2+.71,.192,.585,iron);
  for(const d of [1,-1]){
    const sign=group(node,0,0,0,d===1?0:Math.PI);
    box(sign,0,3.37,.19,4.2,.51,.16,green,.03);
    type(sign,0,3.36,.281,3.94,.428,staff?'KHO  /  NHÂN VIÊN':d===1?'MỞ CỬA   06:00 – 22:00':'LỐI RA   ↑',ivory,green);
    emissive(box(sign,0,3.011,.281,.52,.052,.041,staff?'#ffae39':'#9bffc4'));
  }
  if(!staff){
    box(node,0,4.79,.325,19.91,1.98,.46,green,.051);
    for(const y of [3.88,5.72])box(node,0,y,.569,19.91,.047,.068,brass);
    type(node,.679,4.78,.565,8.84,1.47,'Thực phẩm sạch',ivory,green,true);
    emblem(node,-4.39,4.78,.645,.693);
    for(const s of [-1,1]){
      for(let j=0;j<9;j++)box(node,s*(5.66+j*.451),4.79,.624,.024,1.026,.061,brass,0,0,0,-.337);
    }
    box(node,0,3.755,1.08,13.67,.137,2.28,iron);
    box(node,0,3.74,2.21,13.76,.21,.12,copper).pic=wood;
    for(let j=-17;j<=17;j++)box(node,j*.38,3.65,1.1,.16,.105,2.13,copper).pic=wood;
    for(const x of [-5,-2.5,0,2.5,5])emissive(tube(node,x,3.569,1.51,.103,.11,.055,'#fff4c8',12));
  }
  return {node,z,span,leaves,amount:0};
}
function pavement(world,staff,plant){
  const g=group(world,0,0,staff?backZ:frontZ,staff?Math.PI:0,true);
  const random=seeded();
  g.floor=true;
  const paving=image(768,384,(c,W,H)=>{
    c.fillStyle=staff?'#616c70':'#91877e';c.fillRect(0,0,W,H);
    if(!staff)for(let i=0;i<17;i++)for(let j=0;j<12;j++){
      c.fillStyle=shade('#d6cec1',Math.round(20*random()-10));
      c.fillRect(i*48-j%2*24,j*32,47,31);
    }
    for(let j=0;j<22000;j++){
      c.fillStyle=j%2?'#fff9e528':'#59433827';
      c.fillRect(random()*W,random()*H,random()*2,.9);
    }
  });
  plane(g,0,-.009,7,32,14,paving,-half);
  for(const s of [-1,1]){
    if(staff){
      box(g,s*1.66,.004,6.63,.096,.011,9.4,'#e6b858');
      for(let j=0;j<11;j++)box(g,s*2.08,.009,2.17+j*.82,.689,.012,.124,'#e6b858',0,0,-s*.48);
      for(const x of [2.13,3.1]){
        tube(g,s*x,.44,.75,.079,.092,.88,'#f6b03c',12);
        tube(g,s*x,.68,.75,.091,.091,.12,iron);
      }
      for(let i=0;i<3;i++)for(let k=0;k<=i%2;k++)carton(g,s*(4.41+i*.62),.217+k*.422,1.42,1.25);
    }else if(s===1){
      carts(g);
      for(const x of [7.07,8.31]){
        box(g,x,.499,4.428,.07,.071,3.061,iron);
        for(const z of [2.93,5.942])box(g,x,.261,z,.07,.52,.07,iron);
      }
      plant(g,7.73,0,2.14,1.62);
    }else{
      box(g,s*8,.203,3.53,2.07,.429,5.81,copper,.084);
      box(g,s*8,.446,3.53,2.106,.105,5.84,brass,.047);
      for(let i=0;i<4;i++)plant(g,s*(7.57+.7*(i%2)),.443,2+i*1.19,1.75+i*.19);
    }
    if(!staff){
      for(let j=0;j<10;j++)box(g,s*(.51+.991*j),.013,7.3,.62,.01,2.67,'#fff6dd');
      for(let j=0;j<4;j++)box(g,s*(1.88+j*3.94),.011,9.98,2,.011,.098,brass);
    }
  }
  if(!staff){
    // Tactile strip at the last walkable point before the crossing.
    const curb=bounds.bottom-frontZ;
    for(let j=-13;j<=13;j++){
      box(g,j*.481,.007,curb,.474,.016,.275,'#d5ad62');
      for(let k=-1;k<=1;k++)box(g,j*.481,.019,curb+k*.073,.427,.009,.021,'#efca83');
    }
    box(g,0,.001,1.199,3.63,.02,2.335,green);
    for(let k=-13;k<=13;k++)box(g,k*.124,.015,1.2,.017,.006,2.15,teal);
    box(g,0,-.04,9.81,32,.084,8.02,'#56626a');
    for(const s of [-1,1])box(g,s*2,.016,3.851,1.468,.02,.114,ivory,0,0,-s*.5);
  }
}
function sticker(){
  return image(320,160,(c,w,h)=>{
    c.fillStyle='#fff1cb';c.fillRect(0,0,w,h);
    c.fillStyle=green;c.fillRect(0,0,68,h);
    c.fillStyle=ivory;c.font='bold 54px Inter,"DejaVu Sans",Arial,sans-serif';c.fillText('↑',16,90);
    c.fillStyle=green;c.font='bold 30px Inter,"DejaVu Sans",Arial,sans-serif';c.fillText('TƯƠI MỚI',86,52);
    for(let i=0;i<36;i++)c.fillRect(89+i*5.7,74,1+(i*7)%4,57);
  });
}
let label;
export function carton(parent,x,y,z,size=1,moving=false){
  const g=group(parent,x,y,z,0,moving);g.scale.setScalar(size);
  box(g,0,0,0,.458,.331,.345,'#be8046',.009);
  box(g,0,.167,0,.45,.007,.339,'#d59a5b');
  box(g,0,.169,0,.065,.009,.345,'#edbf82');
  for(const s of [-1,1]){
    box(g,0,.103,s*.174,.066,.131,.003,'#eabc7a');
    box(g,0,-.118,s*.174,.456,.028,.005,green);
    plane(g,0,.02,s*.178,.268,.131,label??=sticker(),0,s<0?Math.PI:0);
    box(g,s*.231,.033,0,.008,.052,.127,'#503c2a',.006);
    plane(g,s*.233,-.047,0,.157,.076,label,0,s*half);
    box(g,s*.231,-.118,0,.007,.028,.346,green);
  }
  return g;
}
function truck(world){
  const g=group(world,0,0,-12.78,0,true);g.gate=true;
  const body='#f6f0d5',metal='#99a9a5';
  box(g,0,.56,-2.63,1.83,.33,5.64,iron,.075);
  box(g,0,1.26,-4.97,2.04,1.97,1.69,teal,.17);
  box(g,0,1.899,-5.05,2.076,.809,1.524,'#325364',.14);
  box(g,0,2.35,-4.98,2.12,.239,1.713,teal,.101);
  box(g,0,1.09,-5.789,2.084,.501,.224,green,.065);
  box(g,0,.903,-5.94,.89,.28,.029,iron,.014);
  for(const s of [-1,1]){
    for(const z of [-4.89,-1.06]){
      tube(g,s*.928,.423,z,.425,.425,.316,'#202831',24,0,0,half);
      tube(g,s*1.101,.423,z,.259,.259,.082,metal,20,0,0,half).finish='metal';
      tube(g,s*1.154,.423,z,.153,.153,.051,iron,18,0,0,half);
      for(let j=0;j<6;j++)tube(g,s*1.19,.423+.093*Math.cos(j*tau/6),z+.093*Math.sin(j*tau/6),.021,.021,.026,brass,7,0,0,half);
    }
    // Cab steps, split mirrors, insulated walls and reflective conspicuity tape.
    box(g,s*1.056,.723,-4.32,.195,.072,.54,metal,.026).finish='metal';
    box(g,s*1.078,1.4,-4.496,.045,.065,.24,iron,.011);
    box(g,s*1.115,1.756,-5.65,.248,.027,.044,iron);
    box(g,s*1.167,1.758,-5.577,.161,.242,.015,'#8eaebf',.007);
    box(g,s*1.044,1.42,-4.938,.042,.061,1.449,brass);
    box(g,s*1.06,1.634,-4.872,.053,1.35,.053,green);
    box(g,s*1.168,1.76,-5.65,.18,.293,.125,iron,.044);
    emissive(box(g,s*.749,1.051,-5.927,.317,.194,.047,'#fff7cd',.018));
    box(g,s*1.104,1.919,-2.027,.107,2.23,4.119,body,.032);
    const art=group(g,s*1.16,1.925,-2.07,s*half);
    box(art,0,0,0,4.067,1.44,.01,green);
    type(art,.26,0,.018,3.065,.684,'Thực phẩm sạch',ivory,green,true);
    emblem(art,-1.62,0,.02,.303);
    for(const y of [.836,2.956])box(g,s*1.166,y,-2.02,.047,.107,4.21,metal).finish='metal';
    for(let i=0;i<18;i++){
      box(g,s*1.17,1.011,-.098-.223*i,.015,.047,.211,i%2?'#c23b2d':ivory);
      box(g,s*1.161,2.77,-.098-.223*i,.023,.195,.021,'#ddd8c5');
      box(g,s*1.044,1.869,-.098-.223*i,.014,1.967,.043,metal);
    }
    for(const y of [1.06,1.79,2.52])box(g,s*1.023,y,-2.03,.04,.055,4.02,iron);
    for(const y of [1.18,2.57])box(g,s*1.01,y,-.284,.043,.394,.043,metal).finish='metal';
    for(const y of [.97,1.38,2.35,2.79])box(g,s*1.022,y,-.284,.062,.041,.092,iron);
    for(const z of [-.16,-1.99,-3.86])emissive(box(g,s*1.195,.827,z,.036,.056,.124,'#ffad2f'));
    box(g,s*1.103,1.916,.063,.131,2.3,.111,metal);
    for(let i=0;i<4;i++)box(g,s*1.105,1.08+i*.519,.13,.127,.085,.031,iron);
    for(let i=0;i<3;i++)emissive(box(g,s*(.95-i*.145),.586,.211,.115,.144,.029,['#fa5941','#fa902d','#fff6c6'][i]));
  }
  box(g,0,2.67,-4.332,1.868,.848,.569,body,.092);
  box(g,0,2.74,-4.62,1.498,.458,.083,iron,.036);
  for(let i=-3;i<=3;i++)box(g,0,2.743+i*.056,-4.668,1.421,.022,.035,metal);
  for(let i=-1;i<=1;i++)emissive(box(g,i*.964,3.014,.111,.161,.071,.029,'#ff963f'));
  for(let i=-7;i<=7;i++)box(g,i*.12,.847,.417,.045,.014,.608,'#526465');
  for(let i=-6;i<=6;i++)box(g,i*.139,.808,.749,.132,.054,.022,i%2?'#f0ad34':iron);
  for(const s of [-1,1]){
    box(g,s*.628,.389,.203,.53,.128,.21,iron,.025);
    box(g,s*.628,.381,.309,.479,.037,.016,metal);
    emissive(box(g,s*.914,2.703,-.108,.15,.116,.115,'#fff9d2',.022));
  }
  box(g,0,3.044,-2.028,2.344,.156,4.22,body,.031);
  box(g,0,1.88,-3.99,2.15,2.15,.082,iron);
  box(g,0,.797,-2.037,2.346,.123,4.291,metal);
  box(g,0,.797,.417,1.9,.087,.651,iron,.016);
  box(g,0,.58,.126,2.25,.21,.133,iron,.037);
  type(g,0,.578,.2,.516,.132,'29C · 0201',iron,ivory);
  for(let i=0;i<3;i++)box(g,0,2.824+i*.09,0,2.064,.084,.088,teal);
  type(g,0,2.919,.058,1.42,.191,'GIAO HÀNG  /  01',ivory,teal);
  emissive(box(g,0,2.689,-.24,1.847,.037,.068,'#ffe7a9'));
  for(let j=-1;j<=1;j++)for(let k=0;k<3+(j===-1);k++)carton(g,j*.643,1.087+k*.46,-.973,1.365);
  for(const s of [-1,1])for(let k=0;k<1+(s===1);k++)carton(g,s*.679,1.033+k*.355,-.19);
  const pad=group(g,0,.012,-2.1);
  const shadow=image(128,256,(c,w,h)=>{
    for(let i=0;i<16;i++){c.fillStyle='#07131b14';c.fillRect(i,i,w-2*i,h-2*i)}
  });
  pad.moving=pad.transparent=pad.noShadow=true;
  plane(pad,0,0,-.47,3.46,7.54,shadow,-half);
  return g;
}
export function buildExterior(world,wood,plant,photos){
  label=sticker();
  const front=portal(world,false,wood,plant,photos),rear=portal(world,true,wood,plant);
  pavement(world,false,plant);pavement(world,true,plant);
  const lawn=group(world,0,-.096,0,0,true);
  lawn.floor=true;
  box(lawn,0,-.05,0,92,.1,94,'#759e7a');
  const van=truck(world);
  const cargo=carton(world,0,1.011,-12.323,1,true);
  cargo.gate=true;cargo.character=true;
  const spare=carton(world,0,1.011,-12.323,1,true);
  const beam=group(world,0,1.01,-12.323,0,true);
  beam.noShadow=true;beam.visible=false;
  for(const side of [-1,1]){
    emissive(box(beam,0,0,side*.183,.46,.012,.006,'#71ffad'));
    emissive(box(beam,side*.235,0,0,.008,.012,.36,'#71ffad'));
  }
  const doors=[front,rear];
  function update(dt,player,visitors,staff){
    for(const d of doors){
      const near=p=>p.visible!==false&&Math.abs(p.x)<d.span+1.1&&Math.abs(p.z-d.z)<2.24;
      const open=d===front?near(player)||visitors.some(near):staff&&near(player);
      const delta=Math.min(dt*(open?3.54:1.91),1);
      d.amount+=Math.max(-delta,Math.min(delta,Number(open)-d.amount));
      const f=d.amount*d.amount*(3-2*d.amount);
      for(const {leaf,side} of d.leaves)leaf.position.x=side*d.span*(.5+f);
    }
  }
  return {front,rear,van,cargo,spare,beam,update};
}
