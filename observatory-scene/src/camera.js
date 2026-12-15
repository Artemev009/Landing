import {planZ} from './layout.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EYE,ENTRY,OVERVIEW,INITIAL_OVERVIEW,ROOM_BY_ID} from './config.js';
import {walkProgress,smoothWalkRoute,walkPath} from './motion.js';
export {walkProgress} from './motion.js';
const clamp=T.MathUtils.clamp,ease=t=>t*t*t*(t*(t*6-15)+10),vec=a=>new T.Vector3(...a),eyes=p=>new T.Vector3(p[0],p[1]+EYE,p[2]);
// Shared pace: the previous 0.8 tempo reduced by another 10%.
const CAMERA_PACE=1;
function lookQuaternion(position,target){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,target,new T.Vector3(0,1,0)));}
export class CameraController{
 constructor(camera,canvas,nav,world,onState){
  this.camera=camera;this.canvas=canvas;this.nav=nav;this.world=world;this.onState=onState;this.mode='overview';this.phase='overview';this.foot=[...ENTRY];this.selected=null;this.queue=[];this.pending=null;this.yaw=0;this.pitch=0;this.inspectEye=EYE;this.cancelRequested=false;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.overviewPosition=vec(INITIAL_OVERVIEW.position);this.initialOverview=true;
  this.orbit=new OrbitControls(camera,canvas);this.orbit.target.fromArray(OVERVIEW.target);this.orbit.enablePan=false;this.orbit.minAzimuthAngle=-.55;this.orbit.maxAzimuthAngle=.55;this.orbit.minDistance=18;this.orbit.maxDistance=55;this.orbit.minPolarAngle=.38;this.orbit.maxPolarAngle=1.38;this.orbit.enableDamping=true;this.setOverview();
 }
 setOverview(){const view=this.initialOverview?INITIAL_OVERVIEW:OVERVIEW;this.camera.position.copy(this.overviewPosition);this.camera.fov=view.fov;this.camera.lookAt(vec(view.target));this.camera.updateProjectionMatrix();this.orbit.target.fromArray(view.target);this.orbit.update();}
 resize(aspect){const view=this.initialOverview?INITIAL_OVERVIEW:OVERVIEW,target=vec(view.target);this.overviewPosition.copy(vec(view.position).sub(target).multiplyScalar(Math.max(1,1.05/aspect)).add(target));this.orbit.maxDistance=Math.max(90,this.overviewPosition.distanceTo(target)+14);if(this.mode==='overview')this.setOverview();}
 setState(mode,phase=mode){this.mode=mode;this.phase=phase;this.orbit.enabled=mode==='overview';this.onState?.(this);}
 setReduced(value){this.reduced=value;if(!value)return;this.cancelRequested=false;if(this.queue.length){const dest=this.pending||this.selected;this.queue=[];this.pending=null;if(this.returning||dest==='home'){this.returning=false;this.selected=null;this.world.setExploded(1);this.initialOverview=false;this.overviewPosition.copy(vec(OVERVIEW.position));this.resize(this.camera.aspect);this.setOverview();this.setState('overview');}else if(dest){const room=typeof dest==='string'?ROOM_BY_ID[dest]:dest;const point=room.view||ENTRY;this.foot=[...point];this.inspectEye=room.inspectEye||EYE;this.world.setExploded(0,true);this.camera.position.set(point[0],point[1]+this.inspectEye,point[2]);this.camera.fov=70;this.camera.lookAt(vec(room.target||[0,point[1]+1,0]));this.camera.updateProjectionMatrix();this.selected=room;this.finish();}}}
 select(id){const room=ROOM_BY_ID[id];if(!room)return;this.moveTo(room);}
 inspect(item){if(!item?.view)return;this.moveTo({id:item.id,title:this.selected?.title||'Осмотр предмета',subtitle:'Крупный план · свободный обзор',view:item.view,target:item.target||item.view,inspectEye:EYE});}
 moveTo(destination){
  if(this.verticalSpeed<0){this.afterFall=destination;return;}
  if(this.queue.length&&this.queue[0].kind==='air'){this.pending=destination;return;}
  this.queue=[];this.returning=false;this.cancelRequested=false;this.world.setExploded(0,this.reduced);this.selected=destination;
  const wasOverview=this.mode==='overview';
  if(this.reduced){const p=destination.view||ENTRY;this.foot=[...p];this.camera.position.copy(eyes(p));this.camera.fov=70;this.camera.lookAt(vec(destination.target||[0,p[1]+1,0]));this.camera.updateProjectionMatrix();this.finish();return;}
  const start=wasOverview?ENTRY:this.foot;
  const route=this.nav.route(start,destination.view||ENTRY);
  if(wasOverview){
   const startPos=this.camera.position.clone(),landing=eyes(ENTRY);
   this.queue.push({kind:'air',points:[startPos,new T.Vector3(1,10,19),new T.Vector3(-4.5,4,13),new T.Vector3(-4.5,1.65,10.5),landing],target:eyes(route[Math.min(1,route.length-1)]),duration:4.2,fromFov:this.camera.fov,toFov:70,phase:'approach'});
  }
  this.enqueueWalk(route,destination);
  this.setState('transitioning',wasOverview?'approach':'walk');
 }
 enqueueWalk(route,destination=null){
  const points=smoothWalkRoute(route,this.nav),distance=walkPath(points).distance;
  if(distance>.015)this.queue.push({kind:'walk',points,target:destination?.target?vec(destination.target):null,duration:Math.max(.55,distance/2.5+.35),phase:'walk'});
  if(destination?.target)this.queue.push({kind:'look',target:vec(destination.target),duration:.94,phase:'arrive'});
 }
 home(){
  if(this.verticalSpeed<0){this.afterFall='home';return;}
  if(this.queue?.[0]?.kind==='air'&&!this.returning){this.pending='home';return;}
  if(this.mode==='overview'){this.world.setExploded(1);return;}
  this.queue=[];this.pending=null;this.cancelRequested=false;
  if(this.reduced){this.world.setExploded(1,true);this.selected=null;this.initialOverview=false;this.overviewPosition.copy(vec(OVERVIEW.position));this.resize(this.camera.aspect);this.setOverview();this.setState('overview');return;}
  const route=this.nav.route(this.foot,ENTRY);
  this.enqueueWalk(route);
  this.initialOverview=false;this.resize(this.camera.aspect);
  const landing=eyes(ENTRY),target=vec(OVERVIEW.target),out=this.overviewPosition.clone();
  this.queue.push({kind:'air',points:[landing,new T.Vector3(-4.5,1.65,10.5),new T.Vector3(-4.5,4,13),new T.Vector3(1,10,19),out],target,duration:4.2,fromFov:70,toFov:OVERVIEW.fov,phase:'returning'});
  this.returning=true;this.setState('returning','walk');
 }
 requestCancel(){if(this.queue.length)this.cancelRequested=true;}
 cancelAtSafePoint(){this.queue=[];this.pending=null;this.cancelRequested=false;this.returning=false;this.syncAngles();this.setState('firstPerson','inspect');}
 begin(s){
  if(s.kind==='air'&&this.returning)this.world.setExploded(1);
  s.elapsed=0;s.q=this.camera.quaternion.clone();s.startPos=this.camera.position.clone();
  if(s.kind==='air')s.curve=new T.CatmullRomCurve3(s.points.map(p=>p.isVector3?p.clone():vec(p)),false,'centripetal');
  if(s.kind==='walk'){
   s.path=walkPath(s.points);s.distance=s.path.distance;
   s.startEye=this.camera.position.y-this.foot[1];s.speedScale=0;s.turnSpeed=0;
  }
  if(s.kind==='look'){
   s.startEye=this.camera.position.y-this.foot[1];
   s.duration=Math.max(s.duration,s.q.angleTo(lookQuaternion(this.camera.position,s.target))/1.35);
  }
  this.phase=s.phase;this.onState?.(this);
 }
 update(dt,input){
  dt*=CAMERA_PACE;
  if(this.queue.length){
   const s=this.queue[0];if(s.elapsed===undefined)this.begin(s);
   if(this.cancelRequested&&s.kind==='walk'){this.cancelAtSafePoint();return;}
   if(s.kind!=='walk')s.elapsed+=dt;
   let t=clamp(s.elapsed/s.duration,0,1),u=clamp(ease(t),0,1);
   if(s.kind==='air'){
    this.camera.position.copy(s.curve.getPointAt(u));
    // Establish the next framing early, then keep looking at the entrance/house.
    // This avoids a late, sudden swing while the camera is already arriving.
    const aim=ease(clamp(t/.78,0,1)),lens=ease(clamp((t-.08)/.84,0,1));
    this.camera.quaternion.slerpQuaternions(s.q,lookQuaternion(this.camera.position,s.target),aim);
    this.camera.fov=T.MathUtils.lerp(s.fromFov,s.toFov,lens);this.camera.updateProjectionMatrix();
   }else if(s.kind==='walk'){
    const distance=s.distance*walkProgress(t),remaining=s.distance-distance,here=s.path.sample(distance);
    // A small look ahead makes the view anticipate each bend instead of reacting
    // after the visitor has crossed it. Stair pitch stays gentle and readable.
    const direction=s.path.sample(Math.min(distance+.95,s.distance)).sub(here);
    const flat=new T.Vector3(direction.x,0,direction.z),flatLength=flat.length();
    let alignment=1;
    if(flatLength>1e-6){
     direction.y=clamp(direction.y,-flatLength*.2,flatLength*.2);
     const heading=lookQuaternion(new T.Vector3(),direction);
     if(s.target&&remaining<1.2)heading.slerp(lookQuaternion(this.camera.position,s.target),ease(1-remaining/1.2));
     const angle=this.camera.quaternion.angleTo(heading);
     s.turnSpeed=T.MathUtils.damp(s.turnSpeed,Math.min(2.16,angle*4.05),9.5,dt);
     this.camera.quaternion.rotateTowards(heading,s.turnSpeed*dt);
     const forward=new T.Vector3(0,0,-1).applyQuaternion(this.camera.quaternion).setY(0).normalize();
     alignment=remaining<1.2&&s.target?1:T.MathUtils.smoothstep(forward.dot(flat.normalize()),.15,.9);
    }
    s.speedScale=T.MathUtils.damp(s.speedScale,alignment,8.5,dt);
    s.elapsed=Math.min(s.duration,s.elapsed+dt*s.speedScale);t=clamp(s.elapsed/s.duration,0,1);
    const p=s.path.sample(s.distance*walkProgress(t));this.foot=p.toArray();
    this.camera.position.set(p.x,p.y+T.MathUtils.lerp(s.startEye,EYE,ease(Math.min(1,walkProgress(t)*4))),p.z);
   }else{
    this.camera.position.y=this.foot[1]+T.MathUtils.lerp(s.startEye,EYE,u);this.camera.quaternion.slerpQuaternions(s.q,lookQuaternion(this.camera.position,s.target),u);
   }
   if(t>=1){this.queue.shift();if(s.kind==='air'&&!this.returning){this.foot=[...ENTRY];if(this.pending){const next=this.pending;this.pending=null;this.queue=[];if(this.cancelRequested){this.cancelAtSafePoint();return;}this.setState('firstPerson');if(next==='home')this.home();else this.moveTo(next);return;}}
    if(!this.queue.length){if(this.returning){this.returning=false;this.selected=null;this.world.setExploded(1);this.resize(this.camera.aspect);this.setOverview();this.setState('overview');}else this.finish();const next=this.pending;this.pending=null;if(next){if(next==='home')this.home();else this.moveTo(next);}}
   }return;
  }
  if(this.mode==='overview'){this.orbit.dampingFactor=1-Math.exp(-7*dt);this.orbit.update();return;}if(!input)return;
  this.manualTurn=T.MathUtils.damp(this.manualTurn||0,input.turn()*1.85,12,dt);this.yaw-=this.manualTurn*dt;
  const dir=input.motion(),speed=input.fast?3:2,length=Math.max(1,Math.hypot(dir.x,dir.z));
  const desired=new T.Vector3((Math.cos(this.yaw)*dir.x+Math.sin(this.yaw)*dir.z)*speed/length,0,(-Math.sin(this.yaw)*dir.x+Math.cos(this.yaw)*dir.z)*speed/length);
  this.velocity??=new T.Vector3();this.velocity.lerp(desired,1-Math.exp(-(desired.lengthSq()>.01?10:15)*dt));
  if(this.velocity.lengthSq()>1e-6||this.verticalSpeed<0){const step=this.nav.moveManualFoot(this.foot,this.velocity.x*dt,this.velocity.z*dt,this.verticalSpeed,dt);this.foot=step.foot;this.verticalSpeed=step.verticalSpeed;}
  this.camera.position.x=this.foot[0];this.camera.position.z=this.foot[2];this.camera.position.y=T.MathUtils.damp(this.camera.position.y,this.foot[1]+this.inspectEye,18,dt);
  const view=new T.Quaternion().setFromEuler(new T.Euler(this.pitch,this.yaw,0,'YXZ'));
  this.camera.quaternion.slerp(view,1-Math.exp(-20*dt));
  if(this.afterFall&&this.verticalSpeed===0){const next=this.afterFall;this.afterFall=null;if(next==='home')this.home();else this.moveTo(next);}
 }
 finish(){this.inspectEye=this.selected?.inspectEye||EYE;this.syncAngles();this.setState('firstPerson','inspect');}
 syncAngles(){const e=new T.Euler().setFromQuaternion(this.camera.quaternion,'YXZ');this.yaw=e.y;this.pitch=e.x;this.velocity=new T.Vector3();this.manualTurn=0;this.verticalSpeed=0;}
 look(dx,dy){if(this.mode==='transitioning'){this.requestCancel();return;}if(this.mode!=='firstPerson')return;this.yaw-=dx*.003;this.pitch=clamp(this.pitch-dy*.003,-1.35,1.35);}
 dispose(){this.orbit.dispose();}
}

