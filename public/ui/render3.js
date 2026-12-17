// One batched mesh format for WebGL and the CPU path. Each vertex has xyz, sRGB and uv.
import {Matrix4, Vector3, Frustum, OrthographicCamera} from './lib/three.core.min.js';
const mvp=new Matrix4(),clip=new Matrix4(),frustum=new Frustum(),center=new Vector3();
function prepare(cam,draws,lightweight=false) {
  cam.updateMatrixWorld();
  clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  frustum.setFromProjectionMatrix(clip);
  const visible=[];
  for(const b of draws){
    if(!b.node.visible || (b.gate&&!b.gate.visible))continue;
    center.copy(b.center).applyMatrix4(b.node.matrixWorld);
    if(!frustum.planes.every(p=>p.distanceToPoint(center)>=-b.radius))continue;
    const far=lightweight&&b.fast&&center.distanceToSquared(cam.position)>(b.gate?.character?6.25:b.pic?21:17);
    visible.push(far?b.fast:b);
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
  layout(location=2) in vec2 uv;
  layout(location=3) in vec4 normalType;
  layout(location=4) in vec4 colorAO;
  uniform mat4 proj, sun, model;
  out vec3 shadowPos, world, normal;
  out vec4 albedo;
  out vec2 vUv;
  flat out int kind;
  void main(){
    gl_Position=proj*vec4(pos,1.0);
    world=(model*vec4(pos,1.0)).xyz;
    normal=mat3(model)*(normalType.xyz*2.0-1.0);
    albedo=colorAO;
    kind=int(normalType.w*255.0+0.5);
    vUv=uv;
    shadowPos=(sun*vec4(pos,1.0)).xyz*0.5+0.5;
  }`,`#version 300 es
  precision highp float;
  in vec3 shadowPos, world, normal;
  in vec4 albedo;
  in vec2 vUv;
  flat in int kind;
  uniform sampler2D pic, grain;
  uniform highp sampler2DShadow depth;
  uniform vec3 light,eye;
  uniform float strength;
  uniform bool night,detail;
  out vec4 pixel;
  float shade(float incidence){
    if(strength==0.0||any(lessThan(shadowPos,vec3(0.001)))||any(greaterThan(shadowPos,vec3(0.999))))return 0.0;
    vec3 a=shadowPos-vec3(0.0,0.0,0.00033+0.00053*(1.0-incidence));
    vec2 d=0.76/vec2(textureSize(depth,0));
    float lit=texture(depth,a+vec3(d,0.0))+texture(depth,a-vec3(d,0.0));
    d.x=-d.x;
    lit+=texture(depth,a+vec3(d,0.0))+texture(depth,a-vec3(d,0.0));
    return (1.0-0.25*lit)*strength;
  }
  void main(){
    vec4 texel=texture(pic,vUv);
    if(texel.a<0.002)discard;
    vec3 base=texel.rgb*albedo.rgb;
    if(kind==0){pixel=vec4(base*light,texel.a);return;}
    vec3 n=normalize(normal+vec3(0.00001));
    vec3 v=normalize(eye-world);
    vec3 sunDir=normalize(vec3(-13.,21.,7.5));
    float diffuse=max(0.,dot(n,sunDir));
    float occlusion=shade(diffuse);
    float distanceToEye=length(eye-world);
    float fresnel=pow(1.-clamp(dot(n,v),0.,1.),3.);
    bool skin=kind==5, fruit=kind==3, stone=kind==4,metal=kind==6;
    // Large cool skylight and warm reflected light from the floor.
    vec3 irradiance=mix(vec3(.54,.44,.39),vec3(.84,.89,.99),n.y*.5+.5);
    irradiance+=vec3(.095,.08,.053)*max(0.,dot(n,vec3(.72,.24,.66)));
    irradiance+=vec3(.41,.365,.276)*diffuse*(1.-occlusion);
    irradiance*=1.-occlusion*vec3(.153,.121,.077);
    float rough=metal?.23:fruit?.35:stone?.48:kind==1?.86:skin?.62:.58;
    float micro=0.;
    if(detail&&kind!=8){
      vec2 coord=stone?world.xz:vUv+(world.xy+world.zy*.72)*.16;
      vec2 noise=texture(grain,coord*(stone?1.65:3.6)).rg-.5;
      micro=noise.x*(fruit?.16:stone?.043:.067);
      rough+=noise.y*.14;
      base*=1.+micro;
    }
    vec3 specLight=sunDir;
    if(night){
      // Pools of light beneath the two rows of brass pendant lamps.
      float x=abs(world.x)<4.85?2.55:7.15;
      float z=world.z< -3.1?-5.5:world.z<3.05?-.7:world.z<9.05?6.8:11.3;
      vec3 l=vec3(sign(world.x+.001)*x,4.2,z)-world;
      specLight=normalize(l);
      float pool=1./(1.+.175*dot(l.xz,l.xz));
      irradiance=irradiance*light*.76+vec3(.67,.466,.228)*pool*(.52+.48*max(0.,dot(n,specLight)));
    }
    // Softbox reflection plus a sharper highlight for waxy skin and brass.
    float hl=max(0.,dot(n,normalize(specLight+v)));
    float spec=pow(hl,exp2(8.-6.*rough))*(1.-rough)*(metal?.78:fruit?.36:.19);
    float edge=fresnel*(metal?.37:stone?.115:skin?.066:.088);
    vec3 lit=base*irradiance*albedo.a;
    lit+=vec3(1.,.9,.73)*spec*(1.-occlusion)+edge*vec3(.82,.91,1.)*(.62+.38*n.y);
    if(skin)lit+=vec3(.076,.042,.029)*(1.-diffuse);
    if(stone&&!night)lit*=.84;
    // Compress sunlit stone and cream canvas instead of clipping to white.
    vec3 shoulder=max(lit-.81,vec3(0.));
    lit=min(lit,vec3(.81))+.19*(1.-exp(-shoulder*5.26));
    vec3 haze=night?vec3(.18,.27,.43):vec3(.82,.89,.92);
    lit=mix(lit,haze,smoothstep(9.,36.,distanceToEye)*(kind==8?.82:.41));
    pixel=vec4(lit,texel.a);
  }`);
  const caster=link(`#version 300 es
  layout(location=0) in vec3 pos;
  uniform mat4 toSun;
  void main(){gl_Position=toSun*vec4(pos,1.0);}`,`#version 300 es
  precision highp float;
  void main(){}`);
  const sun=new OrthographicCamera(-14.6,14.6,14.6,-14.6,.5,64);
  sun.position.set(-13,21,11);sun.lookAt(0,0,3.5);sun.updateMatrixWorld();
  const sunClip=new Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
  const shadowSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const depth=gl.createTexture(),fb=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,shadowSize,shadowSize);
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
  const toSun=gl.getUniformLocation(caster,'toSun');
  const model=uniform('model'),eye=uniform('eye'),nightMode=uniform('night'),detail=uniform('detail');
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
  const texes=new Map();
  function texture(pic){
    if(texes.has(pic))return texes.get(pic);
    const tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex);
    if(pic)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    texes.set(pic,tex);return tex;
  }
  const buffers=new Map();
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function bind(b){
      if(!buffers.has(b)){
        const vao=gl.createVertexArray();gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,b.data,gl.STATIC_DRAW);
        for(const i of [0,2]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i*12);}
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,b.surface,gl.STATIC_DRAW);
        for(const i of [3,4]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.UNSIGNED_BYTE,true,8,(i-3)*4)}
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.idx,gl.STATIC_DRAW);
        buffers.set(b,vao);
      }
      gl.bindVertexArray(buffers.get(b));
  }
  const send=b=>gl.drawElements(gl.TRIANGLES,b.idx.length,gl.UNSIGNED_INT,0);
  return {gpu:true,invalidate(pic){
    const tex=texes.get(pic);if(tex)gl.deleteTexture(tex);texes.delete(pic);
  },draw(cam,draws,night,quality='auto',moving=false){
    const fast=quality==='low'||(moving&&quality==='auto');
    const sunOn=shadows&&!night&&quality!=='low';
    if(sunOn){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(caster);
      gl.viewport(0,0,shadowSize,shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.7,1.2);
      for(const full of draws){
        const b=full.gate?.character&&!fast?full:full.fast||full;
        if(!b.gate||!b.gate.visible||!b.node.visible||b.gate.noShadow)continue;
        bind(b);gl.uniformMatrix4fv(toSun,false,mvp.multiplyMatrices(sunClip,b.node.matrixWorld).elements);
        send(b);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    gl.useProgram(program);
    gl.uniform1i(nightMode,night?1:0);
    gl.uniform1i(detail,quality==='low'?0:1);
    gl.uniform3f(eye,cam.position.x,cam.position.y,cam.position.z);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const b of prepare(cam,draws,fast)){
      bind(b);gl.bindTexture(gl.TEXTURE_2D,texture(b.pic));
      gl.uniform1f(weight,sunOn?(b.node.floor?.83:b.gate?.character?.54:b.gate?.75:0):0);
      gl.uniformMatrix4fv(model,false,b.node.matrixWorld.elements);
      gl.uniformMatrix4fv(shadowMat,false,mvp.multiplyMatrices(sunClip,b.node.matrixWorld).elements);
      gl.uniform3fv(light,night?b.dark:[1,1,1]);
      gl.uniformMatrix4fv(proj,false,mvp.multiplyMatrices(clip,b.node.matrixWorld).elements);
      send(b);
    }
  },dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}

// Z-buffer rasterizer. Static models are lit once in world space. Textures use
// perspective-correct interpolation, with a bilinear sample for signs and tiles.
function software(canvas){
  const ctx=canvas.getContext('2d');
  let W,H,frame,zbuf,rgba,fastSurface;
  let screen=new Float32Array(0);
  const pics=new Map();
  function picture(c){
    if(!c)return null;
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
          const alpha=raw[n+3]/255;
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
  return {gpu:false,invalidate(pic){pics.delete(pic)},dispose(){pics.clear()},draw(cam,draws,night,quality='auto',moving=false){
    const fast=moving||quality==='low';
    if(W!==canvas.width||H!==canvas.height){
      W=canvas.width;H=canvas.height;frame=ctx.createImageData(W,H);rgba=frame.data;zbuf=new Float32Array(W*H);
    }else{zbuf.fill(0);rgba.fill(0)}
    const visible=prepare(cam,draws,fast);
    // Hide the floor behind foreground geometry before sampling the large tile texture.
    const rank=b=>b.node.transparent?4:b.node.floor?3:b.radius>6?2:b.gate?.character?0:1;
    visible.sort((a,b)=>rank(a)-rank(b));
    for(const b of visible){
      fastSurface=!!(fast&&quality!=='ultra'&&b.node.floor);
      const e=mvp.multiplyMatrices(clip,b.node.matrixWorld).elements;
      const t=b.data,ix=b.idx,tex=picture(b.pic),light=night?b.dark:[1,1,1];
      if(screen.length<t.length)screen=new Float32Array(t.length);
      const v=screen;
      for(let i=0;i<t.length;i+=8){
        const x=t[i],y=t[i+1],z=t[i+2];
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
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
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
