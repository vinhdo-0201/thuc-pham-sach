// Articulated adults. The local frame of each limb starts at its joint, in metres.
import {strideMetres} from './motion3.js?v=20261217-till1';
import {Euler,Quaternion,BufferGeometry,Float32BufferAttribute,Vector3,CatmullRomCurve3,TubeGeometry} from './lib/three.core.min.js';
import {parts} from './lib/portrait.js';
import {group,shape,box,ball,tube,hoop,shade,tau,half} from './mesh3.js?v=20261217-till1';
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
      const r=grip?.038:.23,a=(-y-.071)/r;
      y=-.071-(r+x)*Math.sin(a);x=-r+(r+x)*Math.cos(a);
    }
    points.push(x*side,y,z);
  }
  for(let j=0;j<ix.length;j+=4){
    const a=ix[j],b=ix[j+1],c=ix[j+2],d=ix[j+3];
    if(side===1)faces.push(a,b,c,a,c,d);else faces.push(a,c,b,a,d,c);
  }
  const geo=geometry(points,faces,Float32Array.from(bytes(t),x=>x/255));
  models.set(id,geo);return geo;
}
function stroke(g,pts,r,c,n=12,k=6){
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
  return surface(g,pattern.length,n,(j,a)=>{
    const [y,w,d,z=0,x=0]=pattern[j];
    const f=1+ripple*(Math.sin(a*5+j*.36)+.48*Math.cos(a*8-j*.72));
    return [x+Math.sin(a)*w*f,y+Math.cos(a*3+j)*ripple*.15,z+Math.cos(a)*d*f];
  },tint);
}
function hair(g,woman,style,c){
  const long=style==='long',short=!woman;
  const scalp=group(g,0,.006,-.006);
  const point=(t,a,extra=0)=>{
    const end=.1+.42*Math.cos(a)+.048*Math.sin(3*a+.82);
    const phi=half-(half-end)*t,amp=1+.016*Math.sin(18*a+t*2)+extra;
    return [Math.sin(a)*.089*Math.cos(phi)*amp,Math.sin(phi)*.125*amp,
      Math.cos(a)*(.128-.006*Math.cos(a))*Math.cos(phi)*amp];
  };
  surface(scalp,15,40,(i,a)=>point(i/14,a),c);
  for(let i=0;i<33;i++){
    const a=i*tau/33;
    stroke(scalp,[.13,.35,.56,.78,.995].map(t=>point(t,a+(1-t)*.47,.011)),.0008,shade(c,i%3?9:16),9,4);
  }
  for(const s of [-1,1]){
    ball(g,s*.068,.052,.038,.022,.051,.056,shade(c,-3),14,-.44,0,.24*s);
    ball(g,s*.071,.013,.04,.012,.039,.016,c,10,-.18,0,.15*s);
    if(!short){
      const lock=group(g,s*.069,0,-.03);
      cut(lock,[[.072,.012,.028],[.038,.025,.063],[-.024,.025,.067],[-.083,.023,.054,-.014],[-.13,.014,.047,-.02],[-.157,.002,.01,-.04]],c,.06,16);
      if(!long)ball(g,s*.076,-.05,.014,.005,.006,.005,brass,8);
    }
  }
  ball(g,0,.022,-.053,.092,.089,.081,shade(c,-2),18);
  // Side part, swept back hair and loose wisps.
  for(let j=0;j<6;j++){
    const t=j/5;
    stroke(g,[[-.028,.096+.009*t,.06],[-.003,.086+.023*t,.088],[.04,.071+.024*t,.088],[.077,.039+.015*t,.049],[.078,.028,-.009]],.009,shade(c,j%3*4),14,7);
  }
  if(short)return;
  ball(g,0,-.046,-.076,.083,.077,.058,c,16);
  if(style==='bun'){
    ball(g,0,.081,-.124,.061,.052,.048,c,16);
    for(let j=0;j<6;j++)hoop(g,0,.079,-.121,.043+j*.002,.005,shade(c,8+j),tau,.36*j,.17);
  }else if(long){
    cut(g,[[.029,.078,.045,-.078],[-.06,.091,.046,-.093],[-.145,.099,.038,-.094],[-.232,.107,.042,-.117],[-.28,.092,.034,-.131],[-.307,.05,.018,-.125],[-.319,.002,.004,-.122]],c,.079,24);
  }else{
    const tail=group(g,0,.048,-.126,0,true);
    g.tail=tail;
    tube(tail,0,.012,0,.039,.035,.027,'#b87935',14,half);
    cut(tail,[[.038,.023,.023,-.016],[.016,.041,.046,-.037],[-.053,.042,.046,-.048],[-.155,.038,.04,-.049],[-.232,.033,.028,-.061],[-.292,.024,.018,-.048],[-.322,.004,.002,-.017]],c,.06);
    for(let j=-4;j<=4;j++){
      stroke(tail,[[.002*j,.016,-.058],[.007*j,-.048,-.093+.002*j*j],[.008*j,-.17,-.092+.002*j*j],[.005*j,-.266,-.078+.001*j*j],[.002*j,-.31,-.048]],.002,shade(c,9+j),12,4);
    }
  }
}
function portrait(h,woman,hairColor,style,employee,tone){
  const name=woman?'woman':'man',info=parts[name];
  shape(h,asset(name),0,0,0,1,1,1,tone);
  const eyes=[];
  for(const s of [-1,1]){
    const x=s*info.eye,ey=group(h,x,-.00065,.0738,0,true);
    eyes.push(ey);
    const r=woman?.01575:.0169;
    ball(ey,0,0,0,r,r*.93,r,'#e9e0cd',18);
    ball(ey,0,0,r*.955,.0062,.0063,.00132,'#3d271c',16);
    ball(ey,0,0,r*1.024,.0033,.00345,.0007,'#140f0d',12);
    const glint=ball(ey,-.002,.0022,r*1.064,.00126,.00116,.001,'#fffbe7',8);glint.unlit=true;
    const brows=info.brow.map(([x,y,z])=>[s*x,y,z]);
    stroke(h,brows,woman?.00204:.00265,shade(hairColor,14),14);
    stroke(h,brows.slice(1,11).map(([x,y,z])=>[x,y+.00145,z]),.0015,shade(hairColor,19));
    if(!employee&&style==='long'){
      hoop(h,x,0,.099,.024,.00145,'#7a4c32',tau,0,.14*s);
      stroke(h,[[.008*s,0,.1],[0,.003,.106],[-.008*s,0,.1]],.0017,brass,6);
      stroke(h,[[s*.054,.006,.096],[s*.073,.005,.053],[s*.077,.008,-.001]],.00155,brass);
    }
  }
  hair(h,woman,style,hairColor);
  if(employee){
    const cap=group(h,0,.017,-.002);
    cut(cap,[[.135,.001,.001],[.132,.041,.048],[.119,.07,.083],[.096,.103,.129],[.064,.113,.137],[.042,.111,.134]],'#174f3c',.009,32);
    ball(cap,0,.051,.111,.097,.007,.072,'#205743',24,-.015);
    tube(cap,0,.137,0,.008,.008,.006,brass);
    for(const s of [-1,1])ball(cap,s*.009,.082,.135,.007,.015,.004,'#fff1bc',10,-.32,0,s*-.58);
  }
  return eyes;
}
function trainers(foot,accent){
  cut(foot,[[.056,.038,.047],[-.006,.049,.077,.012],[-.029,.05,.13,.066],[-.049,.051,.133,.067],[-.063,.05,.132,.067]],'#f9edd9',.003);
  cut(foot,[[-.053,.052,.132,.067],[-.067,.053,.137,.069],[-.082,.051,.131,.068],[-.083,.001,.001]],'#d7c7aa',0,24);
  for(let j=0;j<4;j++)box(foot,0,.003-j*.007,.056+j*.015,.056,.003,.008,'#d9c7a2',0,.32,.075);
  for(const s of [-1,1])box(foot,s*.045,-.036,.039,.006,.015,.083,accent,.002,-.14,0,.21);
  box(foot,0,-.019,-.055,.044,.027,.004,accent,.001);
}
function pack(core){
  const leather='#9c502d',p=group(core,0,.364,-.138);
  for(const s of [-1,1]){
    stroke(core,[[s*.101,.42,-.128],[s*.124,.499,-.045],[s*.129,.513,.024],[s*.138,.47,.078],[s*.154,.348,.082],[s*.171,.267,-.012],[s*.106,.219,-.149]],.014,'#784329',16);
    box(p,s*.116,-.028,0,.025,.154,.11,leather,.01);
  }
  box(p,0,0,0,.24,.293,.122,'#ae6035',.043);
  box(p,0,.083,-.056,.239,.12,.037,'#ca7944',.018);
  box(p,0,-.069,-.068,.193,.113,.047,leather,.019);
  box(p,0,-.051,-.095,.18,.005,.006,brass);
  box(p,0,.033,-.088,.035,.093,.012,'#713e24',.006);
  ball(p,0,.003,-.097,.009,.009,.005,brass);
  hoop(p,0,.143,0,.038,.006,'#6b381e',PI);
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
  const shoulders=woman?.175:.199,skin='#e7af8c';
  const neck=group(core,0,.485,0);
  cut(neck,[[.163,.049,.047,.015],[.105,.045,.045,.017],[.063,.05,.045,.009],[-.02,.08,.06]],skin,0,18);
  const head=group(core,0,.689,.035,0,true);
  const eyes=portrait(head,woman,locks,style,employee,tone);
  const w=woman?.94:1.08;
  cut(core,[[.514,.042,.045],[.502,.118,.067],[.476,shoulders+.015,.081],[.447,shoulders+.011,.099],[.394,.182*w,.114,.006],[.349,.181*w,.128,.012],[.288,.166*w,.118,.007],[.226,.157*w,.106],[.172,.152*w,.107],[.145,.161*w,.111],[.122,.148*w,.104],[.095,.169*w,.118],[.067,.151*w,.11]],shirt,.029,24);
  cut(core,[[.532,.044,.044],[.505,.069,.072],[.491,.079,.075]],shade(shirt,-14),.008);
  for(const s of [-1,1]){
    box(core,s*.049,.468,.077,.057,.074,.015,shade(shirt,8),.007,.32,0,-.48*s);
    stroke(core,[[s*shoulders*.48,.503,.04],[s*shoulders*.8,.49,.03],[s*shoulders,.468,.02]],.0019,shade(shirt,-33));
  }
  if(!employee)for(let j=0;j<6;j++)ball(core,0,.421-j*.05,[.117,.14,.139,.127,.115,.114][j],.0048,.0048,.003,cream,8);
  cut(pivot,[[.103,.157,.113],[.056,.178,.13],[-.017,.185,.137,-.008],[-.067,.18,.122,-.012],[-.097,.113,.084,-.012],[-.102,.005,.01]],pants,.012);
  cut(pivot,[[.104,.163,.119],[.074,.177,.133]],'#6a3724',.009);
  box(pivot,0,.086,.129,.049,.025,.014,brass,.004);
  if(player&&!employee)pack(core);
  if(employee)apron(core,player);
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const hip=group(pivot,s*.094,0,0,0,true);
    cut(hip,[[.062,.068,.101],[.016,.092,.126,-.01],[-.061,.098,.126,-.008],[-.161,.095,.111],[-.29,.08,.084,.004],[-.36,.069,.074,.009],[-.391,.072,.076,.005],[-.414,.068,.065]],pants,.026);
    const knee=group(hip,0,-.406,0,0,true);
    ball(knee,0,.006,0,.07,.067,.074,pants,12);
    cut(knee,[[.016,.07,.074],[-.027,.065,.073],[-.046,.071,.078,-.006],[-.092,.07,.084,-.016],[-.19,.065,.073,-.016],[-.31,.054,.057,-.004],[-.339,.061,.061],[-.36,.059,.06]],pants,.033,16);
    cut(knee,[[-.331,.062,.063],[-.363,.061,.064]],shade(pants,18));
    const foot=group(knee,0,-.396,0,.07*s,true);
    trainers(foot,player?'#287554':'#805031');
    hip.rotation.order='ZXY';
    legs.push({hip,knee,foot,s});
    const arm=group(core,s*shoulders,.428,0,0,true);
    cut(arm,[[.048,.007,.006],[.042,.041,.042],[.021,.061,.07],[-.02,.065,.078],[-.123,.059,.068],[-.209,.053,.064],[-.245,.054,.063],[-.271,.052,.057],[-.293,.054,.054]],shirt,.029);
    const elbow=group(arm,0,-.28,0,0,true);
    ball(elbow,0,0,0,.055,.05,.055,shirt);
    cut(elbow,[[.007,.054,.054],[-.04,.061,.063],[-.072,.056,.056],[-.087,.062,.06]],shirt,.051,16);
    cut(elbow,[[-.058,.063,.063],[-.092,.061,.06],[-.091,.039,.039]],shade(shirt,-18));
    cut(elbow,[[-.076,.049,.052],[-.112,.048,.05],[-.165,.039,.042],[-.232,.028,.032],[-.263,.028,.033],[-.285,.021,.029]],skin,.003,16);
    if(s===1)tube(elbow,0,-.22,0,.036,.034,.02,player?'#a0582c':'#51362b',16);
    const grip=(!!opt.basket||(player&&employee))&&s===-1;
    const wrist=group(elbow,0,-.265,0,0,true);
    const switchHand=employee&&player&&grip;
    const fist=switchHand?group(wrist,0,0,0,0,true):wrist;
    shape(fist,asset('hand',s,grip),0,0,0,1,1,1,tone);
    let palm;
    if(switchHand){
      palm=group(wrist,0,0,0,0,true);
      shape(palm,asset('hand',s,false),0,0,0,1,1,1,tone);
      palm.visible=false;
    }
    arms.push({arm,elbow,wrist,s,grip,fist,palm});
  }
  let board;
  if(player&&employee){
    board=group(arms[0].wrist,-.025,-.155,0,0,true);
    board.rotation.z=-.12;
    box(board,0,0,0,.027,.273,.196,'#6e3921',.009);
    box(board,-.015,0,0,.008,.247,.174,cream);
    box(board,0,.117,0,.05,.039,.083,brass,.006);
    for(let i=0;i<4;i++){
      box(board,-.021,.065-i*.039,.052,.004,.018,.018,'#277654');
      box(board,-.021,.065-i*.039,-.021,.004,.009,.092,'#ae8b63');
    }
    const badge=group(core,0,.354,-.13);
    for(const s of [-1,1])ball(badge,s*.013,0,0,.012,.024,.005,'#ffc96b',9,0,0,-s*.66);
  }
  return {body,pivot,core,head,legs,arms,eyes,employee,player,board};
}

