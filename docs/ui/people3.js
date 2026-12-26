// Articulated adults. The local frame of each limb starts at its joint, in metres.
import {jerseyCanvas,projectKit} from './jersey3.js?v=20261226-aisle12';
import {posture,supportBasket,shopPose,cashierPose} from './shopping3.js?v=20261226-aisle12';
import {behaviour,placeFeet,followLoad,smooth,ground} from './life3.js?v=20261226-aisle12';
import {Quaternion,BufferGeometry,Float32BufferAttribute,Vector3,CatmullRomCurve3,TubeGeometry} from './lib/three.core.min.js';
import {parts} from './lib/portrait.js';
import {mobile,group,shape,box,ball,tube,hoop,shade,tau,half} from './mesh3.js?v=20261226-aisle12';
const PI=Math.PI,cream='#fff2d6',seam='#eacb94',brass='#dda759',ink='#2b2221';
const models=new Map();
function geometry(p,index,colors){
  const mesh=new BufferGeometry();
  mesh.setAttribute('position',new Float32BufferAttribute(p,3));
  mesh.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2));
  if(colors)mesh.setAttribute('color',new Float32BufferAttribute(colors,3));
  mesh.setIndex(index);mesh.computeVertexNormals();return mesh;
}
function asset(name,side=1,grip=false){
  const id=name+side+grip;
  if(models.has(id))return models.get(id);
  const {p,q,t}=parts[name];
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const xyz=new Int16Array(bytes(p).buffer),ix=new Uint16Array(bytes(q).buffer);
  const points=[],faces=[];
  for(let i=0;i<xyz.length;i+=3){
    let x=xyz[i]/1e5,y=xyz[i+1]/1e5,z=xyz[i+2]/1e5;
    if(name==='hand'&&y<-.071){
      const r=grip==='cupped'?.066:grip==='soft'?.115:grip?.038:.23,a=(-y-.071)/r;
      y=-.071-(r+x)*Math.sin(a);x=-r+(r+x)*Math.cos(a);
    }
    if(name!=='hand'){
      // Fold the open lower edge of the scan inside the neck so it cannot
      // protrude through the collar when the head turns or nods.
      const nape=smooth((-y-.077)/.055)*smooth((.072-z)/.054);
      x*=1-.7*nape;z+=(-.031-z)*nape*.76;
      const lip=smooth((z-.073)/.02)*smooth((.051-Math.abs(x))/.025)*smooth((.031-Math.abs(y+.073))/.014);
      x*=1-.074*lip;
      y-=(y+.073)*lip*.18;
    }
    points.push(x*side,y,z);
  }
  for(let j=0;j<ix.length;j+=4){
    const a=ix[j],b=ix[j+1],c=ix[j+2],d=ix[j+3];
    if(side===1)faces.push(a,b,c,a,c,d);else faces.push(a,c,b,a,d,c);
  }
  const tones=Float32Array.from(bytes(t),x=>x/255);
  if(name!=='hand'){
    // Warm malar areas and cooler temples, evaluated once in bind space.
    for(let j=0;j<points.length;j+=3){
      const x=Math.abs(points[j]),y=points[j+1],z=points[j+2];
      const cheek=Math.exp(-(((x-.043)/.022)**2+((y+.028)/.017)**2))*smooth(z/.065);
      const ear=smooth((x-.064)/.014);
      const lip=smooth((z-.078)/.013)*smooth((.042-x)/.015)*smooth((.023-Math.abs(y+.073))/.009)
        *smooth((tones[j]-tones[j+1]-.31)/.13);
      tones[j]*=1+.009*cheek-.021*lip;
      tones[j+1]*=1+.024*cheek-.056*ear+.181*lip;
      tones[j+2]*=1+.015*cheek+.069*lip;
    }
  }
  const geo=geometry(points,faces,tones);
  if(name!=='hand'){
    // The scans have vertex colour but no texture. Reserve U for the
    // lower jaw blend weight, outside the range used by mapped surfaces.
    for(let j=0;j<points.length;j+=3){
      const w=smooth((-points[j+1]-.067)/.016)*smooth((points[j+2]-.01)/.07);
      geo.attributes.uv.setX(j/3,1+w);
    }
  }
  models.set(id,geo);return geo;
}
function stroke(g,pts,r,c,n=12,k=6){
  if(mobile){n=Math.min(n,4);k=Math.min(k,3)}
  const curve=new CatmullRomCurve3(pts.map(p=>new Vector3(...p)));
  const geo=new TubeGeometry(curve,n,r,k,false);
  return shape(g,geo,0,0,0,1,1,1,c);
}
function surface(g,rows,n,fn,c){
  const p=[],ix=[];
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    p.push(...fn(j,i*tau/n,i));
    if(j){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
      ix.push(a,a+n,b,b,a+n,b+n);
    }
  }
  return shape(g,geometry(p,ix),0,0,0,1,1,1,c);
}
// Shaped panels of fabric follow an elliptical cross section. The fourth
// and fifth measurements shift the panel forward and sideways at each seam.
function cut(g,pattern,tint,ripple=.018,n=18){
  if(mobile)n=Math.min(n,12);
  return surface(g,pattern.length,n,(j,a)=>{
    const [y,w,d,z=0,x=0]=pattern[j];
    const f=1+ripple*(Math.sin(a*5+j*.36)+.48*Math.cos(a*8-j*.72));
    return [x+Math.sin(a)*w*f,y+Math.cos(a*3+j)*ripple*.15,z+Math.cos(a)*d*f];
  },tint);
}
function hair(g,woman,style,c){
  const locks=group(g);
  locks.finish='hair';g=locks;
  const long=style==='long',short=!woman;
  const scalp=group(g,0,.006,-.006);
  const point=(t,a,extra=0)=>{
    const front=Math.cos(a);
    const end=.082+.399*front+.036*Math.sin(3*a+.82)+.018*Math.sin(11*a)+.033*Math.sin(5*a);
    const phi=half-(half-end)*t,amp=1+.016*Math.sin(18*a+t*2)+extra;
    return [Math.sin(a)*.089*Math.cos(phi)*amp,Math.sin(phi)*.125*amp,
      Math.cos(a)*(.128-.006*Math.cos(a))*Math.cos(phi)*amp];
  };
  const rings=mobile?8:20;
  surface(scalp,rings+1,mobile?24:68,(i,a)=>point(i/rings,a),c);
  for(let i=0;i<45;i+=mobile?5:1){
    const a=i*tau/45;
    stroke(scalp,[.13,.35,.56,.78,.995].map(t=>point(t,a+(1-t)*.47,.011)),.00072,shade(c,i%3?6:13),12,4);
  }
  for(const s of [-1,1]){
    // Swept temple hair grows along the scalp, with a soft sideburn in
    // front of each ear. Each strand has its own arch and shade.
    for(let j=0;j<11;j+=mobile?2:1){
      const v=j/10;
      stroke(g,[[s*(.039+.011*v),.092-.022*v,.046],[s*(.061+.005*v),.073-.036*v,.067-.009*v],
        [s*(.077+.004*v),.044-.021*v,.035],[s*.081,.026+.01*v,-.022],[s*.076,.02+.019*v,-.069]],
        .0051,shade(c,((7*j)%15)-6),12,5);
    }
    stroke(g,[[s*.071,.045,.051],[s*.075,.018,.038],[s*.077,-.007,.022],[s*.078,-.021,.016]],.0038,c,8);
    if(!short){
      const lock=group(g,s*.069,0,-.03);
      if(!long){lock.scale.set(.81,.69,1);lock.rotation.x=.31}
      cut(lock,[[.072,.012,.028],[.038,.025,.063],[-.024,.025,.067],[-.083,.023,.054,-.014],[-.13,.014,.047,-.02],[-.157,.002,.01,-.04]],c,.06,16);
      if(!long)ball(g,s*.076,-.05,.014,.005,.006,.005,brass,8);
    }
  }
  ball(g,0,.022,-.053,.092,.089,.081,shade(c,-2),18);
  for(let j=0;j<14;j+=mobile?2:1){
    const t=j/13;
    const arch=short?.006:0;
    stroke(g,[[-.032,.085+.025*t,.074-.027*t],[-.008,.07+.032*t+arch,.102-.022*t],
      [.031,.056+.036*t+arch,.101-.023*t],[.059,.043+.024*t,.077-.014*t],[.077,.023+.023*t,.012]],
      .0036,shade(c,j%5*3-5),15,5);
  }
  for(let i=0;i<8;i+=mobile?3:1){
    const dir=i<3?-1:1,k=i%5;
    stroke(g,[[-.021,.096,.071],[-.015+dir*.031,.075+.003*k,.091-.004*k],
      [dir*.061,.05-.002*k,.066+.002*k],[dir*.071,.023-.004*k,.036+.003*k],[dir*.073,-.006-.004*k,.019+.003*k]],
      .0007,shade(c,k*4),15,4);
  }
  if(short)cut(g,[[.047,.077,.067,-.05],[-.013,.076,.069,-.045],[-.052,.067,.061,-.047],[-.082,.052,.034,-.049],[-.093,.02,.013,-.052]],c,.034,32);
  if(short)return;
  ball(g,0,-.046,-.076,.083,.077,.058,c,16);
  if(style==='bun'){
    ball(g,0,.081,-.124,.061,.052,.048,c,16);
    for(let j=0;j<6;j++)hoop(g,0,.079,-.121,.043+j*.002,.005,shade(c,8+j),tau,.36*j,.17);
  }else if(long){
    // A separate flowing section can lag a head turn and settle against
    // the back while the customer leans over a basket.
    const flow=group(g,0,-.061,-.093,0,true);
    g.parent.flow=flow;
    const pattern=[[.068,.078,.039,.014],[.003,.091,.046,0],[-.066,.094,.04,-.008],
      [-.128,.099,.038,-.022],[-.183,.105,.042,-.037],[-.222,.089,.033,-.045],[-.254,.038,.019,-.037],[-.262,.003,.003,-.032]];
    cut(flow,pattern,c,.055,40);
    for(let j=0;j<36;j+=mobile?6:1){
      const theta=tau*j/36;
      const stripe=pattern.slice(0,-1).map(([y,w,d,z],i)=>{
        const a=theta+.13*Math.sin(i*.82+theta);
        const r=1.024+.058*Math.sin(5*a+i*.36);
        return [Math.sin(a)*w*r,y+(i===6?.017*Math.cos(j*2.2):0),z+Math.cos(a)*d*r];
      });
      stroke(flow,stripe,j%4?.00174:.0025,shade(c,(17*j)%27-7),14,4);
    }
    for(const s of [-1,1]){
      const jewel=group(g,s*.08,-.048,.013);
      hoop(jewel,0,0,0,.009,.00175,brass,tau,0,half).finish='metal';
      ball(jewel,0,-.012,0,.005,.006,.005,'#fff1d3',9);
    }
  }else{
    const tail=group(g,0,.048,-.126,0,true);
    g.parent.tail=tail;
    const tip=group(tail,0,-.139,-.045,0,true);
    g.parent.tip=tip;
    tube(tail,0,.012,0,.039,.035,.027,'#b87935',14,half);
    cut(tail,[[.038,.023,.023,-.016],[.016,.041,.046,-.037],[-.053,.042,.046,-.048],[-.127,.043,.042,-.057],[-.172,.031,.032,-.053]],c,.044,24);
    cut(tip,[[.036,.028,.027,-.012],[.004,.042,.041,-.013],[-.039,.043,.035,-.019],[-.095,.036,.032,-.033],[-.156,.029,.021,-.016],[-.201,.01,.01,.009],[-.21,.002,.003,.022]],c,.074,24);
    for(let i=0;i<24;i+=mobile?3:1){
      const a=i*tau/24,x=Math.sin(a),z=Math.cos(a),d=.01*Math.sin(5*i);
      const tint=shade(c,(i*17)%23-5);
      stroke(tail,[[.014*x,.027,-.028+.032*z],[.042*x,-.022,-.044+.045*z],[.044*x,-.091,-.053+.045*z],[.04*x,-.149,-.059+.04*z]],.0015,tint,9,4);
      stroke(tip,[[.037*x,.02,-.012+.033*z],[.045*x,-.034,-.016+.038*z],[.037*x+d,-.096,-.034+.031*z],[.029*x+d,-.164,-.015+.02*z],[.016*x+d,-.196+d*3,.008+.008*z]],.0018,tint,10,4);
    }
  }
}
// Spherical lids rotate over a full-size eyeball. Both left/right lids
// share their horizontal hinge, so a blink costs just two draw packets.
function eyelid(parent,x,r,upper,color){
  const points=[],faces=[],rim=[],n=18;
  for(let j=0;j<=5;j++)for(let i=0;i<=n;i++){
    const u=(i/n-.5)*2.66,edge=(upper?.375:-.28)*Math.cos(u);
    const v=edge+(upper?1:-1)*j*.21,rad=r*1.032;
    const p=[x+rad*Math.sin(u),rad*Math.cos(u)*Math.sin(v),rad*Math.cos(u)*Math.cos(v)];
    if(!j)rim.push([p[0],p[1],p[2]+.00035]);
    points.push(...p);
    const k=j*(n+1)+i;
    if(i&&j){
      const face=[k-n-2,k-n-1,k,k-n-2,k,k-1];
      faces.push(...(upper?face:face.reverse()));
    }
  }
  shape(parent,geometry(points,faces),0,0,0,1,1,1,color).finish='skin';
  if(upper)stroke(parent,rim,.00057,'#492d25',16,4);
}
function iris(g,r){
  const pts=[],ix=[],rgb=[],n=mobile?12:40;
  for(let j=0;j<=4;j++)for(let k=0;k<n;k++){
    const a=k*tau/n,d=[0,.00262,.0035,.00535,.00612][j];
    pts.push(Math.sin(a)*d,Math.cos(a)*d,Math.sqrt(r*r-d*d)+.00032);
    const ray=.67+.28*Math.sin(a*13)+.09*Math.cos(a*7);
    rgb.push(...[ [.047,.028,.027],[.06,.037,.032],[.48*ray,.28*ray,.111*ray],[.322*ray,.18*ray,.09*ray],[.11,.075,.043] ][j]);
    if(j){
      const i=(j-1)*n+k,l=(j-1)*n+(k+1)%n;
      ix.push(i,l,i+n,l,l+n,i+n);
    }
  }
  shape(g,geometry(pts,ix,rgb),0,0,0,1,1,1,'#ffffff').finish='eye';
}
function portrait(h,woman,hairColor,style,employee,tone){
  const name=woman?'woman':'man',info=parts[name];
  shape(h,asset(name),0,0,0,1,1,1,tone);
  const eyes=[],lid=group(h,0,-.00065,.0738,0,true),lower=group(h,0,-.00065,.0738,0,true);
  lid.noShadow=lower.noShadow=true;
  for(const s of [-1,1]){
    const x=s*info.eye,ey=group(h,x,-.00065,.0738,0,true);
    eyes.push(ey);
    const r=woman?.01575:.0169;
    ball(ey,0,0,0,r,r*.966,r,'#ede2d3',20).finish='eye';
    iris(ey,r);
    const glint=ball(ey,-.002,.0022,r*1.019,.001,.00087,.00045,'#fffbe7',8);glint.unlit=true;
    ey.lid=lid;ey.lower=lower;ey.noShadow=true;
    eyelid(lid,x,r,true,'#cd8d70');eyelid(lower,x,r,false,'#e3a789');
    const brows=info.brow.map(([x,y,z])=>[s*x,y,z]);
    stroke(h,brows,woman?.00124:.0018,shade(hairColor,16),15);
    for(let i=0;i<(mobile?1:4);i++){
      const hairs=brows.slice(i%2,11-i).map(([x,y,z],j)=>[x+i*s*.00037,y+.00066*i+.0004*Math.sin(j*.58),z+.00034*i]);
      stroke(h,hairs,.00081,shade(hairColor,8+i*5),10,4);
    }
    if(!woman&&hairColor==='#554639'){
      const rim=group(h,x,.001,.098,s*.168);
      rim.name='Frames';rim.scale.y=.778;
      hoop(rim,0,0,0,.026,.002,'#302c2b').finish='metal';
      stroke(h,[[s*.056,.007,.094],[s*.068,.007,.061],[s*.079,.01,.001],[s*.08,.002,-.018]],.0018,'#37312b').name='Frames';
      if(s===1)stroke(h,[[-.009,.005,.101],[0,.008,.106],[.009,.005,.101]],.002,brass).name='Frames';
    }
    if(!employee&&style==='long'){
      hoop(h,x,0,.099,.024,.00145,'#7a4c32',tau,0,.14*s);
      stroke(h,[[.008*s,0,.1],[0,.003,.106],[-.008*s,0,.1]],.0017,brass,6);
      stroke(h,[[s*.054,.006,.096],[s*.073,.005,.053],[s*.077,.008,-.001]],.00155,brass);
    }
  }
  hair(h,woman,style,hairColor);
  if(employee){
    const cap=group(h,0,.017,-.002);cap.name='Cap';
    cut(cap,[[.135,.001,.001],[.132,.041,.048],[.119,.07,.083],[.096,.103,.129],[.064,.113,.137],[.042,.111,.134]],'#174f3c',.009,32);
    ball(cap,0,.057,.107,.097,.006,.061,'#205743',24,-.108);
    stroke(cap,[[-.085,.059,.13],[-.052,.062,.157],[0,.064,.168],[.052,.062,.157],[.085,.059,.13]],.0016,'#81a98b');
    tube(cap,0,.137,0,.008,.008,.006,brass);
    for(const s of [-1,1])ball(cap,s*.009,.082,.135,.007,.015,.004,'#fff1bc',10,-.32,0,s*-.58);
  }
  return eyes;
}
function trainers(foot,accent,side){
  // The toe cap and rubber outsole hinge together at the metatarsals.
  const toe=group(foot,0,-.083,.127,0,true);
  toe.noShadow=true;
  const upper='#fffaf0',sole='#eee9da';
  cut(foot,[[.046,.039,.047],[.018,.047,.06,.003],[-.013,.052,.089,.029],[-.044,.054,.106,.04],[-.066,.053,.107,.04]],upper,.004,24);
  cut(foot,[[-.05,.054,.105,.039],[-.058,.055,.11,.041],[-.079,.054,.109,.04],[-.083,.051,.105,.039],[-.083,.001,.001]],sole,0,24);
  cut(toe,[[.056,.013,.021,-.022],[.044,.044,.051,-.005],[.03,.052,.064,.002],[.019,.049,.065,.003]],upper,.002,24);
  cut(toe,[[.029,.052,.065,.004],[.017,.053,.067,.004],[.003,.05,.066,.004],[0,.046,.064,.003],[0,.001,.001]],sole,0,24);
  for(const s of [-1,1]){
    stroke(foot,[[s*.039,.017,.022],[s*.051,-.021,.048],[s*.047,-.036,.106]],.0028,'#cfc4b5',7);
    stroke(foot,[[s*.047,-.022,-.013],[s*.053,-.034,.033],[s*.052,-.026,.064]],.0065,accent,8);
    for(let j=0;j<4;j+=mobile?2:1){
      const z=.051+j*.016,y=.016-j*.009;
      stroke(foot,[[s*.029,y-.006,z],[0,y+.006,z+.007],[-s*.028,y-.011,z+.014]],.0025,'#d4caba',5,4);
    }
  }
  box(foot,0,-.018,-.061,.051,.033,.006,accent,.002);
  box(foot,0,-.019,-.065,.025,.004,.003,sole);
  for(let i=-1;i<=1;i++)box(toe,.011*i*side,.038,.039,.003,.002,.005,'#b7ac9f');
  return toe;
}
function linen(pivot){
  const skirt=group(pivot,0,.062,0,0,true);
  const rows=[[.042,.164,.125],[.006,.178,.137],[-.067,.205,.158],[-.165,.225,.176],[-.301,.234,.188],[-.468,.253,.20],[-.603,.265,.21],[-.677,.273,.217],[-.688,.274,.216],[-.691,.266,.21]];
  surface(skirt,rows.length,72,(j,a)=>{
    const [y,w,d]=rows[j],pleat=1+smooth(j/6)*(.061*Math.cos(a*17+j*.056)+.038*Math.sin(a*7));
    return [w*Math.sin(a)*pleat,y+.006*Math.sin(a*6)*j/8,d*Math.cos(a)*pleat];
  },'#e4c39d').finish='linen';
  return skirt;
}
function apron(core,mobile){
  const green='#10533c';
  box(core,0,.339,.136,.198,.231,.025,green,.012);
  box(core,0,.328,.154,.097,.044,.008,'#f8e7bc',.003);
  box(core,.014,.333,.16,.042,.006,.002,green);
  box(core,.014,.323,.16,.053,.003,.002,'#ad8761');
  ball(core,-.027,.328,.16,.012,.013,.004,green);
  for(const s of [-1,1]){
    stroke(core,[[s*.081,.4,.132],[s*.095,.476,.078],[s*.09,.516,.003],[s*.091,.485,-.068],[s*.115,.28,-.103]],.014,green);
    ball(core,s*.079,.411,.14,.007,.007,.007,brass);
  }
  // Crossed back straps and a waist bow are visible in the follow camera.
  for(const s of [-1,1]){
    stroke(core,[[s*.092,.505,-.034],[s*.115,.421,-.092],[s*.04,.321,-.123],[-s*.106,.178,-.086]],.013,green);
    ball(core,.067+s*.037,.142,-.143,.05,.017,.014,'#1f7853',9,0,0,s*.34);
    box(core,.067+s*.024,.075,-.144,.023,.139,.009,green,0,.15,0,s*.29);
  }
  cut(core,[[.174,.186,.146],[.153,.191,.155],[.116,.198,.162]],'#1e6848',.003);
  for(const side of [-1,1]){
    stroke(core,[[side*.094,.443,.151],[side*.094,.354,.151],[side*.094,.268,.151]],.0012,'#bda673');
  }
  if(mobile){
    cut(core,[[.3,.174,.146],[.204,.17,.139],[.113,.193,.155],[.034,.204,.161],[-.046,.209,.175]],green,.009);
    return;
  }
  cut(core,[[.302,.165,.143],[.245,.159,.131],[.175,.164,.127],[.121,.177,.145],[.078,.196,.148],[-.023,.208,.16],[-.101,.211,.165],[-.201,.22,.179]],green);
}
export function person(parent,x,z,angle,opt){
  const {style,shirt,pants,employee=false,player=false,woman=true,tone='#fffdfa',size=1,locks='#31201c'}=opt;
  const body=group(parent,x,0,z,angle,true);body.gate=true;body.character=true;
  body.scale.setScalar(size);
  const pivot=group(body,0,.888,0,0,true),core=group(pivot,0,0,0,0,true);
  pivot.avatar=true;
  const shoulders=woman?.175:.199,skin='#e7af8c';
  const neck=group(core,0,.485,0);
  cut(neck,[[.168,.041,.042],[.131,.048,.049],[.099,.046,.047,.003],[.062,.05,.048,.003],[.026,.06,.055],[-.02,.075,.056]],skin,0,28);
  const head=group(core,0,.702,.029,0,true);
  head.scale.setScalar(woman?.945:.96);
  const eyes=portrait(head,woman,locks,style,employee,tone);
  const w=woman?.94:1.08;
  const torso=cut(core,[[.514,.042,.045],[.502,.118,.067],[.476,shoulders+.015,.081],[.447,shoulders+.011,.099],[.394,.182*w,.114,.006],[.349,.181*w,.128,.012],[.288,.166*w,.118,.007],[.226,.157*w,.106],[.172,.152*w,.107],[.145,.161*w,.111],[.122,.148*w,.104],[.095,.169*w,.118],[.067,.151*w,.11]],shirt,.029,24);
  const kit=opt.kit;
  if(kit){
    torso.geo=projectKit(torso.geo,kit,true);
    torso.pic=jerseyCanvas(kit);torso.tint='#ffffff';torso.finish='cloth';
  }
  cut(core,[[.528,.053,.057],[.53,.062,.063],[.508,.078,.079],[.492,.096,.08]],kit?.trim||shade(shirt,-10),.005,32);
  for(const s of [-1,1]){
    if((!player||employee)&&(!kit||kit.style==='retro')){
      const collar=group(core,s*.039,.505,.056);
      collar.rotation.set(-.53,0,.41*s);
      cut(collar,[[.014,.018,.011],[-.006,.034,.012],[-.034,.03,.011],[-.066,.006,.006]],shade(shirt,8),.003,16);
    }
    stroke(core,[[s*shoulders*.48,.503,.04],[s*shoulders*.8,.49,.03],[s*shoulders,.468,.02]],.0019,shade(shirt,-33));
  }
  if(!kit&&!employee&&!player)for(let j=0;j<6;j++)ball(core,0,.421-j*.05,[.117,.14,.139,.127,.115,.114][j],.0048,.0048,.003,cream,8);
  cut(pivot,[[.103,.157,.113],[.056,.178,.13],[-.017,.185,.137,-.008],[-.067,.18,.122,-.012],[-.097,.113,.084,-.012],[-.102,.005,.01]],pants,.012);
  if(style!=='long')cut(pivot,[[.104,.163,.119],[.074,.177,.133]],'#6a3724',.009);
  else cut(pivot,[[.11,.17,.136],[.069,.189,.146]],'#864c33',.002,36);
  box(pivot,0,.086,.129,.049,.025,.014,brass,.004);
  const knit=player&&!employee,skirt=!kit&&style==='long'?linen(pivot):null;
  if(knit){
    const thread='#77634f';
    for(const s of [-1,1]){
      stroke(pivot,[[s*.016,.064,-.133],[s*.08,.052,-.119],[s*.143,.075,-.075]],.0011,thread);
    }
    cut(core,[[.108,.172,.122],[.095,.172,.121],[.072,.166,.118]],shade(shirt,-12),.007,32);
  }
  if(opt.walking&&!kit){
    const edge=shade(shirt,-32);
    // Curved placket, split hem, pocket welt and a stitched yoke.
    stroke(core,[[.013,.464,.093],[.013,.388,.126],[.013,.335,.145],[.013,.26,.131],[.013,.157,.121]],.0022,edge);
    stroke(core,[[-.144,.417,-.075],[-.053,.396,-.107],[.062,.399,-.109],[.143,.418,-.076]],.002,edge,12);
    for(const s of [-1,1]){
      stroke(core,[[s*.051,.485,.076],[s*.093,.453,.086],[s*.13,.469,.056]],.0023,shade(shirt,32));
      for(let i=0;i<3;i++){
        const v=.159+.027*i;
        stroke(core,[[s*.042,v,.112],[s*.109,v+.018,.086],[s*.151,v+.041,.036]],.0026,shade(shirt,i%2?14:-14),8);
      }
    }
    if(!woman){
      stroke(core,[[.044,.388,.124],[.055,.316,.136],[.083,.3,.132],[.124,.323,.107],[.123,.387,.088],[.044,.388,.124]],.0021,edge);
      box(core,.102,.378,.114,.029,.012,.008,cream,0,0,.55);
    }else{
      stroke(core,[[-.075,.487,.058],[-.039,.451,.114],[0,.417,.126],[.04,.456,.107],[.075,.489,.057]],.0019,brass,18);
      ball(core,0,.413,.133,.009,.013,.004,brass,10);
    }
  }
  if(employee)apron(core,player);
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const hip=group(pivot,s*.094,0,0,0,true);
    cut(hip,[[.062,.068,.101],[.016,.092,.126,-.01],[-.061,.098,.126,-.008],[-.161,.095,.111],[-.29,.08,.084,.004],[-.36,.069,.074,.009],[-.391,.072,.076,.005],[-.414,.068,.065]],pants,.026);
    if(skirt)hip.children[0].scale.set(.7,1,.8);
    const knee=group(hip,0,-.406,0,0,true);
    ball(knee,0,.006,0,.07,.067,.074,pants,12);
    cut(knee,[[.016,.07,.074],[-.027,.065,.073],[-.046,.071,.078,-.006],[-.092,.07,.084,-.016],[-.19,.065,.073,-.016],[-.31,.054,.057,-.004],[-.339,.061,.061],[-.36,.059,.06]],pants,.033,16);
    cut(knee,[[-.331,.062,.063],[-.363,.061,.064]],shade(pants,18));
    const foot=group(knee,0,-.396,0,.07*s,true);
    const toe=trainers(foot,kit?.style==='retro'?'#ba2328':player?'#287554':'#805031',s);
    if(knit||opt.walking&&!woman){
      for(const o of [hip,knee])for(const v of o.children)if(v.geo)v.finish='denim';
      const pocket=[[.042,.011,-.123],[-.042,.011,-.123],[-.04,-.047,-.125],[0,-.067,-.132],[.04,-.047,-.125],[.042,.011,-.123]];
      stroke(hip,pocket.map(([x,y,z])=>[x*s,y,z]),.0011,'#786d60',14,4);
      stroke(hip,[[.091*s,.008,0],[.099*s,-.088,.002],[.096*s,-.171,.003],[.078*s,-.316,.005],[.069*s,-.398,.008]],.0019,'#877e70');
      stroke(knee,[[.069*s,.004,.008],[.071*s,-.081,0],[.065*s,-.195,0],[.057*s,-.328,.001]],.0018,'#8c7a62');
      cut(knee,[[-.336,.062,.064],[-.346,.062,.064]],shade(pants,12),.006);
    }
    hip.rotation.order='ZXY';
    legs.push({hip,knee,foot,toe,s});
    const arm=group(core,s*shoulders,.428,0,0,true);
    cut(arm,[[.048,.007,.006],[.042,.041,.042],[.021,.061,.07],[-.02,.065,.078],[-.123,.059,.068],[-.209,.053,.064],[-.245,.054,.063],[-.271,.052,.057],[-.293,.054,.054]],shirt,.029);
    const elbow=group(arm,0,-.28,0,0,true);
    ball(elbow,0,0,0,.055,.05,.055,shirt);
    cut(elbow,[[.007,.054,.054],[-.04,.061,.063],[-.072,.056,.056],[-.087,.062,.06]],shirt,.051,16);
    if(!knit)cut(elbow,[[-.058,.063,.063],[-.092,.061,.06],[-.091,.039,.039]],shade(shirt,-18));
    if(knit){
      cut(elbow,[[-.063,.061,.062],[-.114,.057,.059],[-.172,.048,.051],[-.202,.049,.052],[-.216,.042,.043],[-.231,.04,.041]],shirt,.033,24);
      cut(elbow,[[-.217,.044,.044],[-.244,.042,.043],[-.246,.031,.032]],shade(shirt,-17),.006,24);
    }
    cut(elbow,[[-.076,.049,.052],[-.112,.048,.05],[-.165,.039,.042],[-.232,.028,.032],[-.259,.022,.028],[-.28,.014,.022]],skin,.003,16);
    if(s===1&&!knit){
      tube(elbow,0,-.22,0,.036,.034,.021,player?'#a0582c':'#51362b',16).name='Watch';
      tube(elbow,.036,-.22,0,.018,.019,.009,brass,16,0,0,half).name='Watch';
      tube(elbow,.042,-.22,0,.015,.015,.004,'#203239',16,0,0,half).name='Watch';
      box(elbow,.045,-.216,.002,.002,.011,.003,cream).name='Watch';
    }
    if(opt.walking){
      stroke(arm,[[s*.052,.009,0],[s*.064,-.053,.005],[s*.057,-.151,.003],[s*.054,-.267,0]],.0019,shade(shirt,-31));
      for(const y of [-.067,-.076])tube(elbow,0,y,0,.064,.064,.0035,shade(shirt,21),18);
    }
    if(kit){
      for(const [y,color] of [[-.056,kit.trim],[-.07,kit.ink],[-.08,kit.trim]])
        tube(elbow,0,y,0,.064,.064,.01,color,20);
    }
    const grip=(!!opt.basket||(player&&employee))&&s===-1;
    const wrist=group(elbow,0,-.265,0,0,true);
    ball(wrist,0,.002,0,.023,.028,.029,skin,14);
    const interactive=(opt.walking&&s===1)||(employee&&!grip);
    // One relaxed grasp on touch devices instead of three resident hand
    // meshes per shopper. Keep the cashier's tablet hand switch.
    const switchHand=employee&&player&&grip||interactive&&!mobile;
    const fist=switchHand?group(wrist,0,0,0,0,true):wrist;
    shape(fist,asset('hand',s,mobile&&interactive?'soft':grip),0,0,0,1,1,1,tone);
    let palm;
    let fingers;
    if(interactive&&!mobile){
      fingers=[fist];
      for(const bend of ['soft','cupped']){
        const pose=group(wrist,0,0,0,0,true);
        shape(pose,asset('hand',s,bend),0,0,0,1,1,1,tone);
        pose.visible=false;fingers.push(pose);
      }
    }else if(switchHand){
      palm=group(wrist,0,0,0,0,true);
      shape(palm,asset('hand',s,false),0,0,0,1,1,1,tone);
      palm.visible=false;
    }
    arms.push({arm,elbow,wrist,s,grip,fist,palm,fingers});
  }
  let board;
  if(player&&employee){
    board=group(arms[0].wrist,-.025,-.155,0,0,true);
    board.rotation.z=-.12;
    box(board,0,0,0,.027,.261,.178,'#15272f',.012);
    box(board,.014,0,0,.006,.218,.151,'#e6f6ef').unlit=true;
    box(board,.018,.083,0,.003,.044,.151,'#165746').unlit=true;
    for(let i=0;i<3;i++){
      box(board,.019,.036-i*.046,.048,.004,.022,.022,'#2eac7b').unlit=true;
      box(board,.019,.036-i*.046,-.021,.004,.009,.084,'#769996').unlit=true;
    }
    box(board,-.015,.096,.052,.007,.034,.034,'#07171b',.003);
    box(board,-.016,0,0,.004,.041,.041,'#59aa83',.002,0,0,.05);
    box(board,0,-.131,0,.012,.004,.058,'#8bffbc').unlit=true;
    const badge=group(core,0,.354,-.13);
    for(const s of [-1,1])ball(badge,s*.013,0,0,.012,.024,.005,'#ffc96b',9,0,0,-s*.66);
  }
  return {body,pivot,core,head,legs,arms,eyes,kit,jersey:torso.pic,style,shirt,pants,tone,locks,glasses:!!opt.glasses,employee,player,board,skirt,woman,walking:opt.walking};
}

