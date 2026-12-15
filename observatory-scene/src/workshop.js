import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const V=a=>new T.Vector3(...a);
export function workshop(root){
 function mesh(g,m,p=[0,0,0],parent=root){const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
 function box(w,h,d,p,m,parent=root,bevel=.025){const g=Math.min(w,h,d)<.065||bevel<.012?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w*.2,h*.2,d*.2));const uv=g.attributes.uv,n=g.attributes.normal,pos=g.attributes.position;for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));uv.setXY(i,ny>.7?pos.getX(i):nx>.7?pos.getZ(i):pos.getX(i),ny>.7?pos.getZ(i):pos.getY(i));}return mesh(g,m,p,parent);}
 function cyl(r,h,p,m,parent=root,rt=r,segments=64){return mesh(new T.CylinderGeometry(rt,r,h,segments),m,p,parent);}
 function beam(a,b,w,d,m,parent=root){const av=V(a),bv=V(b),o=box(w,av.distanceTo(bv),d,av.clone().add(bv).multiplyScalar(.5).toArray(),m,parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return o;}
 function tube(a,b,r,m,parent=root){const av=V(a),bv=V(b),o=cyl(r,av.distanceTo(bv),av.clone().add(bv).multiplyScalar(.5).toArray(),m,parent,r,12);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return o;}
 function path(points,r,m,parent=root){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V)),Math.max(16,points.length*6),r,8,false),m,[0,0,0],parent);}
 function ring(r,y,thick,m,parent=root,a=0,b=Math.PI*2){const g=new T.TorusGeometry(r,thick,6,Math.max(3,Math.ceil((b-a)*r*8)),b-a);g.rotateX(Math.PI/2);g.rotateY(-a);return mesh(g,m,[0,y,0],parent);}
 function annulus(inner,outer,y,h,m,parent=root,a=0,b=Math.PI*2){const sh=new T.Shape();sh.absarc(0,0,outer,a,b,false);sh.lineTo(inner*Math.cos(b),inner*Math.sin(b));sh.absarc(0,0,inner,b,a,true);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:Math.max(4,Math.ceil((b-a)*24))});g.rotateX(Math.PI/2);return mesh(g,m,[0,y,0],parent);}
 function lathe(profile,m,parent=root){return mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),m,[0,0,0],parent);}
 function plate(points,depth,p,m,parent=root){const sh=new T.Shape();points.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:.035,bevelThickness:.025,steps:1});return mesh(g,m,p,parent);}
 function label(text,w,h,p,mColor='#c3bca7',parent=root){const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#1b1c21';x.fillRect(0,0,1024,256);x.strokeStyle='#645e50';x.strokeRect(12,12,1000,232);x.fillStyle=mColor;x.font='45px monospace';x.textAlign='center';x.fillText(text,512,146);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}),p,parent);}
 return {mesh,box,cyl,beam,tube,path,ring,annulus,lathe,plate,label};
}
export function batch(group,exclude=[]){
 group.updateWorldMatrix(true,true);const inverse=group.matrixWorld.clone().invert(),bins=new Map(),parts=[];
 group.traverse(o=>{if(!o.isMesh||o.material.transparent||o.material.map||exclude.some(e=>{let p=o;while(p){if(p===e)return true;p=p.parent;}return false;}))return;let g=o.geometry.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));if(g.index)g=g.toNonIndexed();for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);if(!bins.has(o.material))bins.set(o.material,[]);bins.get(o.material).push(g);parts.push(o);});
 for(const o of parts)o.removeFromParent();for(const [m,gs] of bins){const o=new T.Mesh(mergeGeometries(gs,false),m);o.castShadow=true;o.receiveShadow=true;group.add(o);}
}
