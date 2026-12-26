import {cabinets,capacity} from './chilled3.js?v=20261226-aisle12';
// Additional stock belongs to the practice supermarket only.
import {ball,box,plane,tube,half,shade} from './mesh3.js?v=20261226-aisle12';
import {label} from './storeEnvironment3.js?v=20261226-aisle12';
const sections={
  fruit:['Trái cây',[
    ['TAO-DO','Táo đỏ giòn','túi 1 kg',59000,'apple','bd3037'],
    ['LE-NAU','Lê nâu','túi 1 kg',65000,'pear','d69c47'],
    ['XOAI-CAT','Xoài cát Hòa Lộc','kg',72000,'mango','f7b934'],
    ['NHO-DEN','Nho đen không hạt','hộp 500 g',89000,'grape','533752'],
    ['DUA-HAU','Dưa hấu ruột đỏ','quả 2 kg',42000,'melon','257348']]],
  meat:['Thịt tươi',[
    ['THAN-HEO','Thăn heo phi lê','khay 400 g',63000,'tray','cf7771']]],
  fish:['Hải sản tươi',[
    ['CA-THU','Cá thu cắt khoanh','khay 400 g',99000,'fillet','b9a191'],
    ['CA-NGU','Cá ngừ đại dương','khay 300 g',83000,'fillet','ac4751'],
    ['CA-BASA','Cá basa phi lê','khay 500 g',58000,'fillet','f4d8b6'],
    ['SO-DIEP','Cồi sò điệp','khay 250 g',105000,'shell','ffe6b2'],
    ['BACH-TUOC','Bạch tuộc làm sạch','khay 400 g',96000,'shell','a05d69'],
    ['TOM-THE','Tôm thẻ bóc nõn','khay 300 g',92000,'shell','ee9768']]],
  grain:['Trứng & ngũ cốc',[
    ['GAO-LUT','Gạo lứt đỏ','túi 1 kg',45000,'pouch','9d4134'],
    ['YEN-MACH','Yến mạch cán dẹt','hộp 500 g',67000,'box','94502c'],
    ['NGU-COC','Ngũ cốc hạt rang','hộp 400 g',78000,'box','234d72'],
    ['MI-Y','Mì Ý sợi tròn','hộp 500 g',39000,'box','b24127'],
    ['NUI-XOAN','Nui xoắn','gói 400 g',27000,'pouch','d48b23'],
    ['BUN-GAO','Bún gạo khô','gói 500 g',31000,'pouch','348073'],
    ['BOT-MI','Bột mì đa dụng','túi 1 kg',29000,'pouch','3e7194']]],
  bean:['Đậu & chế phẩm',[
    ['SUA-DAU','Sữa đậu nành','chai 330 ml',16000,'bottle','689454'],
    ['SUA-HAT','Sữa hạnh nhân','hộp 1 lít',68000,'box','658699'],
    ['SUA-NGO','Sữa ngô','chai 330 ml',19000,'bottle','d3a228'],
    ['TAU-HU-KY','Tàu hũ ky','gói 200 g',25000,'pouch','bd8033'],
    ['DAU-XANH','Đậu xanh tách vỏ','túi 500 g',32000,'pouch','82a64c'],
    ['DAU-DEN','Đậu đen xanh lòng','túi 500 g',35000,'pouch','433b61'],
    ['DAU-DO','Đậu đỏ','túi 500 g',34000,'pouch','9c3730'],
    ['DAU-GA','Đậu gà','túi 500 g',49000,'pouch','af8049']]],
  tin:['Thịt hộp & chế biến',[
    ['CA-MOI-HOP','Cá mòi sốt cà','hộp 155 g',21000,'can','ae3623'],
    ['CA-NGU-HOP','Cá ngừ ngâm dầu','hộp 185 g',39000,'can','245b94'],
    ['BAP-HOP','Ngô ngọt đóng hộp','hộp 400 g',29000,'can','46823e'],
    ['DAU-HOP','Đậu Hà Lan hộp','hộp 400 g',33000,'can','1c7265']]],
  meal:['Món chín',[
    ['COM-RANG','Cơm rang thập cẩm','phần 350 g',42000,'tray','e4a03b'],
    ['CHA-GIO','Chả giò chiên','khay 6 cuốn',45000,'roll','ce762e'],
    ['XOI-GAC','Xôi gấc','hộp 250 g',22000,'tray','c14d26'],
    ['THIT-KHO','Thịt kho trứng','phần 400 g',75000,'tray','994436'],
    ['CA-KHO','Cá kho tộ','phần 300 g',59000,'tray','aa5624'],
    ['BUN-BO','Bún bò Huế','phần 500 g',49000,'tray','ce6232'],
    ['BANH-CUON','Bánh cuốn nhân thịt','phần 300 g',35000,'roll','f3dfc8'],
    ['SALAD','Salad rau củ','hộp 200 g',32000,'shell','649840']]]
};
export const range=Object.entries(sections).flatMap(([id,[category,rows]])=>
  rows.map(([sku,name,unit,price,kind,color])=>({id,sku,name,unit,price,category,kind,color:'#'+color,available:6})));
