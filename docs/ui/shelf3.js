import {cabinets,chilledSlot,capacity} from './chilled3.js?v=20261226-aisle12';
// An item here represents one sale unit (one tray, bag, carton, bunch, etc.).
// Index the model by SKU, never by the order of rows in the catalogue.
import {range,extraItem,packExtra} from './assortment3.js?v=20261226-aisle12';
import {labelPack} from './storeEnvironment3.js?v=20261226-aisle12';
import {Box3,Vector3} from './lib/three.core.min.js';
import {ball,box,group,hoop,tube,half,shade,tau} from './mesh3.js?v=20261226-aisle12';

const layout={
  ...Object.fromEntries(cabinets.map(b=>[b.id,[]])),
  veg:[['CA-CHUA','tomato'],['CA-ROT','carrot'],['CAI-THIA','greens'],
       ['BONG-CAI','broccoli'],['OT-CHUONG','pepper'],['BI-DO','pumpkin'],
       ['DUA-LEO','cuke'],['NAM-KIM-CHAM','enoki'],['KHOAI-LANG','potato']],
  fruit:[['CAM-SANH','orange'],['BO-SAP','avocado'],['CHUOI-TIEU','banana'],['OI','guava']],
  meat:[['BA-CHI-HEO','belly'],['UC-GA','chicken'],['THAN-BO','steak'],['SUON-HEO','ribs'],
        ['THIT-HEO-XAY','ground'],['DUI-GA','drumstick'],['NAC-VAI-HEO','pork'],['CANH-GA','wings']],
  fish:[['TOM-SU','prawn'],['CA-HOI','salmon'],['MUC-ONG','squid']],
  grain:[['TRUNG-GA','egg'],['GAO-ST25','rice']],
  bean:[['DAU-HU','tofu']],
  tin:[['HEO-HOP','tin'],['BO-HOP','tin'],['PATE-HEO','tin'],['BO-HAM-DAU','tin'],['THIT-NGUOI-HOP','tin']],
  meal:[['GA-LUOC-NGUYEN-CON','meal']]
};
for(const p of range)layout[p.id].push([p.sku,p.kind]);
const sizes={
  tomato:[6,2],carrot:[7,2],greens:[5,2],broccoli:[4,2],pepper:[5,2],pumpkin:[3,2],
  cuke:[6,1],enoki:[6,2],potato:[4,2],orange:[6,2],avocado:[6,2],guava:[4,2],banana:[4,2],
  rice:[3,2],egg:[5,2],meal:[5,1],tofu:[5,1],tin:[3,2],prawn:[3,2],squid:[3,2],salmon:[3,2]
};
const meats={salmon:'#ff8c5d',steak:'#af2c33',belly:'#e47b68',pork:'#dc6460',chicken:'#fcbd86',
  ground:'#ce5c4f',ribs:'#da7165',drumstick:'#f6b77f',wings:'#ffc48a'};
const paper='#ffefd7',pine='#16624d';
export const shelfProducts=id=>layout[id].map(([sku])=>sku);

// A shelf lip, the simulation and the rig use one coordinate system. Stock
// fills from the back; the next customer always has a free approach from +Z.
export function rackOrigin(w,index){
  return {x:(index%3-1)*(w-.3)/3,y:.764+Math.floor(index/3)*.32,z:.827};
}
function coordinates(kind,n,width){
  const [cols,rows]=sizes[kind]||[4,2],step=width/cols;
  const col=n%cols,layer=Math.floor(n/cols);
  const x=(Math.floor(cols/2)+(col%2?-(col+1)/2:col/2)-(cols-1)*.5)*step;
  return {x,z:rows>1?(layer-.5)*.17:.043,step,depth:rows>1?.155:.187};
}
export function pickupSpot(booth,item){
  const list=layout[booth.id],k=list.findIndex(([sku])=>item.sku===sku);
  if(k<0||item.available<1)return null;
  if(booth.chilled){
    const min=Math.min(item.available,capacity),{x,y,z,row}=chilledSlot(k,min);
    const u=Math.min(booth.w/2-.1,x+.217);
    return {point:booth.spot((k-1.5)*1.17,1.62),stance:booth.spot(u,1.064),back:booth.spot(u,1.42),
      depth:z,aim:{...booth.spot(x,z),y:y+.155},row,cell:k,min,sku:item.sku};
  }
  const copies=1+Math.floor((8-k)/list.length),kind=list[k][1];
  const [cols,rows]=sizes[kind]||[4,2];
  const min=Math.min(item.available,copies*rows*cols);
  const cell=k+((min-1)%copies)*list.length,row=Math.floor(cell/3);
  const rack=rackOrigin(booth.w,cell);
  const d=coordinates(kind,Math.floor((min-1)/copies),(booth.w-.3)/3-.08);
  const x=rack.x+d.x,z=rack.z+d.z;
  const u=Math.max(.256-booth.w/2,Math.min(booth.w/2-.256,x+.217));
  return {point:booth.spot(rack.x+.176,1.58),stance:booth.spot(u,1.415),back:booth.spot(u,1.723),depth:z,
    aim:{...booth.spot(x,z),y:rack.y+.098},row,cell,min,sku:item.sku};
}

