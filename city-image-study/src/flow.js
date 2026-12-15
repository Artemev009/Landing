import * as T from 'three';

export const UPPER_FLOW=[[-8,7.25,-6],[-8,7.25,-2],[-7.9,6.8,-1],[-7.9,3.8,1],[-6.5,3.27,2],[-2,3.27,3],[1,3.27,3],[3.5,3.27,2.8],[7.9,3.27,3],[8,3.27,7],[8.1,3.27,9.2],[9.1,3.27,10.2],[9.1,3.27,11.5],[9.1,3.27,12.03]];
export const GROUND_FLOW=[[9.1,.08,16.2],[8.4,.08,16.45],[6.5,.08,16.5],[4.2,.08,16.5],[2.5,.08,16.55],[2.35,.08,17.35]];

export function createFlowRibbon(points,segments=320,widthAt=()=>.48){
 const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)),false,'centripetal');
 const positions=[],indices=[],uv=[];
 const side=new T.Vector3();
 const tangent=new T.Vector3();
 for(let i=0;i<=segments;i++){
  const u=i/segments,p=curve.getPoint(u);
  tangent.copy(curve.getTangent(u)).normalize();
  const planar=new T.Vector3(tangent.z,0,-tangent.x);
  if(i===0){side.copy(planar.lengthSq()>.0001?planar:new T.Vector3(1,0,0)).normalize();}
  else{
   // Transport the previous cross-section through vertical bends; recomputing it
   // from world-up alone can flip the ribbon or pinch it into a triangle.
   side.addScaledVector(tangent,-side.dot(tangent));
   if(side.lengthSq()<.0001)side.set(1,0,0).addScaledVector(tangent,-tangent.x);
   side.normalize();
   if(planar.lengthSq()>.04){
    planar.normalize();if(planar.dot(side)<0)planar.negate();
    side.lerp(planar,.12).addScaledVector(tangent,-side.dot(tangent)).normalize();
   }
  }
  const halfWidth=widthAt(p,tangent);
  for(const sign of [-1,1]){
   positions.push(p.x+side.x*halfWidth*sign,p.y+.04+side.y*halfWidth*sign,p.z+side.z*halfWidth*sign);
   uv.push((sign+1)/2,i/20);
  }
  if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return {curve,geometry};
}