for(const {id,name:category,rows} of cabinets){
  for(const [sku,name,unit,price,kind,color] of rows)
    range.push({id,sku,name,unit,price,category,kind,color:'#'+color,available:capacity,chilled:true});
}
const bySku=new Map(range.map(p=>[p.sku,p]));
export const extraItem=sku=>bySku.get(sku);
const art=new Map();
export function productPhoto(sku){
  const p=extraItem(sku);
  if(!p)return new URL('../food/'+sku.toLowerCase()+'.webp',import.meta.url).href;
  if(art.has(sku))return art.get(sku);
  // Thumbnail and shelf both use the same local product palette.
  const {color,kind,name}=p;
  const food=p.id==='fruit',tray=['fillet','tray','shell','roll'].includes(kind);
  const drink=kind==='can'?
    '<rect x="85" y="48" width="110" height="182" rx="16" fill="url(#paint)"/><ellipse cx="140" cy="49" rx="49" ry="7" fill="#bbc9c8"/><ellipse cx="140" cy="48" rx="13" ry="4" fill="none" stroke="#6d8388" stroke-width="3"/><path d="M95 226h90" stroke="#c5d0d4" stroke-width="6"/>':
    kind==='bottle'?'<path d="M119 41h42v24q0 7 16 19t9 33v99q0 14-16 14h-60q-16 0-16-14v-99q-7-21 9-33t16-19Z" fill="url(#paint)"/><rect x="115" y="30" width="50" height="19" rx="4" fill="#1a574c"/><path d="M106 100v106" stroke="#ffffff" stroke-opacity=".3" stroke-width="5"/>':
    '<path d="M80 72l23-32h80l18 32v157H80Z" fill="url(#paint)"/><path d="M80 72l23-32h80l18 32" fill="#fff" opacity=".65"/>';
  const shape=p.chilled?drink+'<rect x="95" y="121" width="90" height="55" rx="6" fill="#fff9df"/><text x="140" y="145" fill="#13504b" font-size="15">'+p.category.toUpperCase()+'</text><text x="140" y="165" font-size="12" fill="#285456">'+p.unit+'</text>':food?
    '<ellipse cx="140" cy="147" rx="87" ry="77" fill="url(#paint)"/><path d="M143 84Q151 31 201 44Q183 86 143 84" fill="#407840"/><path d="M143 79L128 49" stroke="#54382a" stroke-width="8"/>':
    tray?'<rect x="23" y="68" width="234" height="145" rx="28" fill="#214e4c"/>'+Array.from({length:6},(_,i)=>'<rect x="'+(38+i%3*70)+'" y="'+(82+58*Math.floor(i/3))+'" width="63" height="52" rx="20" fill="url(#paint)"/>').join(''):
    '<rect x="69" y="52" width="142" height="180" rx="15" fill="url(#paint)"/><rect x="69" y="103" width="142" height="64" fill="#fff5da"/><path d="M83 62H197M83 221H197" stroke="#efc674" stroke-width="6"/><text x="140" y="145" font-size="24" fill="#164535">TƯƠI</text>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" text-anchor="middle" font-family="sans-serif" font-weight="bold"><defs><linearGradient id="paint" x2=".9" y2=".6"><stop stop-color="'+shade(color,58)+'"/><stop offset=".6" stop-color="'+color+'"/><stop offset="1" stop-color="'+shade(color,-38)+'"/></linearGradient></defs><rect width="280" height="280" fill="#fbf2dc"/><circle cx="140" cy="136" r="125" fill="'+color+'" opacity=".1"/><ellipse cx="140" cy="229" rx="87" ry="10" fill="#513720" opacity=".15"/>'+shape+'<text x="140" y="261" font-size="16" fill="#183e37">'+name+'</text></svg>';
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  art.set(sku,url);return url;
}

