// One embedded glTF 2.0 per role. No remote buffers, external images or decoders.
import {models} from './models3.js?v=20261226-aisle12';
import {SRGBColorSpace,LinearMipmapLinearFilter} from './lib/three.core.min.js';

// This order matches the independent shoppers in plan3.js, including revisits.
export const shopperRoles=['female','male','mai','an','linh','minh','vy','khoa','thu',
  // Reuse decoded models with separately fitted kits, skeletons and baskets.
  'minh','mai','khoa','vy'];
export const roles=Object.freeze({
  ...Object.fromEntries(shopperRoles.map(id=>[id,'customer-'+id+'.glb'])),cashier:'cashier.glb'
});
export const limit=12*1024*1024;
export function inspectGLB(data){
  const v=new DataView(data);
  if(v.byteLength<28||v.byteLength>limit||v.getUint32(0,true)!==0x46546c67||
     v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength||v.getUint32(16,true)!==0x4e4f534a)
    throw Error('GLB 2.0 không hợp lệ hoặc quá 12 MiB');
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,v.getUint32(12,true))));
  if(!json.skins?.length||!json.animations?.length||json.buffers?.length!==1||
     json.buffers.some(b=>b.uri!=null)||json.images?.some(i=>i.uri!=null||i.bufferView==null)||
     json.extensionsUsed?.some(s=>/draco|meshopt|basisu/i.test(s)))
    throw Error('Cần GLB có skin, animation và tài nguyên nhúng, không dùng bộ giải mã ngoài');
  return json;
}

export function disposeModels(scenes){
  const resources=new Set(),images=new Set();
  for(const scene of scenes)scene.traverse(o=>{
    if(o.skeleton)resources.add(o.skeleton);
    if(o.geometry)resources.add(o.geometry);
    for(const m of [].concat(o.material||[])){
      resources.add(m);
      for(const t of Object.values(m))if(t?.isTexture){
        resources.add(t);
        if(t.image?.close)images.add(t.image);
      }
    }
  });
  for(const r of resources)r.dispose();
  for(const image of images)image.close();
}
function prepare(material,anisotropy){
  const id=material.name.toLowerCase();
  if(!material.isMeshStandardMaterial)throw Error('Vật liệu phải hỗ trợ PBR');
  for(const key of ['map','emissiveMap','normalMap','roughnessMap','metalnessMap','aoMap']){
    const t=material[key];
    if(!t)continue;
    if(Math.max(t.image.width,t.image.height)>2048)throw Error('Texture vượt 2K');
    if(key==='map'||key==='emissiveMap')t.colorSpace=SRGBColorSpace;
    t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.anisotropy=anisotropy;
    t.needsUpdate=true;
  }
  if(/skin|face|neck|hand/.test(id)){
    material.roughness=Math.max(.68,material.roughness);
    material.metalness=0;
  }else if(/hair|lash|brow/.test(id)){
    material.metalness=0;material.roughness=Math.max(.57,material.roughness);
    if(/brow|lash/.test(id)){
      // Retain the soft outer ends of fine hairs on non-MSAA canvases.
      material.transparent=true;material.depthWrite=false;material.opacity=.85;
      material.alphaTest=.055;material.forceSinglePass=true;
    }else if(material.transparent||material.alphaTest){
      material.alphaTest=Math.max(.28,material.alphaTest);
      material.transparent=false;material.depthWrite=true;material.alphaToCoverage=true;
    }
  }else if(/fabric|cloth|shirt|denim|apron|dress|skirt/.test(id)){
    material.roughness=Math.max(.83,material.roughness);material.metalness=0;
  }
}

export class AssetLoader{
  constructor(anisotropy){
    this.anisotropy=anisotropy;
    this.abort=new AbortController();
    this.cache=new Map();
    this.sources=[];
  }
  load(role){
    if(!Object.hasOwn(roles,role)||!models[role])return Promise.resolve(null);
    if(!this.cache.has(role))this.cache.set(role,this.read(role));
    return this.cache.get(role);
  }
  async read(role){
    const {signal}=this.abort;
    const url=new URL('./models/'+roles[role],import.meta.url);
    url.searchParams.set('v',models[role]);
    const timer=new AbortController();
    const cancel=()=>timer.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timeout=setTimeout(cancel,15000);
    let asset;
    try{
      const res=await fetch(url,{signal:timer.signal,mode:'same-origin',redirect:'error'});
      if(!res.ok||Number(res.headers.get('content-length'))>limit)throw Error(role+' HTTP '+res.status);
      const data=await res.arrayBuffer();
      inspectGLB(data);
      const {GLTFLoader}=await import('./lib/GLTFLoader.js');
      const {LoadingManager}=await import('./lib/three.core.min.js');
      const manager=new LoadingManager();
      manager.setURLModifier(path=>{
        if(!path.startsWith('blob:'))throw Error('Chỉ hỗ trợ ảnh nhúng');
        return path;
      });
      asset=await new GLTFLoader(manager).parseAsync(data,'');
      timer.signal.throwIfAborted();
      const materials=new Set();
      asset.scene.traverse(o=>{
        if(o.isMesh)for(const m of [].concat(o.material))materials.add(m);
        if(o.isLight)o.visible=false;
      });
      for(const m of materials)prepare(m,this.anisotropy);
      this.sources.push(...asset.scenes);
      return asset;
    }catch(e){
      if(asset)disposeModels(asset.scenes);
      if(!signal.aborted)console.warn('Dùng nhân vật dự phòng:',role,e.message);
      return null;
    }finally{
      clearTimeout(timeout);signal.removeEventListener('abort',cancel);
    }
  }
  dispose(){
    this.abort.abort();disposeModels(this.sources);
    this.sources.length=0;this.cache.clear();
  }
}
