import {AnimationMixer,Group,Vector3,Quaternion,Euler,LoopOnce,Box3,Frustum,Matrix4,Sphere} from './lib/three.core.min.js';
import {dressSupporter} from './jersey3.js?v=20261226-aisle12';
import {AssetLoader,shopperRoles} from './assetLoader3.js?v=20261226-aisle12';
import {models} from './models3.js?v=20261226-aisle12';
import {createLighting} from './lighting3.js?v=20261226-aisle12';
import {registerState,till,take} from './timing3.js?v=20261226-aisle12';
import {ground} from './life3.js?v=20261226-aisle12';

// +Z forward means anatomical right at -X. Hand space is fingers down,
// thumb towards +Z. Correct different local bind axes here, in XYZ radians.
export const sockets={
  basket:[.032,-.08317,.004], bag:[.032,-.08317,.004],
  product:[-.063,-.108,.006], card:[-.041,-.122,.015],
  basketHandle:[-.151,.264,0], bagHandle:[0,.257,0]
};
export const boneMap={
  head:'Head',eyes:['RightEye','LeftEye'],hem:'Skirt',spine:'Spine',
  arms:[
    {chain:['RightArm','RightForeArm','RightHand'],rotation:[0,0,0]},
    {chain:['LeftArm','LeftForeArm','LeftHand'],rotation:[0,0,0]}
  ]
};
const canonical=s=>s.replace(/^mixamorig[:_]?/i,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
export function motionState(c,cashier=false,wasWalking=false){
  if(cashier)return c?.stage==='pay'&&registerState(c).paid<0?'scan_item':'idle';
  if(!c)return 'idle';
  if(c.stage==='browse'&&c.clock>=c.pause)return 'reach_pick';
  if(c.stage==='pay'){
    const {paid}=registerState(c);
    return paid>=till.pickup?'carry_bag':paid>=0?'pay':'place_on_counter';
  }
  if(['depart','exit','outside'].includes(c.stage)&&c.items.length)return 'carry_bag';
  // A short shuffle while queueing should not keep restarting the walk cycle.
  return c.anim>(wasWalking?.045:.135)?'walk':'hold_basket';
}
const once=new Set(['reach_pick','place_on_counter','scan_item','pay']);
const v=()=>new Vector3(),q=()=>new Quaternion();
function aim(bone,child,point){
  const pos=bone.getWorldPosition(v());
  const a=child.getWorldPosition(v()).sub(pos).normalize(),b=point.clone().sub(pos).normalize();
  if(!a.lengthSq()||!b.lengthSq())return;
  const rot=q().setFromUnitVectors(a,b).multiply(bone.getWorldQuaternion(q()));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(q()).invert().multiply(rot));
}
// Match the same contact frame used by shelf/receipt simulation without
// parenting stock to a disposable skin or stretching a bone.
export function solveArm(chain,guide){
  const {upper,lower,hand,correction}=chain;
  const a=upper.getWorldPosition(v()),b=lower.getWorldPosition(v()),d=hand.getWorldPosition(v());
  const L=a.distanceTo(b),R=b.distanceTo(d);
  const end=guide.wrist.getWorldPosition(v()),axis=end.clone().sub(a);
  const dist=Math.max(Math.abs(L-R)+1e-5,Math.min(L+R-1e-5,axis.length()));
  axis.normalize();
  const pole=guide.elbow.getWorldPosition(v()).sub(a);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const along=(dist*dist+L*L-R*R)/(2*dist);
  const elbow=a.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-along*along)));
  aim(upper,lower,elbow);
  aim(lower,hand,end);
  hand.quaternion.copy(hand.parent.getWorldQuaternion(q()).invert())
    .multiply(guide.wrist.getWorldQuaternion(q())).multiply(correction);
}
export function makeRig(actor,root,clips,anisotropy=4){
  const bones=new Map(),blinks=[],folds=[];
  let skin=false;
  root.traverse(o=>{
    if(o.isBone)bones.set(canonical(o.name),o);
    if(o.isSkinnedMesh){skin=true;o.frustumCulled=false}
    for(const [name,i] of Object.entries(o.morphTargetDictionary||{})){
      if(/^(eye)?blink(left|right|l|r)?$/.test(canonical(name)))blinks.push([o,i]);
      if(name==='stride')folds.push([o,i]);
    }
  });
  const bone=name=>bones.get(canonical(name));
  const arms=boneMap.arms.map(({chain,rotation})=>{
    const [upper,lower,hand]=chain.map(bone);
    if(!upper||!lower||!hand)throw Error('Thiếu xương '+chain.join('/'));
    return {upper,lower,hand,correction:q().setFromEuler(new Euler(...rotation))};
  });
  const head=bone(boneMap.head),hem=bone(boneMap.hem),eyes=boneMap.eyes.map(bone);
  if(!head||!skin||!bone(boneMap.spine))throw Error('Thiếu đầu, cột sống hoặc skin');
  root.updateMatrixWorld(true); // Clone may carry stale bind matrices until the first render.
  const box=new Box3().setFromObject(root,true),height=box.max.y-box.min.y;
  if(!(height>1.46&&height<2.06&&Math.abs(box.min.y)<.09))throw Error('Kiểm tra đơn vị mét và gốc chân');
  // This bind pose was fitted to the store's exact stride and hand guides.
  // Other compatible GLBs retain their own rest pose and general IK solver.
  const hips=bone('Hips'),spine=bone(boneMap.spine);
  const fitted=hips?.userData.marketRig===1;
  // SkeletonUtils clones per mesh. Inside a single fitted actor the
  // clothing, body and hair can share one uploaded matrix palette.
  const palettes=new Set();
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const sk=o.skeleton;
    if(fitted)for(const candidate of palettes){
      if(sk===candidate)return;
      if(sk.bones.length===candidate.bones.length&&sk.bones.every((b,i)=>
        b===candidate.bones[i]&&sk.boneInverses[i].equals(candidate.boneInverses[i]))){
        o.skeleton=candidate;
        sk.dispose();
        return;
      }
    }
    palettes.add(sk);
  });
  const legs=fitted?['Right','Left'].map(side=>
    ['UpLeg','Leg','Foot','Toe'].map(key=>bone(side+key))):null;
  const frame=new Group();
  frame.add(root);
  const mixer=new AnimationMixer(root),actions=new Map();
  for(const clip of clips){
    const name=clip.name.toLowerCase();
    if(clip.duration>0&&clip.tracks.length&&clip.validate())actions.set(name,mixer.clipAction(clip));
  }
  if(!actions.has('idle')||(!actor.employee&&!actions.has('walk')))throw Error('Thiếu idle/walk');
  // Restore the last animated pose before the next mixer sample so additive
  // eye, head, garment and IK corrections can never accumulate on idle bones.
  const corrected=[head,hem,...eyes,...arms.flatMap(a=>[a.upper,a.lower,a.hand])].filter(Boolean);
  const saved=corrected.map(o=>o.quaternion.clone());
  let active,last,cycle;
  const uniform=dressSupporter(root,actor,anisotropy);
  const coat=(actor.pushing||actor.player)&&root.getObjectByName('Outfit');
  if(coat){
    coat.material=coat.material.clone();
    coat.material.color.set(actor.shirt).lerp({r:1,g:1,b:1},.32);
  }
  return {frame,actor,uniform,update(time,c){
    frame.visible=actor.body.visible;
    actor.body.rigged=frame.visible;
    if(!frame.visible){last=undefined;return}
    const dt=Math.max(0,Math.min(.08,time-(last??time)));last=time;
    frame.position.copy(actor.body.position);
    if(!fitted)frame.position.y+=ground(frame.position.x,frame.position.z);
    frame.quaternion.copy(actor.body.quaternion);frame.scale.copy(actor.body.scale);
    corrected.forEach((o,i)=>o.quaternion.copy(saved[i]));
    const state=motionState(c,actor.employee,active===actions.get('walk'));
    const moving=state==='walk'||state==='carry_bag'&&c.anim>.065;
    const action=actions.get(state)||actions.get(moving?'walk':'idle');
    const pay=c?.stage==='pay'?registerState(c):null;
    const key=pay?c.id+'-'+c.visit+'-'+pay.index:c?.visit;
    if(action!==active){
      action.reset().setEffectiveWeight(1).play();
      if(active)active.crossFadeTo(action,.18,false);
      active=action;
    }
    const name=action.getClip().name.toLowerCase();
    if(once.has(name)){
      if(cycle!==key)action.reset().play();
      action.setLoop(LoopOnce,1);action.clampWhenFinished=true;
      const duration=name==='reach_pick'?take.end:name==='pay'?till.pickup:till.period;
      const elapsed=name==='reach_pick'?c.clock-c.pause:name==='pay'?pay.paid:pay.progress;
      action.paused=true;
      action.time=Math.max(0,Math.min(1,elapsed/duration))*action.getClip().duration;
    }else if(fitted&&(name==='walk'||name==='carry_bag')){
      action.paused=true;
      action.time=(c.phase%(2*Math.PI))/(2*Math.PI)*action.getClip().duration;
    }else action.setEffectiveTimeScale(moving?Math.max(.35,c.anim):1);
    cycle=key;
    mixer.update(dt);
    corrected.forEach((o,i)=>saved[i].copy(o.quaternion));
    if(fitted){
      // Apply foot placement after animation blending. The ground offset is
      // already present in pivot, including the ramp at the entrance.
      hips.position.copy(actor.pivot.position);
      hips.quaternion.copy(actor.pivot.quaternion);
      for(const [i,leg] of actor.legs.entries()){
        const guides=[leg.hip,leg.knee,leg.foot,leg.toe];
        legs[i].forEach((joint,j)=>joint.quaternion.copy(guides[j].quaternion));
      }
      spine.scale.copy(actor.core.scale);
      // Match the guide spine whenever a hand has a constrained prop.
      if(!actor.employee||pay)spine.quaternion.copy(actor.core.quaternion);
      else spine.quaternion.slerp(actor.core.quaternion,.55);
      head.quaternion.copy(actor.head.quaternion);
      arms.forEach((chain,i)=>chain.upper.position.copy(actor.arms[i].arm.position));
    }else{
      head.rotateY(actor.head.rotation.y*.64);head.rotateX(actor.head.rotation.x*.6);
    }
    if(folds.length){
      const [right,left]=actor.legs;
      const spread=Math.abs(Math.sin(left.hip.rotation.x)-Math.sin(right.hip.rotation.x));
      for(const [o,i] of folds)o.morphTargetInfluences[i]=Math.min(1,spread*1.3);
    }
    if(hem)hem.rotateZ(.045*(c?.anim||0)*Math.sin((c?.phase||0)-.6));
    eyes.forEach((eye,i)=>{if(eye)eye.quaternion.multiply(actor.eyes[i].quaternion)});
    for(const [o,i] of blinks)o.morphTargetInfluences[i]=actor.eyes[0].lid.rotation.x/.526;
    for(const [i,chain] of arms.entries()){
      const guide=actor.arms[i];
      if(actor.employee&&!pay)continue;
      if(!actor.employee&&!actor.pushing&&i===1&&state!=='reach_pick'&&!pay){
        // The baked walk uses full strides. Blend the free arm into its
        // live resting pose as we brake, leaving constrained wrists exact.
        if(fitted){
          const u=Math.min(1,(c?.anim||0)/.84),rest=1-u*u*(3-2*u);
          chain.upper.quaternion.slerp(guide.arm.quaternion,rest);
          chain.lower.quaternion.slerp(guide.elbow.quaternion,rest);
          chain.hand.quaternion.slerp(guide.wrist.quaternion,rest);
        }
        continue;
      }
      if(fitted){
        // The live IK has already solved the exact SKU and bag grip in
        // shopping3.js. Transfer it in the identical local joint space.
        chain.upper.quaternion.copy(guide.arm.quaternion);
        chain.lower.quaternion.copy(guide.elbow.quaternion);
        chain.hand.quaternion.copy(guide.wrist.quaternion);
      }else solveArm(chain,guide);
    }
  },dispose(){
    if(coat)coat.material.dispose();
    uniform?.dispose();actor.body.rigged=false;mixer.stopAllAction();mixer.uncacheRoot(root);
    for(const skeleton of palettes)skeleton.dispose();
    frame.removeFromParent();
  }};
}