const sat=x=>Math.max(0,Math.min(1,x));
// Work the till without waving through the monitor. A brief downward glance
// precedes the reach, then the employee looks up at the customer again.
function serve(a,t,seed,blend){
  const mix=(start,end)=>start+blend*(end-start);
  const cycle=(t+seed)%6.8;
  const reach=smooth(sat((cycle-.42)*2.2))*smooth(sat((2.82-cycle)*1.85));
  const glance=smooth(sat((cycle-.13)*2.2))*smooth(sat((3.08-cycle)*1.7));
  const tap=reach*(.5+.5*Math.sin(10*t));
  a.core.rotation.x+=blend*.056*reach;
  a.core.rotation.y-=blend*.145*reach;
  a.head.rotation.x+=blend*.272*glance;
  a.head.rotation.y-=blend*.36*glance;
  for(const {arm,elbow,wrist,s} of a.arms){
    const use=s<0?reach:0;
    arm.rotation.x=mix(arm.rotation.x,-.36-.2*use+.034*Math.sin(t*1.9+s));
    arm.rotation.z=mix(arm.rotation.z,s*(.175+.117*use));
    elbow.rotation.x=mix(elbow.rotation.x,-1.046-.147*use+.071*(s<0?tap:0));
    const r=wrist.rotation;
    r.set(mix(r.x,-.19+.492*use),mix(r.y,s*use*1.27),mix(r.z,s*.26));
  }
}

