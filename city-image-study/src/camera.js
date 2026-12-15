import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EYE,ENTRY,OVERVIEW,INITIAL_OVERVIEW,SPHERE_STAIR_BASE,SPHERE_STAIR_TOP} from './config.js';
import {moveFoot} from './navigation.js';
const ease=t=>t*t*t*(t*(t*6-15)+10);
const walkProgress=t=>t<.1?5*t*t/.9:t>.9?(.9-5*(1-t)*(1-t))/.9:(t-.05)/.9;
const walkTime=p=>p<1/18?Math.sqrt(p*.9/5):p>17/18?1-Math.sqrt((1-p)*.9/5):p*.9+.05;
const vec=a=>new T.Vector3(...a);
const eyes=a=>new T.Vector3(a[0],a[1]+EYE,a[2]);
const clamp=T.MathUtils.clamp;
function lookQuaternion(position,target){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,target,new T.Vector3(0,1,0)));}

export class CameraController{
 constructor(camera,canvas,navigation,onState){
  this.camera=camera;this.nav=navigation;this.onState=onState;this.mode='overview';this.phase='overview';this.foot=[...ENTRY];this.selected=null;this.queue=[];this.pending=null;this.yaw=0;this.pitch=0;this.inspectEye=EYE;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.overviewPosition=vec(INITIAL_OVERVIEW.position);this.initialOverview=true;
  this.orbit=new OrbitControls(camera,canvas);this.orbit.target.fromArray(OVERVIEW.target);this.orbit.enablePan=false;this.orbit.minDistance=38;this.orbit.maxDistance=105;this.orbit.minPolarAngle=.35;this.orbit.maxPolarAngle=1.38;this.orbit.enableDamping=true;
  this.setOverview();
 }
 setOverview(){const view=this.initialOverview?INITIAL_OVERVIEW:OVERVIEW;this.camera.position.copy(this.overviewPosition);this.camera.fov=view.fov;this.camera.lookAt(vec(view.target));this.camera.updateProjectionMatrix();this.orbit.target.fromArray(view.target);this.orbit.update();}
 resize(aspect){const view=this.initialOverview?INITIAL_OVERVIEW:OVERVIEW,target=vec(view.target);this.overviewPosition.copy(vec(view.position).sub(target).multiplyScalar(Math.max(1,1.05/aspect)).add(target));this.orbit.maxDistance=Math.max(105,this.overviewPosition.distanceTo(target)+20);if(this.mode==='overview')this.setOverview();}
 setReduced(value){this.reduced=value;if(value&&this.queue.length){const next=this.pending||(this.returning?'home':this.selected);this.queue=[];this.pending=null;this.returning=false;if(next==='home')this.home();else if(next)this.select(next);}}
 setState(mode,phase=mode){this.mode=mode;this.phase=phase;this.orbit.enabled=mode==='overview';this.onState?.(this);}
 select(exhibit){
  if(this.queue.length){
   if(this.queue[0].kind==='air'){this.pending=exhibit;return;}
   this.queue=[];this.returning=false;this.setState('firstPerson');
  }
  this.selected=exhibit;this.pending=null;
  if(this.reduced){this.foot=[...exhibit.view];this.inspectEye=exhibit.inspectEye;this.camera.position.set(this.foot[0],this.foot[1]+this.inspectEye,this.foot[2]);this.camera.fov=70;this.camera.lookAt(vec(exhibit.target));this.camera.updateProjectionMatrix();this.finish();return;}
  const wasOverview=this.mode==='overview';
  const start=wasOverview?ENTRY:this.foot;
  const route=exhibit.id==='sphere'
   ? [this.nav.route(start,SPHERE_STAIR_BASE),this.nav.route(SPHERE_STAIR_BASE,SPHERE_STAIR_TOP),this.nav.route(SPHERE_STAIR_TOP,exhibit.view)].flatMap((part,i)=>i?part.slice(1):part)
   : this.nav.route(start,exhibit.view);
  if(wasOverview){
   // Aerial descent stays in the empty foreground, outside all building volumes.
   const startPosition=this.camera.position.clone(),gate=new T.Vector3(22,24,29),landing=eyes(ENTRY);
   const high=new T.Vector3(startPosition.x,Math.max(startPosition.y,25),startPosition.z);
   this.queue.push({kind:'air',points:[startPosition,high,gate,new T.Vector3(3,10,24),landing],duration:4,target:eyes(route[Math.min(1,route.length-1)]),phase:'descend',fromFov:this.camera.fov,toFov:70});
  }
  this.enqueueWalk(route,exhibit);
  this.setState('transitioning',wasOverview?'approach':'walk');
 }
 enqueueWalk(route,exhibit=null){
  const points=this.smoothRoute(route);
  const distance=points.slice(1).reduce((sum,p,i)=>sum+vec(p).distanceTo(vec(points[i])),0);
  if(distance>.025)this.queue.push({kind:'walk',points,duration:Math.max(.5,distance/3.7+.35),phase:'walk'});
  if(exhibit)this.queue.push({kind:'look',target:vec(exhibit.target),duration:1.05,phase:'arrive'});
 }
 smoothRoute(route){
  const result=[route[0]];
  for(let i=1;i<route.length-1;i++){
   const previous=vec(route[i-1]),corner=vec(route[i]),next=vec(route[i+1]);
   const before=corner.clone().lerp(previous,Math.min(.28,.65/corner.distanceTo(previous)));
   const after=corner.clone().lerp(next,Math.min(.28,.65/corner.distanceTo(next)));
   const curve=new T.QuadraticBezierCurve3(before,corner,after);
   const samples=Array.from({length:9},(_,j)=>curve.getPoint(j/8).toArray());
   const safe=this.nav.segmentSafe(result.at(-1),samples[0])&&samples.slice(1).every((p,j)=>this.nav.segmentSafe(samples[j],p))&&this.nav.segmentSafe(samples.at(-1),route[i+1]);
   if(safe)result.push(...samples);else result.push(route[i]);
  }
  result.push(route.at(-1));return result;
 }
 home(){
  if(this.queue.length){
   if(this.queue[0].kind==='air'){this.pending='home';return;}
   this.queue=[];this.returning=false;this.setState('firstPerson');
  }
  this.pending=null;
  if(this.mode==='overview'){
   this.initialOverview=false;this.overviewPosition.copy(vec(OVERVIEW.position));
   this.queue.push({kind:'air',points:[this.camera.position.clone(),this.overviewPosition.clone()],target:vec(OVERVIEW.target),fromFov:this.camera.fov,toFov:OVERVIEW.fov,duration:1.3,phase:'returning'});
  }else if(!this.reduced){
   this.enqueueWalk(this.nav.route(this.foot,ENTRY));
   this.initialOverview=false;this.overviewPosition.copy(vec(OVERVIEW.position));
   this.queue.push({kind:'air',points:[eyes(ENTRY),new T.Vector3(3,10,24),new T.Vector3(22,24,29),this.overviewPosition.clone()],target:vec(OVERVIEW.target),fromFov:70,toFov:OVERVIEW.fov,duration:3.6,phase:'returning'});
  }
  if(this.reduced){this.queue=[];this.selected=null;this.setOverview();this.setState('overview');return;}
  this.returning=true;this.setState('returning','walk');
 }
 begin(segment){
  segment.elapsed=0;segment.q=this.camera.quaternion.clone();segment.startPos=this.camera.position.clone();
  if(segment.kind==='air'){segment.curve=new T.CatmullRomCurve3(segment.points,false,'centripetal');}
  if(segment.kind==='walk'){
   segment.lengths=[0];for(let i=1;i<segment.points.length;i++)segment.lengths.push(segment.lengths.at(-1)+vec(segment.points[i]).distanceTo(vec(segment.points[i-1])));
   segment.distance=segment.lengths.at(-1);segment.startEye=this.camera.position.y-this.foot[1];
  }
  if(segment.kind==='look')segment.startEye=this.camera.position.y-this.foot[1];
  this.phase=segment.phase;this.onState?.(this);
 }
 update(dt,input){
  if(this.queue.length){
   const s=this.queue[0];if(s.elapsed===undefined)this.begin(s);
   if(s.kind!=='walk')s.elapsed+=dt;
   let t=clamp(s.elapsed/s.duration,0,1),u=ease(t);
   if(s.kind==='air'){
    this.camera.position.copy(s.curve.getPointAt(u));
    this.camera.quaternion.slerpQuaternions(s.q,lookQuaternion(this.camera.position,s.target),u);
    this.camera.fov=T.MathUtils.lerp(s.fromFov,s.toFov,u);this.camera.updateProjectionMatrix();
   }else if(s.kind==='walk'){
    const sample=distance=>{
     const found=s.lengths.findIndex(length=>length>=distance);
     const index=found<0?s.lengths.length-1:Math.max(1,found);
     const start=s.lengths[index-1],end=s.lengths[index];
     return vec(s.points[index-1]).lerp(vec(s.points[index]),end>start?(distance-start)/(end-start):0);
    };
    const distance=s.distance*walkProgress(t);
    const here=sample(distance);
    const nextT=clamp((s.elapsed+dt)/s.duration,0,1);
    const nextStop=s.lengths.find(length=>length>distance+1e-7)??s.distance;
    const direction=sample(Math.min(s.distance*walkProgress(nextT),nextStop)).sub(here);
    const travel=new T.Vector3(direction.x,0,direction.z).normalize();
    let alignment=1;
    if(travel.lengthSq()>0){
     const heading=lookQuaternion(new T.Vector3(),direction);
     this.camera.quaternion.rotateTowards(heading,dt*3.2);
     const turnedForward=new T.Vector3(0,0,-1).applyQuaternion(this.camera.quaternion).setY(0).normalize();
     const angle=Math.acos(clamp(turnedForward.dot(travel),-1,1));
     alignment=clamp((.4-angle)/.3,0,1);
    }
    s.elapsed=Math.min(s.duration,s.elapsed+dt*alignment,s.duration*walkTime(nextStop/s.distance));
    t=clamp(s.elapsed/s.duration,0,1);
    const progress=walkProgress(t);
    this.foot=sample(s.distance*progress).toArray();
    this.camera.position.set(this.foot[0],this.foot[1]+T.MathUtils.lerp(s.startEye,EYE,Math.min(1,progress*4)),this.foot[2]);
   }else{
    const height=T.MathUtils.lerp(s.startEye,this.selected?.inspectEye||EYE,u);
    this.camera.position.y=this.foot[1]+height;
    this.camera.quaternion.slerpQuaternions(s.q,lookQuaternion(this.camera.position,s.target),u);
   }
   if(t>=1){this.queue.shift();
    // During an aerial approach defer new requests only until we reach the safe entry.
    if(s.kind==='air'&&!this.returning&&this.pending){
     const next=this.pending;this.pending=null;this.queue=[];this.foot=[...ENTRY];this.setState('firstPerson');
     if(next==='home')this.home();else this.select(next);return;
    }
    if(!this.queue.length){
    if(this.returning){this.returning=false;this.selected=null;this.setOverview();this.setState('overview');}
    else this.finish();
    const next=this.pending;this.pending=null;if(next==='home')this.home();else if(next)this.select(next);
   }}return;
  }
  if(this.mode==='overview'){this.orbit.update();return;}
  if(!input)return;
  this.yaw-=input.turn()*dt*1.55;
  const dir=input.motion(),speed=input.fast?4.2:2.3;
  if(Math.hypot(dir.x,dir.z)>.01){
   const length=Math.max(1,Math.hypot(dir.x,dir.z));
   const dx=(Math.cos(this.yaw)*dir.x+Math.sin(this.yaw)*dir.z)*speed*dt/length;
   const dz=(-Math.sin(this.yaw)*dir.x+Math.cos(this.yaw)*dir.z)*speed*dt/length;
   this.foot=moveFoot(this.foot,dx,dz);
  }
  this.camera.position.x=this.foot[0];this.camera.position.z=this.foot[2];
  const nearExhibit=this.selected&&Math.hypot(this.foot[0]-this.selected.view[0],this.foot[2]-this.selected.view[2])<1.8;
  this.inspectEye=T.MathUtils.lerp(this.inspectEye,nearExhibit?this.selected.inspectEye:EYE,1-Math.exp(-dt*4));
  this.camera.position.y=T.MathUtils.lerp(this.camera.position.y,this.foot[1]+this.inspectEye,1-Math.exp(-dt*18));
  this.camera.quaternion.setFromEuler(new T.Euler(this.pitch,this.yaw,0,'YXZ'));
 }
 finish(){this.inspectEye=this.selected?.inspectEye||EYE;this.syncAngles();this.setState('firstPerson','inspect');}
 syncAngles(){const e=new T.Euler().setFromQuaternion(this.camera.quaternion,'YXZ');this.yaw=e.y;this.pitch=e.x;}
 look(dx,dy){if(this.mode!=='firstPerson')return;this.yaw-=dx*.003;this.pitch=clamp(this.pitch-dy*.003,-1.35,1.35);}
 dispose(){this.orbit.dispose();}
}
