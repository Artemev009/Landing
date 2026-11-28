import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {CameraController} from '../src/camera.js';
import {EYE,EXHIBITS,SPHERE_STAIR_BASE,SPHERE_STAIR_TOP} from '../src/config.js';
import {NavigationSystem} from '../src/navigation.js';

test('walking turns to face each leg before advancing, including a reverse turn',()=>{
 const camera=new PerspectiveCamera(70,1,0.1,200);
 camera.position.set(0,EYE,0);
 camera.lookAt(0,EYE,-1);
 const controller=Object.create(CameraController.prototype);
 controller.camera=camera;
 controller.foot=[0,0,0];
 controller.queue=[{kind:'walk',points:[[0,0,0],[0,0,-2],[2,0,-2],[2,0,0]],duration:3,phase:'walk'}];
 controller.onState=()=>{};
 controller.setState=()=>{};
 controller.finish=()=>{};
 let movingFrames=0,smallestFacing=1,worstFrame='';
 for(let frame=0;frame<1200&&controller.queue.length;frame++){
  const previous=camera.position.clone();
  controller.update(1/60,null);
  const displacement=camera.position.clone().sub(previous).setY(0);
  if(displacement.length()<0.001)continue;
  const forward=new Vector3(0,0,-1).applyQuaternion(camera.quaternion).setY(0).normalize();
  const facing=forward.dot(displacement.normalize());
  if(facing<smallestFacing){smallestFacing=facing;worstFrame=`frame=${frame} from=${previous.toArray()} to=${camera.position.toArray()} forward=${forward.toArray()}`;}
  movingFrames++;
 }
 assert.equal(controller.queue.length,0,'route completes');
 assert.ok(movingFrames>100,'route advances');
 assert.ok(smallestFacing>.86,`camera faces travel throughout route: ${smallestFacing} ${worstFrame}`);
 assert.ok(camera.position.distanceTo(new Vector3(2,EYE,0))<0.01);
});

test('chart to sphere walk turns through its staircase without sliding sideways',()=>{
 const nav=new NavigationSystem();
 const chart=EXHIBITS.find(exhibit=>exhibit.id==='chart');
 const sphere=EXHIBITS.find(exhibit=>exhibit.id==='sphere');
 const camera=new PerspectiveCamera(70,1,0.1,200);
 camera.position.set(chart.view[0],chart.view[1]+EYE,chart.view[2]);
 camera.lookAt(...chart.target);
 const controller=Object.create(CameraController.prototype);
 Object.assign(controller,{camera,nav,foot:[...chart.view],queue:[],onState:()=>{},setState:()=>{},finish:()=>{}});
 const route=[nav.route(chart.view,SPHERE_STAIR_BASE),nav.route(SPHERE_STAIR_BASE,SPHERE_STAIR_TOP),nav.route(SPHERE_STAIR_TOP,sphere.view)].flatMap((part,i)=>i?part.slice(1):part);
 controller.enqueueWalk(route);
 let movingFrames=0,smallestFacing=1;
 for(let frame=0;frame<5000&&controller.queue.length;frame++){
  const previous=camera.position.clone();
  controller.update(1/60,null);
  const displacement=camera.position.clone().sub(previous).setY(0);
  if(displacement.length()<0.001)continue;
  const forward=new Vector3(0,0,-1).applyQuaternion(camera.quaternion).setY(0).normalize();
  smallestFacing=Math.min(smallestFacing,forward.dot(displacement.normalize()));
  movingFrames++;
 }
 assert.equal(controller.queue.length,0,'sphere route completes');
 assert.ok(movingFrames>100);
 assert.ok(smallestFacing>.86,`camera faces staircase and path: ${smallestFacing}`);
 assert.ok(camera.position.distanceTo(new Vector3(sphere.view[0],sphere.view[1]+EYE,sphere.view[2]))<0.01);
});