// The crate and both hands share a target in body space. Project an elbow pole
// onto the bend plane, solve the triangle, then undo the parents' rotations.
const downAxis=new Vector3(0,-1,0),gripTarget=new Vector3(),reachDir=new Vector3(),
      elbowPole=new Vector3(),upperDir=new Vector3(),lowerDir=new Vector3();
const inverseParent=new Quaternion(),upperRot=new Quaternion(),lowerRot=new Quaternion(),handRot=new Quaternion();
export function cratePose(job,phase,brake,lean){
  const walk=job.stage==='carry',put=job.stage==='place';
  return {z:.388+(put?.201:.125)*job.extend,
    y:1.121+(walk?.018*Math.cos(phase*2):0)-(put?.009:.11)*job.lower,
    pitch:walk?.022*brake:0,roll:walk?-.043*lean:0};
}
export function pushHandle(a){
  grasp(a,{weight:1,extend:0,lower:0},0,0,0,true);
}
function grasp(a,j,phase,brake,lean,pushing=false){
  const box=cratePose(j,phase,brake,lean);
  const {core,pivot}=a;
  inverseParent.copy(pivot.quaternion).multiply(core.quaternion).invert();
  for(const {arm,elbow,wrist,s} of a.arms){
    if(pushing)gripTarget.set(s*.194,.989,.321);
    else gripTarget.set(s*.258,box.y+.032+s*box.roll*.242,box.z-.073);
    gripTarget.sub(pivot.position).applyQuaternion(inverseParent).divide(core.scale);
    reachDir.copy(gripTarget).sub(arm.position);
    const d=Math.max(.025,Math.min(.5449,reachDir.length()));
    reachDir.normalize();
    elbowPole.set(s*.471,-1,-.18);
    elbowPole.addScaledVector(reachDir,-elbowPole.dot(reachDir)).normalize();
    const along=(d*d+.28**2-.265**2)/(2*d);
    upperDir.copy(reachDir).multiplyScalar(along).addScaledVector(elbowPole,Math.sqrt(Math.max(0,.28**2-along**2)));
    lowerDir.copy(reachDir).multiplyScalar(d).sub(upperDir).normalize();
    upperRot.setFromUnitVectors(downAxis,upperDir.normalize());
    lowerRot.setFromUnitVectors(downAxis,lowerDir);
    handRot.setFromAxisAngle({x:1,y:0,z:0},-1.54+box.pitch).premultiply(inverseParent);
    arm.quaternion.slerp(upperRot,j.weight);
    elbow.quaternion.slerp(upperRot.invert().multiply(lowerRot),j.weight);
    wrist.quaternion.slerp(lowerRot.invert().multiply(handRot),j.weight);
  }
}

