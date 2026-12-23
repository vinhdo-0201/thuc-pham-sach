// An item here represents one sale unit (one tray, bag, carton, bunch, etc.).
// Index the model by SKU, never by the order of rows in the catalogue.
import {ball,box,group,hoop,tube,half} from './mesh3.js?v=20261223-inspect1';

const layout={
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
const sizes={
  tomato:[6,2],carrot:[7,2],greens:[5,2],broccoli:[4,2],pepper:[5,2],pumpkin:[3,2],
  cuke:[6,1],enoki:[6,2],potato:[4,2],orange:[5,1],avocado:[6,1],guava:[4,1],banana:[4,1],
  rice:[3,1],egg:[2,1],meal:[1,1],tofu:[1,1],tin:[3,2],prawn:[3,1],squid:[3,1],salmon:[3,1]
};
const meats={salmon:'#ff8c5d',steak:'#af2c33',belly:'#e47b68',pork:'#dc6460',chicken:'#fcbd86',
  ground:'#ce5c4f',ribs:'#da7165',drumstick:'#f6b77f',wings:'#ffc48a'};
const paper='#ffefd7',pine='#16624d';
export const shelfProducts=id=>layout[id].map(([sku])=>sku);

// Walk to the column from which the next pack will actually disappear.
export function pickupSpot(booth,item){
  const list=layout[booth.id],k=list.findIndex(([sku])=>item.sku===sku);
  if(k<0||item.available<1)return null;
  const copies=1+Math.floor((8-k)/list.length);
  const [cols,rows]=sizes[list[k][1]]||[4,2];
  const last=Math.min(item.available,copies*rows*cols)-1;
  const cell=k+(last%copies)*list.length;
  const u=(cell%3-1)*(booth.w-.3)/3,row=Math.floor(cell/3);
  return {point:booth.spot(u+.176,1.58),aim:booth.spot(u,.74-row*.63),row,cell};
}

// Spread stock across bins of the same SKU from front to back. Reserve beyond
// the visible rack's capacity is still counted on the price card.
export function stockBin(parent,id,index,width,products,slots,harvest,random){
  const list=layout[id],k=index%list.length;
  const [sku,kind]=list[k];
  const copies=1+Math.floor((8-k)/list.length);
  const [cols,rows]=sizes[kind]||[4,2];
  const step=width/cols;
  for(let n=0;n<cols*rows;n++){
    const min=1+Math.floor(index/list.length)+copies*n;
    // Fill the middle before the edges, lower layer before upper layer.
    const col=n%cols,layer=Math.floor(n/cols);
    const x=(Math.floor(cols/2)+(col%2?-(col+1)/2:col/2)-(cols-1)*.5)*step;
    const stacked=kind==='tin'||kind==='carrot'||kind in meats;
    const z=stacked?0:((rows-1)*.5-layer)*.26;
    const lift=kind==='tin'?.265:kind==='carrot'?.108:.16;
    const bin=group(parent,x,.048+(stacked?layer*lift:0),z,0,true);
    bin.visible=(products.get(sku)?.available??0)>=min;
    slots.push({sku,min,bin});
    unit(bin,kind,step,k,harvest,random);
  }
}

function unit(a,kind,w,k,harvest,random){
  const jitter=n=>(random()-.5)*n;
  if(['tomato','orange','avocado','guava','carrot'].includes(kind)){
    const scale=kind==='carrot'?.93:Math.min(1.48,w*4.36);
    const f=group(a,0,kind==='carrot'?.147:kind==='avocado'?.179:.137*scale,0,jitter(.15));
    harvest.place(f,kind,scale+jitter(.069));
  }else if(kind==='enoki'){
    const bunch=group(a,0,.195,0,jitter(.1));
    bunch.rotation.x=-.32;
    for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      const h=.34+random()*.082,x=.027*i,z=(j-.5)*.056;
      tube(bunch,x,0,z,.012,.017,h,'#f6e5bb',6,0,0,-i*.06);
      ball(bunch,x*1.36,h*.5,z,.023,.018,.025,paper,6);
    }
    box(bunch,0,-.057,0,.153,.117,.129,'#faf4dd',.022);
    box(bunch,0,-.049,.061,.141,.079,.016,pine,.005);
    box(bunch,0,-.047,.071,.088,.012,.005,'#ffe095');
  }else if(kind==='greens'){
    ball(a,0,.153,0,.089,.165,.097,'#e8eeae',10,-.23);
    for(let i=-2;i<=2;i++)harvest.leaf(a,i*.019,.27,0,.071,.152,Math.PI+i*.58,-1.13+jitter(.3),i%2?'#359039':'#79b332');
  }else if(kind==='cuke'||kind==='potato'){
    const c=kind==='cuke';
    ball(a,0,.149,0,c?.096:.145,c?.099:.112,c?.28:.13,c?'#458a35':'#b1564e',10,.38,jitter(.2)).finish='produce';
    if(!c)for(let i=-1;i<=1;i++)ball(a,i*.061,.244,jitter(.076),.01,.005,.008,'#773838',6);
  }else if(kind==='pepper'||kind==='pumpkin'){
    const pumpkin=kind==='pumpkin',hue=pumpkin?'#f88b1f':['#ffba28','#e34429','#66a332'][Math.floor(random()*3)];
    for(let i=0;i<5;i++)ball(a,.065*Math.cos(i*1.257),.164,.058*Math.sin(i*1.257),pumpkin?.096:.061,.139,.068,hue,7);
    tube(a,0,.313,0,.017,.027,.079,pumpkin?'#836523':'#447328',6,.23);
  }else if(kind==='broccoli'){
    tube(a,0,.14,0,.068,.052,.213,'#bad668',7);
    for(let i=0;i<6;i++){
      const r=i===5?0:.078;
      ball(a,r*Math.cos(i*1.257),i===5?.321:.243,r*.72*Math.sin(i*1.257),.085,.099,.08,
        ['#468932','#367237','#70a539'][i%3],7);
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
    box(a,0,.301,.227,.167,.04,.009,'#eabb6e');
  }else if(kind==='tin'){
    const color=[pine,'#c33d24','#438097','#844939','#b66736'][k];
    tube(a,0,.133,0,.146,.146,.245,color);
    for(const y of [.019,.255])tube(a,0,y,0,.151,.151,.019,'#ffda89');
    tube(a,0,.146,0,.148,.148,.053,paper);
  }else if(kind==='meal'){
    box(a,0,.071,0,.775,.082,.53,paper,.045);
    ball(a,0,.227,0,.258,.166,.216,'#d88b30',12);
    for(const i of [-1,1])ball(a,i*.226,.221,.056,.112,.103,.187,'#f3a534',8,.35,-i*.39);
  }else if(kind==='tofu'){
    box(a,0,.085,0,.655,.114,.464,'#f3dcba',.041);
    box(a,0,.172,0,.626,.105,.446,'#fff1cb',.044);
    box(a,0,.151,0,.148,.166,.465,pine,.015);
    box(a,0,.235,0,.098,.003,.124,'#ffe49d');
  }else{
    box(a,0,.046,0,w*.949,.081,.501,'#f6e8d8',.021);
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
      const n=kind==='ground'?6:kind==='belly'?3:kind==='chicken'?0:1;
      for(let i=-n;i<=n;i++)box(a,0,.182,i*.165/(n||1),w*.68,.009,n===6?.009:kind==='ribs'?.059:.021,
        kind==='ground'?'#f99d8a':'#ffdec9',0,0,.23);
    }
  }
}