// Fit each physical package into its slot once. Its origin is the same grip
// point at the shelf, in the customer's hand, in the basket and at the till.
function pack(model,step,depth,kind){
  const bounds=new Box3(),point=new Vector3();
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.geo)return;
    // Vertices give the true contact plane for tilted fruit and packaging.
    const pos=o.geo.attributes.position;
    for(let i=0;i<pos.count;i++)bounds.expandByPoint(point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
  });
  const size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
  const limit=kind in meats||['egg','meal','tofu','prawn','squid'].includes(kind)?.177:.154;
  const scale=Math.min(limit/size.x,(step-.011)/size.x,depth/size.z,.215/size.y);
  model.scale.setScalar(scale);
  model.position.copy(center).multiplyScalar(-scale);
  return size.multiplyScalar(scale);
}
export function stockBin(parent,id,index,width,products,slots,harvest,random){
  const list=layout[id],k=index%list.length;
  const [sku,kind]=list[k];
  const copies=1+Math.floor((8-k)/list.length);
  const [cols,rows]=sizes[kind]||[4,2];
  for(let n=0;n<cols*rows;n++){
    const min=1+Math.floor(index/list.length)+copies*n;
    const {x,z,step,depth}=coordinates(kind,n,width);
    const model=group(null);
    const extra=extraItem(sku);
    if(extra)packExtra(model,extra);
    else{unit(model,kind,step,k,harvest,random);labelPack(model,kind,step)}
    const size=pack(model,step,depth,kind);
    const bin=group(parent,x,.03+size.y/2,z,0,true);
    bin.add(model);bin.packLabel=model.packLabel;
    // These packs have identical geometry, orientation and finish within a
    // SKU. Loose produce and hand-held copies keep their own draw packets.
    if(['tin','egg','rice','tofu','meal'].includes(kind)){
      bin.repeatSku=sku;
      bin.rackPosition=bin.position.clone().add(parent.position);
    }
    // Light strips remain on the shelf when a package is taken away.
    bin.rackLight=['fish','meat','bean'].includes(id)?-1:1;
    bin.visible=(products.get(sku)?.available??0)>=min;
    slots.push({sku,min,bin,size});
  }
}

