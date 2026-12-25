// The stock renderer shades the batched store. Only rigged characters need a
// Three renderer. Share its depth buffer with opaque scenery and draw glass last.
export const presets={
  low:{dpr:1,anisotropy:2,pixels:1048576,shadow:0},
  auto:{dpr:1.6,anisotropy:4,pixels:2880000,shadow:2048},
  ultra:{dpr:2,anisotropy:8,pixels:5760000,shadow:4096}
};

// Three r180 leaves its empty textures, scratch framebuffers and a PMREM
// buffer alive when renderer.dispose() runs. This context belongs to the
// store too, so losing the entire context would also discard all the shelves.
// Track only the objects created through the character renderer's GL view.
export function characterContext(gl){
  const owned=new Map(),methods=new Map();
  for(const type of ['Buffer','Framebuffer','Texture']){
    const make='create'+type,drop='delete'+type;
    methods.set(make,()=>{
      const obj=gl[make]();
      if(obj)owned.set(obj,drop);
      return obj;
    });
    methods.set(drop,obj=>{owned.delete(obj);gl[drop](obj)});
  }
  const context=new Proxy(gl,{get(target,key){
    if(methods.has(key))return methods.get(key);
    const value=target[key];
    if(typeof value!=='function')return value;
    const fn=value.bind(target);
    methods.set(key,fn);
    return fn;
  },set(target,key,value){
    // Native properties such as drawingBufferColorSpace check the receiver.
    return Reflect.set(target,key,value,target);
  }});
  return {context,dispose(){
    for(const [obj,drop] of owned)gl[drop](obj);
    owned.clear();
  }};
}

export async function createLighting(canvas,context){
  const [T,{RoomEnvironment}]=await Promise.all([
    import('./lib/three.module.min.js'),import('./lib/RoomEnvironment.js')
  ]);
  // Schedule construction on demand in draw(), never between two raw GL calls.
  return ()=>{
    const gpu=characterContext(context);
    const scene=new T.Scene();
    let view,room,pmrem,target;
    try{
      view=new T.WebGLRenderer({canvas,context:gpu.context,alpha:true,antialias:true});
      view.autoClear=false;
      view.outputColorSpace=T.SRGBColorSpace;
      view.toneMapping=T.ACESFilmicToneMapping;
      view.toneMappingExposure=.89;
      room=new RoomEnvironment();
      pmrem=new T.PMREMGenerator(view);
      target=pmrem.fromScene(room,.026);
      scene.environment=target.texture;
    }catch(e){view?.dispose();gpu.dispose();throw e}
    finally{pmrem?.dispose();room?.dispose()}
    const sky=new T.HemisphereLight(0xfff8ec,0xb89a78,1.06);
    const key=new T.DirectionalLight(0xffefd5,1.72);
    key.position.set(-13,21,7.5);
    const fill=new T.PointLight(0xfff1dd,1.22,3.1,2);
    fill.position.set(0,1.91,-4.16);
    const warm=new T.PointLight(0xffc284,4.1,5);
    warm.position.set(-3.9,2.6,2.5);
    const cold=new T.PointLight(0xc4edff,4.6,5);
    cold.position.set(5.7,2.65,-3.2);
    scene.add(sky,key,fill,warm,cold);
    return {scene,draw(camera,night,golden=false){
      sky.intensity=night?.56:golden?.92:1.06;
      key.intensity=night?.47:golden?2.12:1.72;
      key.position.set(-13,golden?8:21,7.5);
      key.color.set(night?0xffcf97:golden?0xffaf65:0xffefd5);
      sky.color.set(night?0x98b5f4:golden?0xffe6cf:0xfff8ec);
      warm.intensity=night?7:4.1;cold.intensity=night?6:4.6;
      view.toneMappingExposure=golden?.96:.89;
      scene.environmentIntensity=night?.37:.69;
      view.resetState();
      view.setViewport(0,0,canvas.width,canvas.height);
      view.render(scene,camera);
      view.resetState();
    },dispose(){target.dispose();scene.clear();view.dispose();gpu.dispose()}};
  };
}

// Rectangular ceiling strips, warm aisle bounce, cold cabinet light and
// a broad light in front of the cashier. No extra pass for static scenery.
export const interiorGLSL=`
  vec3 aisleLight(vec3 p,vec3 n){
    vec2 warm=p.xz-vec2(-3.92,2.6),cold=p.xz-vec2(5.75,-3.14);
    float shelves=exp(-.41*dot(warm,warm));
    float seafood=exp(-.42*dot(cold,cold));
    float caseLed=smoothstep(14.,14.7,abs(p.x))*(1.-smoothstep(2.12,2.6,p.y));
    float up=.55+.45*n.y;
    return up*(vec3(.25,.13,.046)*shelves+vec3(.059,.184,.253)*(seafood+.62*caseLed));
  }
  float fill(vec3 p,vec3 n){
    vec3 lightDir=vec3(0.,1.91,-4.16)-p;
    float mask=(1.-smoothstep(.16,.39,abs(p.x)))*(1.-smoothstep(.29,.65,abs(p.z+5.32)));
    return mask*smoothstep(1.28,1.53,p.y)*(.37+.63*max(dot(n,normalize(lightDir)),0.));
  }
  float ceiling(vec3 p,vec3 r,float rough){
    vec2 hit=p.xz+r.xz*((4.3-p.y)/max(.06,r.y));
    vec2 panel=abs(fract((hit-vec2(0.,.8))/vec2(4.7,4.45))-.5);
    return smoothstep(.06,.4,r.y)*(1.-smoothstep(.015,.06+.18*rough,panel.x))
      *(1.-smoothstep(.23,.34+.13*rough,panel.y));
  }`;
