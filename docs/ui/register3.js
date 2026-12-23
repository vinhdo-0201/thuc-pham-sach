// The register occupies the front metre. Keep the side aisles and the
// standing space between the worktop and the back bar clear of props.
import {group,box,tube,ball,hoop,image,plane,seeded,shade} from './mesh3.js?v=20261223-inspect1';
const dark='#183831',paper='#ffefc9',gold='#d4aa63',black='#21282b';
const brass=o=>o.finish='metal';
function badge(c,x,y,r,color){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;
  for(const s of [-1,1]){
    c.scale(s,1);
    c.beginPath();c.moveTo(0,.57);
    c.bezierCurveTo(-.68,.55,-.92,.22,-1,-.53);
    c.bezierCurveTo(-.41,-.49,-.02,-.13,0,.57);c.fill();
    c.scale(s,1);
  }
  c.restore();
}
function panel(g,x,y,z,w,h,pic){
  const a=plane(g,x,y,z,w,h,pic);
  a.tone=[.96,.91,.8];return a;
}
function display(g){
  const pos=group(g,-.565,.946,.231,.097);
  box(pos,0,.026,0,.527,.049,.289,black,.017);
  box(pos,0,.138,-.039,.087,.254,.078,'#374243',.014);
  box(pos,0,.262,0,.566,.342,.062,black,.023,-.146);
  const glass=image(768,440,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,'#215645');grad.addColorStop(1,'#0d2828');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.textAlign='center';badge(c,w/2,104,44,'#e6c07e');
    c.fillStyle=paper;c.font='bold 69px Georgia,serif';c.fillText('Thực phẩm sạch',384,236,680);
    c.fillStyle='#d4e6cc';c.font='500 31px Arial';c.fillText('Kính chào quý khách',384,306);
    c.fillStyle='#e6c07e';c.fillRect(334,356,100,3);
    c.fillStyle='#f7ffff0a';c.beginPath();c.moveTo(0,0);c.lineTo(350,0);c.lineTo(124,440);c.lineTo(0,440);c.fill();
  });
  panel(pos,0,.267,.032,.523,.296,glass).rotation.x=-.146;
  const led=ball(pos,.228,.112,.011,.006,.004,.003,'#b6ec78');led.unlit=true;
  box(pos,.028,.267,-.041,.494,.28,.012,'#223d36',.005,-.146);
  // A sloping keypad, a flush scan bed and a thermal printer.
  const pad=group(g,-.406,.947,.04,-.1);
  box(pad,0,.031,0,.203,.058,.169,'#31383a',.018,.19);
  for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++)
    box(pad,i*.034,.066-j*.007,.036*j,.027,.009,.027,i===2&&j===1?'#7adc9b':'#c7ccbe',.003,.19);
  box(g,0,.945,.318,.511,.009,.332,'#a5a595',.004);
  box(g,0,.951,.318,.45,.009,.272,'#18242b',.004);
  box(g,0,.957,.318,.388,.002,.006,'#f44f48').unlit=true;
  const till=group(g,.468,.943,.196,-.086);
  box(till,0,.077,0,.22,.156,.249,black,.022);
  box(till,0,.153,.018,.174,.016,.022,'#0e1e21');
  box(till,0,.196,.009,.126,.092,.004,'#f8eed7',0,-.26);
  for(let i=0;i<4;i++)box(till,-.011,.227-i*.011,.005+i*.003,i%2?.078:.095,.002,.002,'#85786c',0,-.26);
  ball(till,.061,.108,.126,.007,.007,.004,'#89d894').unlit=true;
}
function shoppingBag(g,x,z,yaw,grain){
  const bag=group(g,x,.944,z,yaw);
  box(bag,0,.222,0,.349,.441,.274,'#cd9254',.009).pic=grain;
  for(const side of [-1,1]){
    hoop(bag,0,.44,.084*side,.091,.009,'#9e6332',Math.PI);
    box(bag,side*.171,.225,0,.014,.448,.263,'#b0753c');
    box(bag,0,.432,side*.137,.35,.037,.008,'#db9d59');
  }
  box(bag,0,.442,0,.318,.009,.245,'#6a3b1c');
  const logo=image(384,320,(c,w,h)=>{
    c.fillStyle='#dca55e';c.fillRect(0,0,w,h);badge(c,192,120,83,dark);
    c.fillStyle=dark;c.textAlign='center';c.font='bold 44px Georgia,serif';c.fillText('Thực phẩm sạch',192,249,335);
  });
  panel(bag,0,.227,.14,.22,.183,logo);
  for(let i=-2;i<=2;i++)ball(bag,i*.053,.469,.012,.054,.108+i*.01,.046,i%2?'#607e28':'#a0b643',11,-.46,0,-i*.23);
  ball(bag,.029,.469,.072,.077,.078,.07,'#df6121',15).finish='produce';
}
function backBar(g,grain,slat){
  const rand=seeded();
  box(g,0,1.426,-1.529,4.49,2.85,.139,'#694125',.027).pic=grain;
  for(let i=-25;i<=25;i++){
    box(g,i*.087,1.33,-1.435,.078,2.626,.054,shade('#96613c',Math.round(rand()*24)),.006).pic=grain;
  }
  box(g,0,1.44,-1.379,1.221,2.48,.049,dark,.023);
  for(const s of [-1,1])brass(box(g,.59*s,1.49,-1.347,.013,2.291,.013,gold));
  const logo=image(768,370,(c,w,h)=>{
    c.fillStyle=dark;c.fillRect(0,0,w,h);badge(c,w/2,81,78,'#f2cb83');
    c.textAlign='center';c.fillStyle=paper;c.font='bold 88px Georgia,serif';
    c.fillText('Thực phẩm sạch',w/2,258,690);
    c.fillStyle=gold;c.fillRect(258,314,252,4);
  });
  panel(g,0,2.161,-1.343,1.03,.496,logo);
  const jars=['#913d1e','#405330','#a75814','#8f5c2d'];
  const stickers=['Mật ong','Ô liu','Cam','Hạt điều'].map((s,i)=>image(192,180,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h);badge(c,w/2,52,42,jars[i]);
    c.fillStyle=dark;c.textAlign='center';c.font='bold 41px Georgia';c.fillText(s,w/2,138,162);
  }));
  for(const side of [-1,1]){
    const shelf=group(g,side*1.397,0,-1.299);
    for(const x of [-.762,.762])box(shelf,x,1.35,0,.052,2.679,.281,'#603d2d').pic=grain;
    box(shelf,0,.432,0,1.52,.865,.283,'#5f4935').pic=slat;
    for(let row=0;row<4;row++){
      const y=.884+row*.478;
      box(shelf,0,y,0,1.531,.044,.286,'#995628',.011).pic=slat;
      brass(box(shelf,0,y,.145,1.511,.012,.007,gold));
      box(shelf,0,y-.023,.108,1.426,.012,.028,'#ffdf98').unlit=true;
      if(row===3)continue;
      for(let i=-4;i<=4;i++){
        const k=(row+(side>0?1:0)+Math.floor((i+4)/3))%4;
        const jar=group(shelf,i*.159,y+.024,rand()*.042,-.12+rand()*.24);
        const h=[.166,.259,.199,.22][k];
        tube(jar,0,h/2,0,.069,.072,h,jars[k],16);
        tube(jar,0,h+.016,0,k===1?.027:.062,.069,.034,jars[k],16);
        if(k===1)tube(jar,0,h+.064,0,.024,.027,.068,'#2a402c',12);
        brass(tube(jar,0,h+(k===1?.107:.045),0,k===1?.028:.068,k===1?.029:.069,.027,gold,16));
        tube(jar,0,h*.48,0,.071,.072,.104,paper,16);
        panel(jar,0,h*.48,.073,.091,.093,stickers[k]);
      }
    }
    for(let j=0;j<3;j++){
      const p=group(shelf,side*(.07+j*.221),2.367,0);
      tube(p,0,.081,0,.102,.069,.157,j===1?paper:'#b05e34',16);
      for(let i=0;i<8;i++){
        const leaf=group(p,0,.153,0,i*2.4);
        ball(leaf,0,.058,.068,.032,.125,.023,i%2?'#6a973e':'#3d7639',8,.19+rand()*1.6);
      }
    }
  }
}
export function fitRegister(g,grain,slat,plant){
  backBar(g,grain,slat);
  display(g);
  shoppingBag(g,.895,.258,.094,grain);
  shoppingBag(g,1.395,.367,-.174,grain);
  plant(g,-1.59,.941,.289,.916);
  for(const s of [-1,1]){
    brass(box(g,1.99*s,.434,.972,.017,.517,.021,gold));
    box(g,1.707*s,.427,.969,.475,.416,.021,dark,.01);
    for(let j=-2;j<=2;j++)brass(box(g,1.707*s+j*.074,.427,.985,.019,.349,.017,gold));
  }
}
