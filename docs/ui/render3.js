// One batched mesh format for WebGL and the CPU path. Each vertex has xyz, sRGB and uv.
import {mobile} from './mesh3.js?v=20261226-aisle12';
import {characterSystem} from './characterSystem3.js?v=20261226-aisle12';
import {presets,interiorGLSL} from './lighting3.js?v=20261226-aisle12';
import {floorRelief} from './storeEnvironment3.js?v=20261226-aisle12';
import {Matrix4, Vector3, Frustum, OrthographicCamera} from './lib/three.core.min.js';
const mvp=new Matrix4(),clip=new Matrix4(),frustum=new Frustum(),center=new Vector3();
function prepare(cam,draws,lightweight=false,balanced=false) {
  cam.updateMatrixWorld();
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  frustum.setFromProjectionMatrix(clip);
  const visible=[];
  for(const b of draws){
    if((b.avatar&&b.gate?.rigged)||!b.node.visible || (b.gate&&!b.gate.visible))continue;
    center.copy(b.center).applyMatrix4(b.node.matrixWorld);
    if(!frustum.planes.every(p=>p.distanceToPoint(center)>=-b.radius))continue;
    const dist=center.distanceToSquared(cam.position);
    const far=b.fast&&(lightweight&&dist>(b.gate?.character?13.7:b.pic?25:19)
      ||balanced&&dist>(b.gate?.character?38:68));
    const visibleMesh=far?b.fast:b;
    // Front to back for early Z. The blended glass and floor shadows are last.
    visibleMesh.sortKey=b.node.sky?2e4:b.node.transparent?1e6-dist:b.node.floor?1e4:dist;
    visible.push(visibleMesh);
  }
  return visible;
}
function hardware(canvas,gl) {
  function link(vs,fs){
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  const program=link(`#version 300 es
  layout(location=0) in vec3 pos;
  layout(location=5) in vec3 rackOffset;
  layout(location=2) in vec2 uv;
  layout(location=3) in vec4 normalType;
  layout(location=4) in vec4 colorAO;
  uniform mat4 proj, sun, model;
  uniform float jaw;
  out vec3 shadowPos, world, normal, bindPos, hairAxis;
  out vec4 albedo;
  out vec2 vUv;
  flat out int kind;
  void main(){
    vec3 deformed=pos+rackOffset;
    deformed.y-=max(uv.x-1.,0.)*jaw;
    gl_Position=proj*vec4(deformed,1.0);
    world=(model*vec4(deformed,1.0)).xyz;
    normal=mat3(model)*(normalType.xyz*2.0-1.0);
    bindPos=pos;hairAxis=normalize(model[1].xyz);
    albedo=colorAO;
    kind=int(normalType.w*255.0+0.5);
    vUv=uv;
    shadowPos=(sun*vec4(pos+rackOffset,1.0)).xyz*0.5+0.5;
  }`,`#version 300 es
  precision highp float;
  in vec3 shadowPos, world, normal, bindPos, hairAxis;
  in vec4 albedo;
  in vec2 vUv;
  flat in int kind;
  uniform sampler2D pic, grain, relief;
  uniform highp sampler2DShadow depth;
  uniform vec3 light,eye,bagCenter;
  uniform float strength,opacity,rackLight;
  uniform bool night,detail,golden;
  out vec4 pixel;
  ${interiorGLSL}
  float shade(float incidence){
    if(strength==0.0||any(lessThan(shadowPos,vec3(0.001)))||any(greaterThan(shadowPos,vec3(0.999))))return 0.0;
    vec3 a=shadowPos-vec3(0.0,0.0,0.00012+0.00042*(1.0-incidence));
    vec2 d=0.83/vec2(textureSize(depth,0));
    float lit=texture(depth,a+vec3(d,0.0))+texture(depth,a-vec3(d,0.0));
    d.x=-d.x;
    lit+=texture(depth,a+vec3(d,0.0))+texture(depth,a-vec3(d,0.0));
    return (1.0-0.25*lit)*strength;
  }
  // Convert the authored sRGB palette to linear light. Canvas labels already
  // represent display colours and take the unlit path below.
  vec3 linearRGB(vec3 c){
    return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
  }
  vec3 displayRGB(vec3 x){
    x=max(vec3(0.),x);
    // Fitted ACES curve with a soft shoulder on the white awnings.
    x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
    return mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
  }
  float peak(float x){return max(x,0.);}
  vec3 environment(vec3 r,float rough){
    vec3 up=night?vec3(.12,.21,.4):vec3(.78,.95,1.19);
    if(golden)up=vec3(1.,.766,.56);
    vec3 floorLight=night?vec3(.28,.14,.085):vec3(.54,.399,.28);
    vec3 env=mix(floorLight,up,smoothstep(-.45-rough,.4+rough,r.y));
    float ledges=pow(peak(1.-abs(r.y-.23)),6.)*(1.-rough);
    return env+ledges*(night?vec3(.72,.46,.218):vec3(.91,.89,.76));
  }
  void main(){
    vec4 texel=texture(pic,vUv);
    vec3 base=texel.rgb*albedo.rgb;
    vec3 horizon=night?vec3(.136,.206,.358):golden?vec3(1.,.798,.589):vec3(.851,.921,.966);
    if(kind==20){
      vec3 dir=normalize(world-eye);
      float height=smoothstep(-.065,.51,dir.y);
      vec3 zenith=night?vec3(.027,.055,.149):golden?vec3(.408,.53,.79):vec3(.291,.653,.878);
      vec3 skyColor=mix(horizon,zenith,height);
      float disc=max(0.,dot(dir,normalize(vec3(-.52,golden?.17:.41,-1.))));
      if(!night)skyColor+=vec3(1.,.78,.44)*(.41*pow(disc,48.)+.53*pow(disc,1200.));
      pixel=vec4(skyColor,1.);return;
    }
    if(kind==19&&night){
      pixel=vec4(.957,.743,.49,1.);return;
    }
    if(kind==17){
      vec3 haze=horizon;
      pixel=vec4(mix(base*light,haze,.42*smoothstep(10.,35.,length(eye-world))),texel.a);
      return;
    }
    if(kind==16){
      pixel=vec4(base*(night?1.19:1.056)+vec3(.004,.016,.009),texel.a*opacity);
      return;
    }
    if(kind==0){pixel=vec4(base*light,texel.a*opacity);return;}
    vec3 n=normalize(normal+vec3(0.00001));
    vec3 v=normalize(eye-world);
    vec3 sunDir=normalize(vec3(-13.,golden?8.:21.,7.5));
    float distanceToEye=length(eye-world);
    if(kind==15){
      float edge=pow(1.-clamp(dot(n,v),0.,1.),5.);
      vec3 r=reflect(-v,n);
      vec3 tint=environment(r,.08)*vec3(.83,.936,1.);
      float glint=pow(peak(dot(r,sunDir)),70.);
      // Reflected mullions slide across the door when the camera moves.
      vec2 uv=vec2(abs(r.x)+abs(r.z)*.46,r.y);
      vec2 ribs=1.-smoothstep(vec2(.0),vec2(.045),abs(fract(uv*vec2(6.,5.))-.5));
      float glazing=(1.-max(ribs.x,ribs.y)*.38)*smoothstep(-.46,.4,r.y);
      float strip=ceiling(world,r,.13);
      float cabinet=step(14.45,abs(world.x))*(1.-step(2.5,world.y));
      float shine=.055+edge*.35+.043*glazing+glint*.14;
      pixel=vec4(tint+vec3(.33,.31,.27)*glazing+glint+.42*strip,
        shine*(1.-.36*cabinet)+.09*strip);
      return;
    }
    if(kind==8){
      vec3 haze=horizon;
      pixel=vec4(mix(base*light,haze,.49*smoothstep(10.,38.,distanceToEye)),1.);
      return;
    }
    if(!detail){
      float key=max(0.,dot(n,sunDir));
      float facing=1.-max(0.,dot(n,v));
      vec3 soft=base*(.72+.12*n.y+.34*key)+vec3(.043,.04,.032)*facing*facing;
      if(kind==5)soft+=base*fill(world,n)*.17;
      pixel=vec4(soft*light,texel.a*opacity);
      return;
    }
    bool cloth=kind==1||kind==11||kind==12;
    bool hair=kind==9,skin=kind==5,fruit=kind==3,stone=kind==4,metal=kind==6,cornea=kind==10;
    float rough=kind==18?.86:metal?.31:fruit?.37:stone?.33:cloth?.86:skin?.69:hair?.54:cornea?.18:kind==14?.67:.59;
    float occ=shade(peak(dot(n,sunDir)));
    float closeUp=1.-smoothstep(3.,11.,distanceToEye);
    if(detail&&closeUp>0.){
      // Coordinates are local to the moving bone. Grain does not swim over
      // skin and garments as the character travels through the market.
      vec2 st=stone?world.xz:bindPos.xy+bindPos.zz*vec2(.67,-.46);
      vec2 noise=texture(grain,st*(skin?5.8:stone?1.17:2.85)).rg-.5;
      rough+=noise.y*.147;
      float ripple=0.;
      if(cloth||hair||kind==13){
        float frequency=kind==11?246.:kind==12?184.:hair?278.:kind==13?142.:218.;
        if(kind==11)st.y+=st.x*.47;
        vec2 bands=st*frequency;
        float resolve=1.-smoothstep(.21,.61,max(fwidth(bands.x),fwidth(bands.y)));
        vec2 thread=sin(bands*6.2831853);
        ripple=(hair?thread.x:thread.x*thread.y)*resolve;
        base*=1.+ripple*(hair?.136:.096);
      }
      if(skin){
        float tzone=(1.-smoothstep(.009,.032,abs(bindPos.x)))*smoothstep(.062,.09,bindPos.z);
        rough-=.066*tzone;
        base*=1.+.047*noise.x;
      }
      if(cloth){
        float folds=sin(67.*st.y+4.4*sin(st.x*13.)+sin(st.y*23.));
        n=normalize(n+.038*closeUp*vec3(.4*folds,folds,0.));
        base*=1.+.034*folds*closeUp;
      }
      if(kind==7){
        float fibre=texel.g-texel.b;
        rough=clamp(.53+.42*fibre+.09*noise.x,.35,.85);
        n=normalize(n+vec3(fibre*.083,noise.y*.058,.012)*closeUp);
      }
      if(stone&&world.y<.04){
        vec3 tile=texture(relief,(world.xz+vec2(.6,0.))/1.2).rgb;
        rough=tile.b;
        n.xz+=(tile.rg-.5)*.29;
        vec2 f=fract((world.xz+vec2(.6,0.))/1.2);
        vec2 grout=(smoothstep(.0,.008,f)-smoothstep(.992,1.,f));
        vec2 slope=step(f,vec2(.008))-step(vec2(.992),f);
        n.xz+=slope*.071;
        base*=.932+.068*grout.x*grout.y;
        rough+=.33*(1.-grout.x*grout.y);
      }
      float strengthBump=skin?.048:fruit?.087:stone?.019:.061;
      n=normalize(n+closeUp*strengthBump*vec3(noise.x+ripple,noise.y-ripple,noise.y));
      base*=1.+noise.x*closeUp*(kind==13?.17:fruit?.119:stone?.033:.056);
    }
    float nv=clamp(dot(n,v),.001,1.);
    vec3 diffuse=linearRGB(base);
    vec3 bounce=environment(n,1.)*mix(.69,.91,n.y*.5+.5);
    vec3 direct=vec3(.817,.731,.624)*(1.-occ);
    if(golden)direct=vec3(1.45,.714,.262)*(1.-occ);
    vec3 l=sunDir;
    if(night){
      float x=abs(world.x)<4.85?2.55:7.15;
      float z=world.z< -3.1?-5.5:world.z<3.05?-.7:world.z<9.05?6.8:11.3;
      vec3 ray=vec3(sign(world.x+.001)*x,4.2,z)-world;
      float pool=1./(1.+.192*dot(ray.xz,ray.xz));
      direct=vec3(1.,.606,.295)*pool;
      bounce+=vec3(.207,.123,.067)*pool;
      l=normalize(ray);
    }
    if(night&&world.z>14.8){
      vec2 delta=vec2(abs(world.x)-6.973,world.z-21.333);
      float pool=exp(-.132*dot(delta,delta));
      vec2 shop=vec2(max(0.,abs(world.x)-5.75),world.z-16.3);
      float canopy=exp(-.394*dot(shop,shop));
      direct=vec3(.138,.185,.324)+pool*vec3(1.02,.802,.54)+canopy*vec3(1.31,.768,.32);
      l=normalize(vec3(-sign(world.x)*delta.x,5.04-world.y,-delta.y));
      bounce+=vec3(.168,.108,.062)*(canopy+pool);
    }
    // Diffuse daylight through the timber rafters, warm spill from shelf strips.
    float inside=(1.-smoothstep(14.4,15.2,abs(world.x)))*
      (1.-smoothstep(11.15,11.75,abs(world.z-3.285)));
    if(detail&&inside>.001){
      vec2 roofHit=world.xz+sunDir.xz*((6.19-world.y)/sunDir.y);
      vec2 bay=abs(fract((roofHit-vec2(0.,3.3))/vec2(4.,4.9)+.5)-.5);
      float penumbra=.025+.009*peak(6.-world.y);
      vec2 rays=smoothstep(vec2(.008),vec2(penumbra),bay);
      float beam=1.-rays.x*rays.y;
      if(!night){
        direct*=1.-inside*beam*.485;
        bounce+=vec3(.022,.031,.026)*inside;
      }
      bounce+=aisleLight(world,n)*inside;
      float edgeLight=exp(-abs(abs(world.x)-3.75)*.77-abs(world.z-1.86)*.84);
      bounce+=vec3(.26,.149,.061)*edgeLight*inside*(night?1.:.48);
    }
    if(world.z< -8.34&&abs(world.x)<4.){
      vec3 ray=vec3(0.,2.69,-13.03)-world;
      float spill=1./(1.+.42*dot(ray,ray));
      vec3 workLight=vec3(1.,.836,.593)*spill;
      bounce+=workLight*(night?1.27:.37);
      direct+=workLight*(night?2.1:.69);
      if(night)l=normalize(ray+vec3(.0,.03,.0));
    }
    float nl=peak(dot(n,l));
    vec3 h=normalize(v+l);
    float nh=peak(dot(n,h)),vh=peak(dot(v,h));
    vec3 wrap=vec3(nl);
    if(skin){
      wrap=mix(wrap,vec3(.98,.66,.48)*peak((dot(n,l)+.51)/1.51),.48);
      float keyFill=fill(world,n);
      bounce+=vec3(.112,.077,.067)+vec3(.45,.397,.34)*keyFill;
      occ*=1.-.73*keyFill;
    }
    // GGX distribution, Schlick visibility/Fresnel and rough skylight.
    rough=clamp(rough,.16,.99);
    float a=rough*rough,k=(rough+1.)*(rough+1.)*.125;
    float q=nh*nh*(a*a-1.)+1.;
    float D=a*a/(3.14159*q*q);
    float V=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
    vec3 f0=metal?diffuse*.83:vec3(skin?.028:cornea?.067:cloth?.017:.037);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
    vec3 glint=F*D*V*nl*direct;
    float rim=pow(1.-nv,4.);
    vec3 sky=environment(reflect(-v,n),rough);
    vec3 reflection=sky*(f0+rim*(1.-f0))*(1.-rough)*(stone?.39:hair?.14:metal?.72:.127);
    if(metal||stone)reflection+=ceiling(world,reflect(-v,n),rough)*vec3(1.,.94,.8)
      *(metal?.33:.078)*inside*(1.-rough);
    if(rackLight!=0.){
      // Cool white refrigerator LEDs and warm strips under timber shelves.
      // The broad source lights upward normals and reflects as a thin line.
      vec3 led=rackLight<0.?vec3(.74,.935,1.):vec3(1.,.825,.564);
      float facing=smoothstep(-.66,.98,n.y);
      float falloff=.5+.5*clamp((bindPos.y+.106)/.212,0.,1.);
      bounce+=led*falloff*facing*(night?.64:.27);
      vec3 r=reflect(-v,n);
      float streak=1.-smoothstep(.013,.162+rough*.24,abs(r.y-.817));
      reflection+=led*streak*falloff*(1.-rough)*(fruit||metal?.37:.14);
    }
    if(hair){
      vec3 tangent=normalize(hairAxis-n*dot(n,hairAxis)+vec3(.001));
      float band=1.-abs(dot(h,tangent)-.075);
      float sheen=pow(peak(1.-abs(dot(h,tangent)+.136)),25.);
      glint=glint*.14+direct*nl*(.068*pow(peak(band),10.)+.037*sheen);
      reflection+=sky*vec3(.062,.043,.027)*rim;
    }
    if(stone&&detail&&world.y<.04&&inside>.001){
      // Rough reflections of skylight bays and pendant lights on the tiled floor.
      vec3 r=reflect(-v,n);
      vec2 hit=world.xz+r.xz*(4.15/max(.12,r.y));
      vec2 spread=abs(hit-vec2(hit.x<0.?-2.55:2.55,3.3));
      spread.x=min(spread.x,abs(abs(hit.x)-7.15));
      spread.y=abs(mod(spread.y+4.45,4.45)-2.225);
      float pool=exp(-dot(spread,spread)*1.45)*(1.-smoothstep(8.,11.,abs(hit.x)));
      float soft=1.-smoothstep(4.,14.,distanceToEye);
      vec2 tracks=world.xz+r.xz*(6./max(.12,r.y));
      float strip=1.-smoothstep(.04,.34,abs(mod(abs(tracks.x)+1.,4.)-2.));
      strip*=(1.-smoothstep(2.,2.42,abs(mod(tracks.y-.85,4.9)-2.45)))*
        (1.-smoothstep(14.1,15.,abs(tracks.x)))*(1.-smoothstep(10.9,11.7,abs(tracks.y-3.3)));
      reflection+=vec3(1.,.89,.68)*strip*soft*inside*(night?.21:.057);
      reflection+=vec3(1.,.66,.29)*pool*soft*(night?.49:.127)*inside;
    }
    if(cloth)reflection+=sky*rim*.071;
    if(skin){
      float scatter=pow(peak(dot(v,-l)),3.)*rim;
      bounce+=vec3(.244,.087,.031)*scatter;
      reflection+=vec3(.043,.028,.014)*rim;
    }
    vec3 radiance=diffuse*(bounce*(1.-.21*occ)+direct*wrap)*albedo.a*(metal?.36:1.);
    radiance+=glint+reflection;
    if(stone&&abs(world.y-.942)<.003&&bagCenter.y>0.){
      vec2 edge=max(abs(world.xz-bagCenter.xz)-vec2(.17,.16),vec2(0.));
      float contact=exp(-dot(edge,edge)*205.)*(1.-smoothstep(.134,.31,bagCenter.y-world.y));
      radiance*=1.-.58*contact;
    }
    vec3 color=displayRGB(radiance*(night?.769:stone?.765:.916));
    float mist=.27*smoothstep(14.,36.,distanceToEye)+.73*smoothstep(30.,59.,distanceToEye);
    pixel=vec4(mix(color,horizon,mist),texel.a*opacity);
  }`);
  const caster=link(`#version 300 es
  layout(location=0) in vec3 pos;
  layout(location=5) in vec3 rackOffset;
  uniform mat4 toSun;
  void main(){gl_Position=toSun*vec4(pos+rackOffset,1.0);}`,`#version 300 es
  precision highp float;
  void main(){}`);
  const sun=new OrthographicCamera(-22,22,21,-21,2,67);
  const sunClip=new Matrix4();
  let shadowPeriod;
  function positionSun(golden){
    if(shadowPeriod===golden)return;
    shadowPeriod=golden;cachedDraws=null;
    sun.position.set(-13,golden?8:21,7.5).normalize().multiplyScalar(34);
    sun.position.z+=5.9;sun.lookAt(0,0,5.9);sun.updateMatrixWorld();
    sunClip.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
  }
  const maxSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  // Keep the fixed stall shadows in a depth renderbuffer on desktop.
  // One depth blit replaces all their caster draws until visibility changes.
  let saved=null,staticDepth=null,cachedDraws=null,mask=-1;
  function releaseCache(){
    if(saved)gl.deleteFramebuffer(saved);
    if(staticDepth)gl.deleteRenderbuffer(staticDepth);
    saved=staticDepth=cachedDraws=null;mask=-1;
  }
  function prepareCache(){
    if(saved)return;
    saved=gl.createFramebuffer();staticDepth=gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,saved);
    gl.bindRenderbuffer(gl.RENDERBUFFER,staticDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,shadowSize,shadowSize);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,staticDepth);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)releaseCache();
  }
  let shadowSize=0;
  function resizeShadow(size){
    size=Math.min(size,maxSize);
    if(size===shadowSize)return;
    releaseCache();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,depth);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    shadowSize=size;
  }
  const depth=gl.createTexture(),fb=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depth);
  resizeShadow(mobile?1:2048);
  for(const [key,v] of [
    [gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],
    [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]
  ])gl.texParameteri(gl.TEXTURE_2D,key,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,'depth'),1);
  const uniform=k=>gl.getUniformLocation(program,k);
  const proj=uniform('proj'),light=uniform('light'),shadowMat=uniform('sun'),weight=uniform('strength');
  const rackLight=uniform('rackLight'),bagCenter=uniform('bagCenter');
  const toSun=gl.getUniformLocation(caster,'toSun');
  const model=uniform('model'),eye=uniform('eye'),nightMode=uniform('night'),goldenMode=uniform('golden'),detail=uniform('detail');
  const noise=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,noise);
  const values=new Uint8Array(256*256*2);
  let seed=147;
  for(let j=0;j<values.length;j++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    values[j]=seed>>>24;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,256,256,0,gl.RG,gl.UNSIGNED_BYTE,values);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(uniform('grain'),2);gl.activeTexture(gl.TEXTURE0);
  const relief=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,relief);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,floorRelief());
  gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(uniform('relief'),3);
  gl.activeTexture(gl.TEXTURE0);
  const opacity=uniform('opacity'),jaw=uniform('jaw');
  const texes=new Map();
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso=aniso?gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT):1;
  let rigs,filter=0,actors=[],rigsStarted=false;
  function filtering(quality){
    const value=Math.min(maxAniso,presets[quality].anisotropy);
    if(!aniso||value===filter)return;
    filter=value;
    for(const texture of [...texes.values(),relief]){
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,filter);
    }
  }
  let streamWidth=0;
  function texture(pic){
    const changed=pic?.sample?.();
    if(texes.has(pic)){
      const tex=texes.get(pic);
      if(changed){
        gl.bindTexture(gl.TEXTURE_2D,tex);
        if(pic.stream&&pic.width!==streamWidth){
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
          streamWidth=pic.width;
        }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,pic);
      }
      return tex;
    }
    const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    if(pic)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    if(pic?.stream)streamWidth=pic.width;
    else gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,pic?.stream?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
    if(pic&&aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,filter);
    texes.set(pic,tex);return tex;
  }
  const buffers=new Map(),objects=[];
  function allocate(){
    const buffer=gl.createBuffer();objects.push(buffer);return buffer;
  }
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function bind(b){
      if(!buffers.has(b.data)){
        const vao=gl.createVertexArray();gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,allocate());gl.bufferData(gl.ARRAY_BUFFER,b.data,gl.STATIC_DRAW);
        const bytes=(b.stride||8)*4;
        gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,bytes,0);
        gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,bytes,bytes-8);
        gl.bindBuffer(gl.ARRAY_BUFFER,allocate());gl.bufferData(gl.ARRAY_BUFFER,b.surface,gl.STATIC_DRAW);
        for(const i of [3,4]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.UNSIGNED_BYTE,true,8,(i-3)*4)}
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,allocate());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.idx,gl.STATIC_DRAW);
        buffers.set(b.data,vao);
      }
      gl.bindVertexArray(buffers.get(b.data));
  }
  const glow=link(`#version 300 es
    layout(location=0) in vec4 bulb;
    uniform mat4 vp;
    uniform float size;
    void main(){
      vec4 p=vp*vec4(bulb.xyz,1.);
      p.z-=.039/max(.25,p.w);
      gl_Position=p;
      gl_PointSize=clamp(bulb.w*size/max(p.w,.2),1.,200.);
    }`,`#version 300 es
    precision highp float;
    uniform float power;
    out vec4 pixel;
    void main(){
      vec2 uv=gl_PointCoord*2.-1.;
      float d=dot(uv,uv);
      pixel=vec4(1.,.686,.314,power*max(0.,exp(-4.6*d)-.011));
    }`);
  const glowArray=gl.createVertexArray(),bulbs=allocate();
  const glowVP=gl.getUniformLocation(glow,'vp'),glowSize=gl.getUniformLocation(glow,'size'),power=gl.getUniformLocation(glow,'power');
  gl.bindVertexArray(glowArray);gl.bindBuffer(gl.ARRAY_BUFFER,bulbs);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
  function halo(cam,visible,night){
    const lights=new Set(),points=[];
    for(const {node} of visible)if(node.bulbs)lights.add(node.bulbs);
    for(const row of lights)for(const point of row)points.push(...point);
    if(!points.length)return;
    gl.useProgram(glow);gl.bindVertexArray(glowArray);gl.bindBuffer(gl.ARRAY_BUFFER,bulbs);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STREAM_DRAW);
    gl.uniformMatrix4fv(glowVP,false,clip.elements);
    gl.uniform1f(glowSize,canvas.height*cam.projectionMatrix.elements[5]);
    gl.uniform1f(power,night?.43:.156);
    gl.depthMask(false);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,0,points.length/4);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  // A batch is built after visibility, stock and LOD selection. The per-item
  // node survives for pickup, IK, and the CPU path. Each SKU occupies a single
  // oriented stand so instance translations can stay in its local axes.
  const rackBuffer=allocate();
  const batches=new Map();
  function collect(b){
    if(!b.node.repeatSku)return false;
    const key=b.node.repeatSku+'/'+b.idx.length;
    let batch=batches.get(key);
    if(!batch){
      batch={locations:new Float32Array(48),count:0};
      batches.set(key,batch);
    }
    if(!batch.count)batch.first=b;
    const base=batch.first.node.rackPosition,p=b.node.rackPosition;
    if(batch.count*3===batch.locations.length){
      const larger=new Float32Array(batch.locations.length*2);
      larger.set(batch.locations);batch.locations=larger;
    }
    const i=batch.count++*3;
    batch.locations[i]=p.x-base.x;batch.locations[i+1]=p.y-base.y;batch.locations[i+2]=p.z-base.z;
    return true;
  }
  function send(b,batch){
    const type=b.idx.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
    if(!batch)return gl.drawElements(gl.TRIANGLES,b.idx.length,type,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,rackBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,batch.locations,gl.STREAM_DRAW);
    gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,3,gl.FLOAT,false,12,0);
    gl.vertexAttribDivisor(5,1);
    gl.drawElementsInstanced(gl.TRIANGLES,b.idx.length,type,0,batch.count);
    gl.vertexAttribDivisor(5,0);gl.disableVertexAttribArray(5);
    batch.count=0;
  }
  return {gpu:true,attach(roster){
    actors=roster;
    rigs?.dispose();rigs=null;rigsStarted=false;
  },invalidate(pic){
    const tex=texes.get(pic);if(tex)gl.deleteTexture(tex);texes.delete(pic);
    // A price strip can change because a physical unit appeared or left the rack.
    if(!pic?.displayOnly)cachedDraws=null;
  },draw(cam,draws,night,quality='auto',moving=false,golden=false){
    // The articulated in-scene models already support walking, shirts and hand IK.
    // Avoid a second rig, ten model downloads and another renderer on touch devices.
    if(actors.length&&!rigsStarted&&!mobile){
      rigsStarted=true;rigs=characterSystem(canvas,gl,actors,maxAniso);
    }
    const fast=quality==='low'||(moving&&quality==='auto');
    filtering(quality);positionSun(golden);
    const sunOn=shadows&&!night&&presets[quality].shadow>0;
    const desktop=!mobile&&canvas.clientWidth>=768;
    if(mobile&&!sunOn&&shadowSize>1){
      resizeShadow(1);gl.activeTexture(gl.TEXTURE0);
    }
    if(shadowSize>2048&&(quality!=='ultra'||!desktop)){
      resizeShadow(2048);gl.activeTexture(gl.TEXTURE0);
    }
    if(saved&&(quality!=='auto'||!desktop))releaseCache();
    if(sunOn){
      resizeShadow(mobile?1024:desktop?presets[quality].shadow:2048);
      gl.activeTexture(gl.TEXTURE0);
      if(desktop&&quality==='auto')prepareCache();
      gl.useProgram(caster);
      gl.viewport(0,0,shadowSize,shadowSize);
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.34,1.1);
      function shadowDraw(b,batch){
        bind(b);gl.uniformMatrix4fv(toSun,false,mvp.multiplyMatrices(sunClip,b.node.matrixWorld).elements);
        send(b,batch);
      }
      function cast(dynamic){
        for(const full of draws){
          const gate=full.gate;
          if(!gate||!!gate.character!==dynamic||!gate.visible||!full.node.visible||gate.noShadow||full.node.noShadow||full.node.transparent)continue;
          const b=dynamic&&quality==='ultra'?full:full.fast||full;
          if(!collect(b))shadowDraw(b);
        }
        for(const batch of batches.values())if(batch.count)shadowDraw(batch.first,batch);
      }
      let visibleMask=0;
      if(saved){
        const gates=new Set();
        for(const b of draws)if(b.gate&&!b.gate.noShadow&&!b.gate.character)gates.add(b.gate);
        for(const g of gates)visibleMask=2*visibleMask+Number(g.visible);
      }
      if(!saved||cachedDraws!==draws||mask!==visibleMask){
        gl.bindFramebuffer(gl.FRAMEBUFFER,saved||fb);
        gl.clear(gl.DEPTH_BUFFER_BIT);cast(false);
        if(saved){cachedDraws=draws;mask=visibleMask}
      }
      if(saved){
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,saved);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);
        gl.blitFramebuffer(0,0,shadowSize,shadowSize,0,0,shadowSize,shadowSize,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
      }
      cast(true);
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    gl.useProgram(program);
    gl.uniform1i(nightMode,night?1:0);gl.uniform1i(goldenMode,golden?1:0);
    const bag=actors.find(a=>a.body.visible&&a.subject?.stage==='pay'&&a.paperBag?.visible);
    if(bag){
      center.setFromMatrixPosition(bag.paperBag.matrixWorld);
      gl.uniform3f(bagCenter,center.x,center.y,center.z);
    }else gl.uniform3f(bagCenter,0,0,0);
    gl.uniform1i(detail,quality==='low'?0:1);
    gl.uniform3f(eye,cam.position.x,cam.position.y,cam.position.z);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(rigs?.ready){
      // Draw opaque skins into the same depth buffer first. The stock caster
      // retains the cheap articulated proxy. Restore the raw GL bindings.
      gl.bindVertexArray(null);
      const ok=rigs.draw(cam,night,golden,quality);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      for(const [unit,map] of [[gl.TEXTURE1,depth],[gl.TEXTURE2,noise],[gl.TEXTURE3,relief]]){
        gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,map);
      }
      gl.activeTexture(gl.TEXTURE0);
      if(!ok)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    }
    const visible=prepare(cam,draws,fast,quality==='auto');
    visible.sort((a,b)=>a.sortKey-b.sortKey);
    gl.disable(gl.BLEND);
    function paint(b,batch){
      if(b.node.sky)b.node.matrixWorld.setPosition(cam.position);
      gl.uniform1f(opacity,b.node.opacity??1);gl.uniform1f(jaw,b.node.jaw||0);
      bind(b);gl.bindTexture(gl.TEXTURE_2D,texture(b.pic));
      gl.uniform1f(rackLight,b.node.rackLight||0);
      gl.uniform1f(weight,sunOn?(b.node.floor?.83:b.gate?.character?.54:b.gate?.75:0):0);
      gl.uniformMatrix4fv(model,false,b.node.matrixWorld.elements);
      gl.uniformMatrix4fv(shadowMat,false,mvp.multiplyMatrices(sunClip,b.node.matrixWorld).elements);
      gl.uniform3fv(light,night?b.dark:golden?[1.067,.926,.776]:[1,1,1]);
      gl.uniformMatrix4fv(proj,false,mvp.multiplyMatrices(clip,b.node.matrixWorld).elements);
      send(b,batch);
    }
    let i=0;
    for(;i<visible.length&&!visible[i].node.transparent;i++){
      if(!collect(visible[i]))paint(visible[i]);
    }
    for(const batch of batches.values())if(batch.count)paint(batch.first,batch);
    gl.enable(gl.BLEND);gl.depthMask(false);
    for(;i<visible.length;i++)paint(visible[i]);
    halo(cam,visible,night);
    gl.depthMask(true);
  },dispose(){
    rigs?.dispose();releaseCache();
    gl.deleteVertexArray(glowArray);gl.deleteProgram(glow);
    for(const vao of buffers.values())gl.deleteVertexArray(vao);
    for(const b of objects)gl.deleteBuffer(b);
    for(const t of [...texes.values(),noise,relief,depth])gl.deleteTexture(t);
    gl.deleteFramebuffer(fb);gl.deleteProgram(program);gl.deleteProgram(caster);
    batches.clear();buffers.clear();objects.length=0;texes.clear();
  }};
}

