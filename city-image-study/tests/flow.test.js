import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createFlowRibbon} from '../src/flow.js';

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