// Stance, toe-off, swing and heel strike. Resolve each target in pelvis
// space before solving the leg so a rotating hip does not drag the shoe.
const sole=new Quaternion(),angles=new Euler();
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
function stride(leg,phase,amount,run,pivot){
  const {hip,knee,foot,s}=leg;
  const u=(phase/tau+(s===1?0:.5))%1;
  const length=strideMetres(amount,run);
  // Shorten support time at speed instead of truncating the planted path.
  const contact=Math.min(.555,.756/length);
  const planted=u<contact;
  const t=planted?u/contact:(u-contact)/(1-contact);
  const push=smooth(sat((t-.69)/.31)),heel=smooth(sat(t*5));
  const lift=planted?0:Math.sin(t*PI);
  const roll=amount*(planted
    ?(.35+.18*run)*push-.14*(1-heel)
    :(.35+.18*run)-(.49+.18*run)*smooth(t)+(.25+.34*run)*Math.sin(t*tau)*lift);
  const support=roll>0?.198:-.067;
  const y=.085*Math.cos(roll)+support*Math.sin(roll)+lift*lift*(.078+.085*run)*amount;
  // Keep the same point of the sole on the ground while the ankle rolls.
  const reach=length*contact*.5;
  const sweep=planted?1-2*t:-1+2*smooth(t)-.22*Math.sin(t*tau);
  const z=s*.038*(1-amount)+amount*reach*sweep+support*(1-Math.cos(roll))+.082*Math.sin(roll);
  const x=s*(.123-.041*amount+.016*lift)-pivot.position.x;
  const co=Math.cos(pivot.rotation.y),si=Math.sin(pivot.rotation.y);
  const side=x*co-z*si-hip.position.x;
  const forward=z*co+x*si;
  const dy=pivot.position.y-y,down=Math.hypot(dy,side);
  const a=.406,b=.396;
  const bend=Math.acos(Math.max(-1,Math.min(.99998,(down*down+forward*forward-a*a-b*b)/(2*a*b))));
  hip.rotation.x=-Math.atan2(forward,down)-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend));
  hip.rotation.z=Math.atan2(side,dy);
  knee.rotation.x=bend;
  sole.setFromEuler(angles.set(roll,s*(.113-.07*amount),0,'YXZ'));
  foot.quaternion.copy(knee.quaternion).premultiply(hip.quaternion).premultiply(pivot.quaternion).invert().multiply(sole);
}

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