export function articulate(a,t,phase,amount,seed=0,run=0,lean=0,serving=false,brake=0,context=null){
  a.renderTime=t;a.subject=a.employee?context?.payer:context?.customer;
  const state=behaviour(a,t,seed,context,amount,lean);
  const {weight,breath,headYaw,turn,reach,inspect,spring,down}=state;
  const k=Math.cos(phase),swing=Math.sin(phase),idle=1-amount;
  const step=Math.cos(phase+.37*run);
  const loading=Math.max(0,Math.sin(2*phase))**3;
  const floor=context?ground(a.body.position.x,a.body.position.z)/a.body.scale.x:0;
  const shopper=!!context?.customer;
  const bob=shopper?.052:.067,sway=shopper?.024:.031;
  const hips=floor+.878+.0016*breath-amount*(.012+bob*step*step+.008*run+.008*loading);
  const shift=(sway-.012*run)*swing*amount+.024*weight*idle;
  a.pivot.position.set(shift,hips,0);
  a.pivot.rotation.y=-k*(.092+.045*run)*amount-.032*weight*idle;
  a.pivot.rotation.z=context?-.75*shift:0;
  const lead=spring('steer',turn,11);
  a.core.rotation.y=(.203+.107*run)*Math.cos(phase-.16)*amount+.016*breath+.13*lead+.089*inspect;
  a.core.rotation.x=(.052+.16*run)*amount-.009*breath-.056*brake+.11*reach+.124*inspect;
  a.core.rotation.z=-.032*amount*swing-.205*lean+.021*weight*idle+(a.handle?.016:0);
  a.core.scale.set(1+.003*breath,1+.004*breath,1+.009*breath);
  a.head.jaw=spring('jaw',.0006*(1+breath)+.0013*reach+(a.employee?.0025*Math.max(0,Math.cos(state.time*2.16))**8:0),15);
  a.head.rotation.set(.026+down-.151*run+.019*amount*Math.sin(2*phase)+.035*reach,
    headYaw-.093*k*amount,.016*breath+.105*lean-.062*inspect);
  if(a.head.tail){
    const pitch=spring('tail',.082+amount*(.23+.24*run+.24*Math.sin(2*phase))-.142*brake,17);
    const sway=spring('sway',.04*breath+.175*Math.sin(phase)*amount+.32*lean-.42*headYaw,12);
    a.head.tail.rotation.set(pitch,0,sway);
    a.head.tip.rotation.set(spring('tip',pitch*.78,11)-pitch*.66,0,spring('trailing',sway,9)-sway*.59);
  }
  if(a.skirt){
    a.skirt.rotation.set(spring('hemX',-.039*inspect,6),spring('hemY',-.24*headYaw+.097*amount*Math.cos(phase-.62),10),spring('hemZ',-.025*weight+.06*swing*amount,11));
  }
  const box=context?.load;
  if(box){
    const effort=box.weight;
    a.pivot.position.y-=.027*effort+.054*box.lower*effort;
    a.core.rotation.x+=effort*(.047+.194*box.extend);
    a.core.rotation.z*=1-.74*effort;
    a.core.rotation.y*=1-.82*effort;
    a.head.rotation.x+=effort*(.04+.21*box.lower-.06*amount);
  }
  if(a.board){
    const free=serving>.15||!!box;
    a.board.visible=!free;a.arms[0].palm.visible=free;a.arms[0].fist.visible=!free;
  }
  const dip=spring('settle',brake*.014-amount*.009*loading,14);
  for(const {arm,elbow,wrist,s,grip} of a.arms){
    const arc=s*Math.cos(phase-.19)*amount;
    arm.position.y=.428+dip+.004*breath-(grip?.013:0)+.006*arc;
    arm.position.z=.017*arc-.012*brake;
    arm.rotation.y=0;elbow.rotation.y=0;elbow.rotation.z=0;
    arm.rotation.z=s*((grip?.39:.126)+.016*breath+.046*amount+.038*swing*s*amount);
    arm.rotation.x=(grip?-.017:.136)+(grip?.115:.403+.19*run)*arc+.19*run;
    elbow.rotation.x=-(grip?.34:.32)-.021*breath+(grip?.034:.152)*arc-(grip?.13:.76)*run-.064*brake;
    wrist.rotation.set(grip?-arm.rotation.x-elbow.rotation.x-a.core.rotation.x+.08*amount*Math.sin(phase-.55)+.13*brake:.058*arc,
      s*.16,grip?-arm.rotation.z+.12*lean:.047*arc);
    if(s>0&&(!a.employee||a.player&&!serving)){
      const browse=!a.player&&!a.employee?1-amount:0,chin=!a.woman?inspect:0;
      arm.rotation.x-=.173*browse+.95*reach+.966*inspect-.77*chin;
      arm.rotation.z+=.076*inspect-.34*chin;
      elbow.rotation.x-=.44*browse+.31*reach-.106*inspect+1.43*chin;
      wrist.rotation.y-=.48*(inspect+reach);wrist.rotation.x+=.21*(inspect+reach);
    }
  }
  posture(a,context);
  placeFeet(a,phase,amount,run,context?state:null);
  if(a.board){
    const u=spring('checking',context?.checking?1:0,12);
    if(!box&&!serving&&u>.001){
      const scan=context?.pulse||0,blend=(from,to)=>from+(to-from)*u;
      a.core.rotation.x+=u*.055*scan;
      a.head.rotation.x=blend(a.head.rotation.x,.32+.105*scan);
      a.head.rotation.y=blend(a.head.rotation.y,-.28+.27*scan);
      for(const {arm,elbow,wrist,s} of a.arms){
        const reader=s<0;
        arm.rotation.x=blend(arm.rotation.x,reader?-.542:-.281-.832*scan);
        arm.rotation.z=blend(arm.rotation.z,reader?-.07:.182-.363*scan);
        elbow.rotation.x=blend(elbow.rotation.x,reader?-1.45+.295*scan:-.52-.154*scan);
        wrist.rotation.set(blend(wrist.rotation.x,reader?-.46:.162*scan),
          blend(wrist.rotation.y,reader?-.212:-.512*scan),blend(wrist.rotation.z,reader?.32:-.14));
      }
    }
  }
  if(serving)serve(a,context?.scanTime??state.time,seed,Number(serving));
  if(box)grasp(a,box,phase,brake,lean);
  const customer=context?.customer;
  if(customer){
    if(customer.items.length&&['depart','exit','outside'].includes(customer.stage)){
      const sway=amount*Math.sin(phase-.49);
      a.core.rotation.z+=.018*sway;
      a.arms[0].wrist.rotation.z+=.074*sway;
    }
    supportBasket(a,customer);
  }
  if(a.employee&&context?.goods){
    if(serving&&context.payer?.stage==='pay'){
      const u=Number(serving);
      a.core.rotation.x+=u*.369;
      // Let the eyes lead the scan. Keep the brim above the line of sight.
      a.head.rotation.x-=u*(a.core.rotation.x+a.head.rotation.x-.29);
      for(const eye of a.eyes)eye.rotation.x+=.16*u;
      cashierPose(a,context.payer,context.goods);
    }else cashierPose(a,null,context.goods);
  }
  if(a.head.flow){
    const nod=a.core.rotation.x+a.head.rotation.x;
    const counter=spring('locksPitch',-.71*nod+.082*amount*Math.sin(2*phase)-.07*brake,13);
    const sway=spring('locksSide',.07*amount*Math.sin(phase)+.22*lean-.19*a.head.rotation.y,11);
    a.head.flow.rotation.set(Math.min(.12,Math.max(-.43,counter)),-.4*a.head.rotation.y,sway);
  }
  if(context)followLoad(a,state,amount,run,lean,brake);
  if(customer)shopPose(a,customer,context.goods);
}