function unit(a,kind,w,k,harvest,random){
  const jitter=n=>(random()-.5)*n;
  function tray(w,d,color){
    box(a,0,.046,0,w,.08,d,color,.025);
    for(const s of [-1,1]){
      box(a,0,.094,s*(d/2-.011),w-.019,.022,.022,shade(color,12),.009);
      box(a,s*(w/2-.01),.094,0,.021,.022,d-.02,shade(color,7),.009);
    }
  }
  if(['tomato','orange','avocado','guava','carrot'].includes(kind)){
    const scale=kind==='carrot'?.93:Math.min(1.48,w*4.36);
    const f=group(a,0,kind==='carrot'?.147:kind==='avocado'?.179:.137*scale,0,jitter(.48));
    harvest.place(f,kind,scale+jitter(.143));
  }else if(kind==='enoki'){
    const bunch=group(a,0,.195,0,jitter(.072));
    bunch.rotation.x=-.32;
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      const h=.325+random()*.099,x=.027*i,z=(j-.5)*.056;
      tube(bunch,x,0,z,.012,.017,h,'#f6e5bb',6,0,0,-i*.06);
      ball(bunch,x*1.36,h*.5,z,.023,.018,.025,paper,6);
    }
    box(bunch,0,-.057,0,.153,.117,.129,'#faf4dd',.022);
    box(bunch,0,-.049,.061,.141,.079,.016,pine,.005);
    box(bunch,0,-.055,.071,.088,.009,.005,'#ffe095');
    for(const s of [-1,1]){
      ball(bunch,s*.01,-.033,.071,.01,.018,.004,'#def197',8,0,0,-s*.56);
      box(bunch,0,-.05+.047*s,.07,.139,.004,.003,'#eabb6e');
    }
    for(const y of [-.097,-.006])box(bunch,0,y,.068,.149,.007,.005,pine);
  }else if(kind==='greens'){
    ball(a,0,.153,0,.089,.165,.097,'#e8eeae',10,-.23);
    for(let i=-2;i<=2;i++)harvest.leaf(a,i*.019,.27,0,.071,.152,Math.PI+i*.58,-1.13+jitter(.3),i%2?'#359039':'#79b332');
  }else if(kind==='cuke'||kind==='potato'){
    const c=kind==='cuke';
    ball(a,0,.149,0,c?.096:.145,c?.099:.112,c?.28:.13,c?'#458a35':'#b1564e',10,.38,jitter(.2)).finish='produce';
    if(!c)for(let i=-1;i<=1;i++)ball(a,i*.061,.244,jitter(.076),.01,.005,.008,'#773838',6);
  }else if(kind==='pepper'||kind==='pumpkin'){
    const pumpkin=kind==='pumpkin',hue=pumpkin?'#f88b1f':['#ffba28','#e34429','#66a332'][Math.floor(random()*3)];
    const n=pumpkin?9:4;
    for(let i=0;i<n;i++){
      const theta=tau*i/n;
      const x=Math.cos(theta),z=Math.sin(theta);
      ball(a,.064*x,.164,.059*z,pumpkin?.1:.077,.135+jitter(.019),.073,
        shade(hue,Math.round(jitter(20))),12,.094*z,0,-.123*x).finish='produce';
      if(!pumpkin)ball(a,.038*x,.279,.04*z,.042,.01,.019,'#4a7b2d',7,0,-theta,-.24*x).finish='leaf';
    }
    tube(a,0,.293,0,.02,.046,.043,pumpkin?'#986d29':'#477528',8);
    tube(a,0,.331,.006,.016,.025,.066,pumpkin?'#856328':'#56903a',8,.27);
  }else if(kind==='broccoli'){
    tube(a,0,.14,0,.068,.052,.213,'#bad668',7);
    for(let i=0;i<6;i++){
      const r=i===5?0:.078;
      const x=r*Math.cos(i*1.257),y=i===5?.321:.243,z=r*.72*Math.sin(i*1.257);
      tube(a,x*.59,.189,z*.5,.022,.033,.138,'#a1cc5f',7,z*4,0,-x*5);
      ball(a,x,y,z,.085,.093,.08,'#367237',8).finish='leaf';
      for(let j=0;j<9;j++){
        const t=2.4*j,u=Math.sqrt(j/9),h=.092*Math.sqrt(1-u*u);
        ball(a,x+.075*u*Math.cos(t),y+h,z+.073*u*Math.sin(t),.033,.03,.032,
          ['#377a2e','#669b38','#519136'][(j+i)%3],6).finish='leaf';
      }
    }
  }else if(kind==='banana'){
    for(let j=0;j<4;j++){
      const f=group(a,0,.198+j*.021,(j-1.5)*.107,.22);
      hoop(f,0,0,0,.118,.055,'#ffcc2a',Math.PI*.91,0,0,3.21+jitter(.81));
      ball(f,.109,.013,0,.031,.04,.041,'#888326',6);
    }
  }else if(kind==='egg'){
    box(a,0,.064,0,w*.935,.093,.446,'#c39968',.027);
    for(let i=-2;i<=2;i++)for(const j of [-1,1])ball(a,i*w*.18,.153,j*.095,w*.084,.098,.076,i%2?'#f5dfb7':'#ecb77d',8);
  }else if(kind==='rice'){
    box(a,0,.287,0,w*.855,.55,.394,paper,.067,-.125);
    box(a,0,.304,.214,.253,.238,.019,'#c34928',.01);
    box(a,0,.259,.227,w*.51,.028,.009,'#eabb6e');
    for(const y of [.028,.544])box(a,0,y,.036,w*.803,.021,.38,'#bb743f',.009);
    for(let i=-2;i<=2;i++)ball(a,i*.026,.355-.011*Math.abs(i),.227,.011,.038,.009,'#ffe7a0',8,0,0,-i*.39);
    for(const s of [-1,1])box(a,0,.31+.07*s,.224,w*.62,.008,.011,paper);
  }else if(kind==='tin'){
    const color=[pine,'#c33d24','#438097','#844939','#b66736'][k];
    tube(a,0,.133,0,.146,.146,.245,color);
    for(const y of [.019,.255])tube(a,0,y,0,.151,.151,.019,'#ffda89',24).finish='metal';
    hoop(a,0,.267,0,.122,.006,'#c09d65',Math.PI*2,half).finish='metal';
    hoop(a,0,.274,.055,.037,.008,'#fff4d5',Math.PI*2,half).finish='metal';
    for(const h of [.041,.223])tube(a,0,h,0,.148,.148,.008,'#f1bd6f',24);
    tube(a,0,.146,0,.148,.148,.056,paper,24);
    for(let j=-4;j<=4;j++)box(a,j*.012,.146,.149-j*j*.0005,.003+(j%2===0?.004:0),.037,.003,'#45332b');
    for(const s of [-1,1])ball(a,.012*s,.081,.147,.013,.023,.005,'#ffc960',8,0,0,-.59*s);
  }else if(kind==='meal'){
    tray(.775,.53,paper);
    ball(a,0,.227,0,.258,.166,.216,'#d88b30',12);
    for(const i of [-1,1]){
      ball(a,i*.226,.221,.056,.112,.103,.187,'#ef9f36',13,.35,-i*.39).finish='produce';
      ball(a,i*.135,.265,-.158,.081,.071,.121,'#e89b37',11,-.26,i*.39);
      tube(a,i*.176,.301,-.181,.033,.047,.147,'#ffd481',8,.85,0,-i*.53);
      for(let j=0;j<4;j++)harvest.leaf(a,.21*i,.114,j*.068-.146,.033,.069,i*1.52,-.42+j*.12,j%2?'#78a748':'#4a8338');
    }
  }else if(kind==='tofu'){
    box(a,0,.085,0,.655,.114,.464,'#f3dcba',.041);
    box(a,0,.172,0,.626,.105,.446,'#fff1cb',.044);
    box(a,0,.151,0,.148,.166,.465,pine,.015);
    box(a,0,.235,0,.098,.003,.124,'#ffe49d');
  }else{
    tray(w*.949,.501,['prawn','squid','salmon'].includes(kind)?'#386579':'#572f29');
    // A paper weight label with a green seal and a small barcode.
    const tag=group(a,-w*.216,.222,.13,.11+jitter(.22));
    box(tag,0,0,0,w*.356,.009,.159,'#fff4d4');
    box(tag,0,.006,-.045,w*.356,.007,.05,pine);
    for(let j=-4;j<=4;j++)box(tag,j*w*.031,.007,.029,.003+(j%2===0?.004:0),.006,.053,'#35231a');
    if(kind==='squid'){
      ball(a,0,.156,-.061,.093,.083,.171,'#eadfcf',11);
      for(const s of [-1,1]){
        ball(a,.066*s,.15,-.169,.045,.021,.088,'#c9907c',9,0,-s*.4);
        ball(a,.044*s,.201,.087,.014,.012,.016,'#392b29');
      }
      for(let i=-2;i<=2;i++)tube(a,i*.03,.134,.151,.014,.006,.181,'#b97860',7,-half,i*.09);
    }else if(kind==='prawn'){
      for(const j of [-1,1]){
        const shrimp=group(a,0,.132,j*.113,j*1.34);
        for(let i=0;i<8;i++){
          const t=i*.34,r=.053-i*.003;
          ball(shrimp,.073*Math.sin(t),0,.114*Math.cos(t),r,r,r*1.21,i%2?'#c57450':'#f0996f',7,0,half-t);
        }
        ball(shrimp,-.018,.032,.113,.011,.012,.011,'#261e22',6);
      }
    }else if(kind==='drumstick'||kind==='wings'){
      for(const i of [-1,1]){
        ball(a,i*.062,.142,-.032,.071,.071,.131,meats[kind],8,0,.12*i);
        tube(a,i*.066,.136,.107,.029,.046,.151,paper,7,half);
      }
    }else{
      box(a,0,.129,0,w*.841,.102,.456,meats[kind],.041);
      const n=kind==='ground'?6:kind==='belly'||kind==='salmon'?3:kind==='chicken'?0:1;
      for(let i=-n;i<=n;i++)for(const s of [-1,1]){
        const z=i*.165/(n||1)+jitter(.009);
        const line=kind==='ribs'?.054:kind==='belly'?.024:kind==='salmon'?.009:.012;
        box(a,s*w*.173,.181,z,w*.361,.006,line,kind==='ground'?'#f99d8a':'#ffdec9',0,0,s*.233+jitter(.127));
      }
    }
  }
}
