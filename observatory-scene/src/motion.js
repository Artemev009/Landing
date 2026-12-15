import * as T from 'three';

// Integrate a smooth velocity ramp. Speed and acceleration are continuous at
// both ends and at the join with the constant-speed part of a walk.
export function walkProgress(value){
 const t=T.MathUtils.clamp(value,0,1),ramp=.16;
 const start=u=>{const x=u/ramp;return ramp*(x*x*x-.5*x*x*x*x)/(1-ramp);};
 return t<ramp?start(t):t>1-ramp?1-start(1-t):(t-ramp/2)/(1-ramp);
}

// Round only corners that fit inside the visitor's actual walkable space.
// Narrow doorways and landings retain the original validated route when needed.
export function smoothWalkRoute(route,nav){
 if(route.length<3)return route.map(p=>[...p]);
 const result=[[...route[0]]];
 for(let i=1;i<route.length-1;i++){
  const a=new T.Vector3(...route[i-1]),b=new T.Vector3(...route[i]),c=new T.Vector3(...route[i+1]);
  const incoming=b.distanceTo(a),outgoing=b.distanceTo(c);
  if(incoming<.01||outgoing<.01){result.push([...route[i]]);continue;}
  const before=b.clone().lerp(a,Math.min(.3,.72/incoming));
  const after=b.clone().lerp(c,Math.min(.3,.72/outgoing));
  const curve=new T.QuadraticBezierCurve3(before,b,after);
  const samples=Array.from({length:13},(_,j)=>curve.getPoint(j/12).toArray());
  const safe=nav.segmentSafe(result.at(-1),samples[0])&&samples.slice(1).every((p,j)=>nav.segmentSafe(samples[j],p))&&nav.segmentSafe(samples.at(-1),route[i+1]);
  if(safe)result.push(...samples);else result.push([...route[i]]);
 }
 result.push([...route.at(-1)]);return result;
}

export function walkPath(points){
 const vectors=points.map(p=>new T.Vector3(...p)),lengths=[0];
 for(let i=1;i<vectors.length;i++)lengths.push(lengths.at(-1)+vectors[i].distanceTo(vectors[i-1]));
 const distance=lengths.at(-1);
 return {distance,sample(value){
  if(vectors.length===1)return vectors[0].clone();
  const d=T.MathUtils.clamp(value,0,distance);
  let i=1;while(i<lengths.length-1&&lengths[i]<d)i++;
  const span=lengths[i]-lengths[i-1];
  return vectors[i-1].clone().lerp(vectors[i],span>0?(d-lengths[i-1])/span:0);
 }};
}