export function articulate(a,t,phase,amount,seed=0,run=0,lean=0,serving=false,brake=0){
  const k=Math.cos(phase),swing=Math.sin(phase),idle=Math.sin(t*1.73+seed);
  const weight=Math.sin(t*.83+seed);
  const step=Math.cos(phase+.37*run);
  const hips=.88+.0018*idle-amount*(.012+.069*step*step+.008*run);
  a.pivot.position.set((.031-.012*run)*swing*amount+.017*weight*(1-amount),hips,0);
  a.pivot.rotation.y=-k*(.092+.045*run)*amount-.03*weight*(1-amount);
  a.core.rotation.y=(.203+.107*run)*Math.cos(phase-.16)*amount+.024*idle;
  a.core.rotation.x=(.052+.16*run)*amount-.009*idle-.056*brake;
  a.core.rotation.z=-.046*amount*swing-.21*lean+.021*weight*(1-amount);
  a.head.rotation.set(.044+.021*Math.sin(t*1.43+seed)-.145*run+.022*amount*Math.sin(2*phase),
    Math.sin(t*.74+seed)*(.129-.093*amount)-.093*k*amount+.49*lean,.024*idle+.105*lean);
  if(a.head.tail){
    a.head.tail.rotation.x=.04+amount*(.14+.18*run+.13*Math.sin(2*phase-.48))-.16*brake;
    a.head.tail.rotation.z=.031*idle+.174*Math.sin(phase-.9)*amount+.33*lean;
  }
  const blink=(t+seed*3.3)%4.31;
  for(const eye of a.eyes)eye.scale.y=.13+.87*smooth(sat(Math.abs(blink-.1)*11));
  for(const leg of a.legs)stride(leg,phase,amount,run,a.pivot);
  if(a.board){
    const free=serving>.15;
    a.board.visible=!free;
    a.arms[0].palm.visible=free;
    a.arms[0].fist.visible=!free;
  }
  for(const {arm,elbow,wrist,s,grip} of a.arms){
    const arc=s*Math.cos(phase-.19)*amount;
    arm.rotation.z=s*((grip?.393:.126)+.018*idle+.05*amount+.04*swing*s*amount);
    arm.rotation.x=(grip?-.017:.136)+(grip?.119:.412+.17*run)*arc+.19*run;
    elbow.rotation.x=-(grip?.34:.32)-.026*idle+(grip?.03:.12)*arc-(grip?.13:.75)*run;
    wrist.rotation.y=s*.16;
    wrist.rotation.z=grip?-arm.rotation.z+.13*lean:.047*arc;
    wrist.rotation.x=grip?-arm.rotation.x-elbow.rotation.x-a.core.rotation.x+.098*amount*Math.sin(phase-.55)+.14*brake:.055*arc;
  }
  if(serving)serve(a,t,seed,Number(serving));
}