export function packExtra(g,p){
  const {kind,color:c,id}=p;
  if(id==='fruit'){
    if(kind==='grape'){
      for(let j=0;j<4;j++)for(let k=0;k<=j;k++)
        ball(g,(k-j/2)*.058,.052+j*.052,k%2?.029:-.014,.041,.043,.042,shade(c,4*k),8).finish='produce';
    }else{
      const pear=kind==='pear',melon=kind==='melon',mango=kind==='mango';
      ball(g,0,.121,0,melon?.15:.111,pear?.116:.125,.115,c,14,0,0,mango?-.39:0).finish='produce';
      if(pear)ball(g,0,.212,0,.071,.076,.068,c,12);
      if(melon)for(let i=-2;i<=2;i++)
        ball(g,i*.041,.121,.01,.01,.125-.004*i*i,.109-.004*i*i,'#8da93d',10);
    }
    const h=kind==='pear'?.29:kind==='grape'?.244:.247;
    tube(g,0,h,0,.008,.012,.06,'#724327',6);
    ball(g,.037,h+.018,0,.055,.015,.022,'#4d832c',8,0,0,.39).finish='leaf';
    return;
  }
  const tint=id==='fish'?'#2b6776':id==='meal'?'#2c6653':c;
  const tag=label(p.name,tint,p.unit.toUpperCase());
  g.packLabel=tag;
  if(kind==='bottle'||kind==='can'){
    const tall=kind==='bottle',r=tall?.086:.126;
    tube(g,0,.126,0,r,r,.25,c,16);
    if(tall){
      tube(g,0,.276,0,.045,r,.052,c,16);
      tube(g,0,.323,0,.046,.046,.046,'#f7eacf',12);
    }else for(const y of [.009,.253])tube(g,0,y,0,r+.004,r+.004,.013,'#c3c6be',16).finish='metal';
    plane(g,0,.13,r+.001,r*1.5,.106,tag);
  }else if(kind==='box'||kind==='pouch'){
    const soft=kind==='pouch';
    box(g,0,.167,0,.221,.334,.149,c,soft?.037:.006);
    for(const y of [.018,.312])box(g,0,y,0,.23,.021,.151,'#f1d299');
    plane(g,0,.18,.076,.216,.133,tag);
  }else{
    box(g,0,.042,0,.41,.084,.343,tint,.016);
    for(const s of [-1,1])for(let i=-1;i<=1;i++){
      const x=i*.118,z=s*.075;
      if(kind==='roll')tube(g,x,.132,z,.042,.042,.134,c,8,half);
      else ball(g,x,.107,z,.062,kind==='shell'?.062:.045,.071,shade(c,12*i*s),8).finish='produce';
      if(id==='meal')ball(g,x+.024,.151,z,.019,.012,.019,i?'#87aa4f':'#e08c31',6);
    }
    plane(g,0,.046,.173,.227,.079,tag);
  }
}
