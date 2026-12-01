import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createFlowRibbon,UPPER_FLOW,GROUND_FLOW} from '../src/flow.js';
import {PLANTERS} from '../src/config.js';

test('flow ribbon keeps its width and orientation through a vertical bend',()=>{
 const {geometry}=createFlowRibbon([[0,3,0],[0,3,1],[0,2,1.1],[0,.1,1.1],[0,.1,2]],200);
 const position=geometry.getAttribute('position');
 let previous=null;
 for(let i=0;i<position.count;i+=2){
  const left=new Vector3().fromBufferAttribute(position,i);
  const right=new Vector3().fromBufferAttribute(position,i+1);
  const across=right.sub(left);
  assert.ok(Math.abs(across.length()-.96)<.002,'constant width');
  across.normalize();
  if(previous)assert.ok(across.dot(previous)>.9,'no side flip or kink');
  previous=across;
 }
 geometry.dispose();
});

test('exposed ground flow clears the planter and the hanging cascade is enclosed',()=>{
 const planter=PLANTERS.find(p=>p.y===0);
 const {curve,geometry}=createFlowRibbon(GROUND_FLOW,100,()=>.38);
 for(let i=0;i<=200;i++){
  const p=curve.getPoint(i/200);
  const dx=Math.max(planter.x-planter.w/2-p.x,0,p.x-planter.x-planter.w/2);
  const dz=Math.max(planter.z-planter.d/2-p.z,0,p.z-planter.z-planter.d/2);
  assert.ok(Math.hypot(dx,dz)>.38,'ground stream must not run beneath planter');
 }
 assert.ok(UPPER_FLOW.every(p=>p[1]>=3.2),'upper ribbon stops at terrace surface');
 geometry.dispose();
});