// Z-buffer rasterizer. Static models are lit once in world space. Textures use
// perspective-correct interpolation, with a bilinear sample for signs and tiles.
function software(canvas){
  const ctx=canvas.getContext('2d');
  let W,H,frame,zbuf,rgba,fastSurface,opacity=1;
  let screen=new Float32Array(0);
  // A restored context may only offer 2D. Rebuild CPU colours once for
  // visible compact packets, without repeating the scene build.
  const expanded=new WeakMap();
  function cpuVertices(b){
    if(b.stride!==5)return b.data;
    if(expanded.has(b.data))return expanded.get(b.data);
    const out=new Float32Array(b.surface.length);
    for(let i=0,j=0;i<out.length;i+=8,j+=5){
      out[i]=b.data[j];out[i+1]=b.data[j+1];out[i+2]=b.data[j+2];
      for(let k=3;k<6;k++)out[i+k]=b.surface[i+k+1];
      out[i+6]=b.data[j+3];out[i+7]=b.data[j+4];
    }
    expanded.set(b.data,out);
    return out;
  }
  const pics=new Map();
  function picture(c){
    if(!c)return null;
    if(c.sample?.())pics.delete(c);
    if(!pics.has(c))pics.set(c,{w:c.width,h:c.height,rgba:c.getContext('2d').getImageData(0,0,c.width,c.height).data});
    return pics.get(c);
  }
  const near=.095;
  function vertex(v,i,x,y,z,r,g,b,u,t){
    const q=1/z;
    v[i]=W*.5*(1+x*q);v[i+1]=H*.5*(1-y*q);v[i+2]=q;
    v[i+3]=r;v[i+4]=g;v[i+5]=b;v[i+6]=u*q;v[i+7]=t*q;
  }
  function tri(v,a,b,c,tex){
    const X=v[a], Y=v[a+1], B=v[b], C=v[c], D=v[b+1], E=v[c+1];
    const dx1=B-X,dy1=D-Y,dx2=C-X,dy2=E-Y;
    const det=dx1*dy2-dx2*dy1;
    if(det>=-.0001)return;
    const y0=Math.max(0,Math.ceil(Math.min(Y,D,E)-.5)),y1=Math.min(H-1,Math.floor(Math.max(Y,D,E)-.5));
    if(y1<y0||Math.max(X,B,C)<0||Math.min(X,B,C)>W)return;
    const bx=dy2/det,by=-dx2/det,cx=-dy1/det,cy=dx1/det;
    const za=v[a+2],zb=v[b+2]-za,zc=v[c+2]-za;
    const ra=v[a+3],rb=v[b+3]-ra,rc=v[c+3]-ra;
    const ga=v[a+4],gb=v[b+4]-ga,gc=v[c+4]-ga;
    const ba=v[a+5],bb=v[b+5]-ba,bc=v[c+5]-ba;
    const ua=v[a+6],ub=v[b+6]-ua,uc=v[c+6]-ua;
    const ta=v[a+7],tb=v[b+7]-ta,tc=v[c+7]-ta;
    const xlo=Math.max(0,Math.ceil(Math.min(X,B,C)-.5)),xhi=Math.min(W-1,Math.floor(Math.max(X,B,C)-.5));
    const staticColor=!tex&&rb===0&&rc===0&&gb===0&&gc===0&&bb===0&&bc===0;
    for(let y=y0;y<=y1;y++){
      const sy=y+.5;
      let l=xlo,h=xhi;
      if(xhi-xlo>14){
        let left=1e12,right=-1e12;
        if((Y<=sy)!==(D<=sy)){left=right=X+dx1*(sy-Y)/dy1}
        if((Y<=sy)!==(E<=sy)){const x=X+dx2*(sy-Y)/dy2;left=Math.min(left,x);right=Math.max(right,x)}
        if((D<=sy)!==(E<=sy)){const x=B+(C-B)*(sy-D)/(E-D);left=Math.min(left,x);right=Math.max(right,x)}
        l=Math.max(l,Math.ceil(left-.5001));h=Math.min(h,Math.floor(right-.4999));
      }
      let j=bx*(l+.5-X)+by*(sy-Y),k=cx*(l+.5-X)+cy*(sy-Y);
      for(let x=l,at=y*W+l;x<=h;x++,at++,j+=bx,k+=cx){
        if(j<-.00002||k<-.00002||j+k>1.00002)continue;
        const z=za+zb*j+zc*k;
        if(z<=zbuf[at])continue;
        const p=at*4;
        if(staticColor){
          rgba[p]=ra;rgba[p+1]=ga;rgba[p+2]=ba;rgba[p+3]=255;zbuf[at]=z;continue;
        }
        let r=ra+rb*j+rc*k,g=ga+gb*j+gc*k,bl=ba+bb*j+bc*k;
        if(tex){
          const w=tex.w;
          const u=Math.max(0,Math.min(w-1.001,(ua+ub*j+uc*k)/z*(w-1)));
          const t=Math.max(0,Math.min(tex.h-1.001,(ta+tb*j+tc*k)/z*(tex.h-1)));
          if(fastSurface){
            const n=(((t+.5)|0)*w+((u+.5)|0))*4;
            rgba[p]=tex.rgba[n]*r/255;rgba[p+1]=tex.rgba[n+1]*g/255;
            rgba[p+2]=tex.rgba[n+2]*bl/255;rgba[p+3]=255;
            zbuf[at]=z;continue;
          }
          const i=u|0,m=t|0,fx=u-i,fy=t-m,n=(m*w+i)*4;
          const raw=tex.rgba,n2=n+4*w;
          const f00=(1-fx)*(1-fy),f10=fx*(1-fy),f01=(1-fx)*fy,f11=fx*fy;
          const alpha=opacity*raw[n+3]/255;
          if(alpha<=0)continue;
          r=(raw[n]*f00+raw[n+4]*f10+raw[n2]*f01+raw[n2+4]*f11)*r/255;
          g=(raw[n+1]*f00+raw[n+5]*f10+raw[n2+1]*f01+raw[n2+5]*f11)*g/255;
          bl=(raw[n+2]*f00+raw[n+6]*f10+raw[n2+2]*f01+raw[n2+6]*f11)*bl/255;
          if(alpha<1){r=r*alpha+rgba[p]*(1-alpha);g=g*alpha+rgba[p+1]*(1-alpha);bl=bl*alpha+rgba[p+2]*(1-alpha)}
        }
        rgba[p]=r;rgba[p+1]=g;rgba[p+2]=bl;rgba[p+3]=255;zbuf[at]=z;
      }
    }
  }
  // Clip triangles crossing the near plane before the perspective divide.
  const tmp=new Float32Array(32),p=new Float32Array(8);
  function clipped(v,a,b,c,tex){
    let n=0,prev=c;
    for(const cur of [a,b,c]){
      const behind=v[cur+2]<0;
      if(behind!==(v[prev+2]<0)){
        const i=behind?cur:prev, j=behind?prev:cur;
        const z=v[i+2]+near+1e-6,end=1/v[j+2],t=(near-z)/(end-z);
        p[0]=v[i]+((v[j]*2/W-1)*end-v[i])*t;
        p[1]=v[i+1]+((1-v[j+1]*2/H)*end-v[i+1])*t;
        for(let k=3;k<8;k++)p[k]=v[i+k]+(v[j+k]*(k>5?end:1)-v[i+k])*t;
        vertex(tmp,n,p[0],p[1],near,p[3],p[4],p[5],p[6],p[7]); n+=8;
      }
      if(!behind){for(let k=0;k<8;k++)tmp[n++]=v[cur+k]}
      prev=cur;
    }
    if(n>=24)tri(tmp,0,8,16,tex);
    if(n===32)tri(tmp,0,16,24,tex);
  }
  return {gpu:false,invalidate(pic){pics.delete(pic)},dispose(){pics.clear()},draw(cam,draws,night,quality='auto',moving=false,golden=false){
    const fast=moving||quality==='low';
    if(W!==canvas.width||H!==canvas.height){
      W=canvas.width;H=canvas.height;frame=ctx.createImageData(W,H);rgba=frame.data;zbuf=new Float32Array(W*H);
    }else{zbuf.fill(0);rgba.fill(0)}
    const visible=prepare(cam,draws,fast,quality==='auto');
    // Hide the floor behind foreground geometry before sampling the large tile texture.
    const rank=b=>b.node.transparent?4:b.node.floor?3:b.radius>6?2:b.gate?.character?0:1;
    visible.sort((a,b)=>rank(a)-rank(b));
    for(const b of visible){
      if(b.node.pane||b.node.sky)continue;
      opacity=b.node.opacity??1;
      fastSurface=!!(fast&&quality!=='ultra'&&b.node.floor);
      const e=mvp.multiplyMatrices(clip,b.node.matrixWorld).elements;
      const t=cpuVertices(b),ix=b.idx,tex=picture(b.pic),light=night?b.dark:golden?[1.067,.926,.776]:[1,1,1];
      if(screen.length<t.length)screen=new Float32Array(t.length);
      const v=screen;
      for(let i=0;i<t.length;i+=8){
        const x=t[i],y=t[i+1]-(b.node.jaw||0)*Math.max(0,t[i+6]-1),z=t[i+2];
        const cx=e[0]*x+e[4]*y+e[8]*z+e[12],cy=e[1]*x+e[5]*y+e[9]*z+e[13],cw=e[3]*x+e[7]*y+e[11]*z+e[15];
        if(cw<near){
          v[i]=cx;v[i+1]=cy;v[i+2]=cw-near-1e-6;
          v[i+3]=t[i+3]*light[0];v[i+4]=t[i+4]*light[1];v[i+5]=t[i+5]*light[2];v[i+6]=t[i+6];v[i+7]=t[i+7];
        }else vertex(v,i,cx,cy,cw,t[i+3]*light[0],t[i+4]*light[1],t[i+5]*light[2],t[i+6],t[i+7]);
      }
      for(let i=0;i<ix.length;i+=3){
        const a=ix[i]*8,j=ix[i+1]*8,k=ix[i+2]*8;
        if(v[a+2]<0||v[j+2]<0||v[k+2]<0){
          if(v[a+2]>0||v[j+2]>0||v[k+2]>0)clipped(v,a,j,k,tex);
        }else tri(v,a,j,k,tex);
      }
    }
    ctx.putImageData(frame,0,0);
  }};
}
export function renderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:!mobile});
  try{return gl?hardware(canvas,gl):software(canvas)}
  catch(err){
    if(!gl)throw err;
    // A canvas with a failed GL context cannot be reused for a 2D context.
    console.warn('Không khởi tạo được WebGL 2. Đang chuyển sang CPU.',err);
    const fallback=document.createElement('canvas');
    fallback.className='market-fallback';canvas.before(fallback);
    const cpu=software(fallback);
    return {...cpu,draw(...args){
      if(fallback.width!==canvas.width)fallback.width=canvas.width;
      if(fallback.height!==canvas.height)fallback.height=canvas.height;
      cpu.draw(...args);
    },dispose(){cpu.dispose();fallback.remove()}};
  }
}