export function characterSystem(canvas,gl,actors,maxAniso){
  if(!Object.keys(models).length)return null;
  const assets=new AssetLoader(Math.min(maxAniso,4)),rigs=[];
  const frustum=new Frustum(),projection=new Matrix4(),bounds=new Sphere();
  let stopped=false,init,lights,failed=false;
  async function load(){
    const [{clone},factory]=await Promise.all([import('./lib/SkeletonUtils.js'),createLighting(canvas,gl)]);
    if(stopped)return;
    const roster=actors.map((actor,i)=>({actor,role:actor.role||(actor.employee?'cashier':shopperRoles[i])}));
    // Start with the foreground shoppers and clerk. A slow or missing role
    // keeps its own articulated fallback, without delaying the rest.
    const priority=({actor})=>actor.player?4:actor.employee?3:actor.kit?.accessory==='sling'?2:actor.kit?1:0;
    roster.sort((a,b)=>priority(b)-priority(a));
    async function worker(){
      while(!stopped&&roster.length){
        const {actor,role}=roster.shift();
        const asset=await assets.load(role);
        if(stopped)return;
        if(!asset)continue;
        let root;
        try{
          root=clone(asset.scene);
          const rig=makeRig(actor,root,asset.animations,maxAniso);
          rigs.push(rig);
          lights?.scene.add(rig.frame);
          init=factory;
        }catch(e){
          root?.traverse(o=>o.skeleton?.dispose());
          console.warn('Giữ nhân vật dự phòng:',role,e.message);
        }
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }
  load().catch(e=>{if(!stopped)console.warn('Không thể bật GLB:',e.message)});
  function dispose(){
    stopped=true;
    for(const rig of rigs)rig.dispose();
    rigs.length=0;assets.dispose();lights?.dispose();lights=init=null;
  }
  return {dispose,draw(cam,night,golden=false,quality='auto'){
    if(stopped||!init)return false;
    try{
      if(!lights){
        lights=init();
        for(const rig of rigs)lights.scene.add(rig.frame);
      }
      cam.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      for(const rig of rigs){
        const {actor,frame}=rig;
        bounds.center.copy(actor.body.position);bounds.center.y+=.91;
        bounds.radius=1.37*actor.body.scale.x;
        if(!frustum.intersectsSphere(bounds)){
          frame.visible=false;actor.body.rigged=actor.body.visible;
        }else{
          rig.uniform?.quality(quality);
          rig.update(actor.renderTime,actor.subject);
        }
      }
      lights.draw(cam,night,golden);
    }catch(e){
      failed=true;dispose();console.warn('Khôi phục nhân vật dự phòng:',e.message);
    }
    return !failed;
  },get ready(){return !!init&&!stopped}};
}
