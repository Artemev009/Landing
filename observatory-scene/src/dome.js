import * as T from 'three';
import {workshop,batch} from './workshop.js';
export const domePoint=(u,v,r=7.85)=>new T.Vector3(r*Math.sin(u),5+r*Math.cos(u)*Math.cos(v),r*Math.cos(u)*Math.sin(v));
export function panelGeometry(u0,u1,v0,v1,r=7.85,thickness=.19){
 const pos=[],norm=[],uv=[],idx=[],nu=Math.max(4,Math.ceil(Math.abs(u1-u0)*32)),nv=Math.max(4,Math.ceil(Math.abs(v1-v0)*32));
 for(const inner of [false,true])for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const u=u0+(u1-u0)*i/nu,v=v0+(v1-v0)*j/nv,p=domePoint(u,v,r-(inner?thickness:0)),n=p.clone().sub(new T.Vector3(0,5,0)).normalize().multiplyScalar(inner?-1:1);pos.push(...p.toArray());norm.push(...n.toArray());uv.push((u-u0)*r,(v-v0)*r*Math.cos(u));
 }
 const count=(nu+1)*(nv+1),reverse=u1<u0;
 function tri(a,b,c,flip=false){if(flip)idx.push(a,c,b);else idx.push(a,b,c);}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;tri(a,a+1,b,reverse);tri(b,a+1,b+1,reverse);tri(a+count,b+count,a+1+count,reverse);tri(b+count,b+1+count,a+1+count,reverse);}
 // Separate rim vertices keep the broad skins smooth and the cut edges flat.
 function rim(a,b){const verts=[a,b,b+count,a+count].map(i=>new T.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]));const n=verts[1].clone().sub(verts[0]).cross(verts[3].clone().sub(verts[0])).normalize();const base=pos.length/3;for(let i=0;i<4;i++){pos.push(...verts[i].toArray());norm.push(...n.toArray());uv.push(i%2,i>1?.19:0);}idx.push(base,base+1,base+2,base,base+2,base+3);}
 for(let i=0;i<nu;i++){rim(i*(nv+1),(i+1)*(nv+1));rim((i+1)*(nv+1)+nv,i*(nv+1)+nv);}
 for(let j=0;j<nv;j++){rim(j+1,j);rim(nu*(nv+1)+j,nu*(nv+1)+j+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
export function dome(root,dynamic,m){
 const {mesh,box,cyl,tube,path,ring,beam}=workshop(root),pi=Math.PI;
 // A shallow flange / deep web / inner flange form the curved roof's load-bearing ribs.
 function girder(u,v0,v1,r=7.65,width=.17,depth=.22,parent=root){
  const count=38;
  for(let i=0;i<count;i++){
   const a=v0+(v1-v0)*i/count,b=v0+(v1-v0)*(i+1)/count;
   const p=domePoint(u,a,r),q=domePoint(u,b,r),center=p.clone().add(q).multiplyScalar(.5),tangent=q.clone().sub(p).normalize(),side=new T.Vector3(Math.cos(u),-Math.sin(u)*Math.cos((a+b)/2),-Math.sin(u)*Math.sin((a+b)/2)).normalize(),radial=new T.Vector3().crossVectors(side,tangent).normalize();
   const basis=new T.Matrix4().makeBasis(side,tangent,radial),quat=new T.Quaternion().setFromRotationMatrix(basis),len=p.distanceTo(q)+.025;
   for(const [w,d,offset] of [[width,.035,depth/2],[.045,depth,0],[width,.035,-depth/2]]){const o=box(w,len,d,center.clone().addScaledVector(radial,offset).toArray(),m.paint,parent,.009);o.quaternion.copy(quat);}
  }
 }
 const panelMats=Array.from({length:4},(_,i)=>{const a=m.shell.clone();a.color.offsetHSL(0,0,(i-1.5)*.009);a.roughness=.63+i*.025;return a;});
 for(const side of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<7;j++){
  const u0=side*(.18+i*(pi/2-.18)/6),u1=side*(.18+(i+1)*(pi/2-.18)/6),v0=-pi/2+j*(pi/2+.18)/7,v1=-pi/2+(j+1)*(pi/2+.18)/7;
  mesh(panelGeometry(u0+side*.002,u1-side*.002,v0+.004,v1-.004),panelMats[(i+j)%4]);
 }
 for(const side of [-1,1])for(let i=0;i<=6;i++)girder(side*(.18+i*(pi/2-.18)/6),-pi/2,.18);
 // Transverse webs brace adjacent ribs. Light diagonal ties follow the panel bays.
 for(const v of [-1.32,-1.02,-.72,-.42,-.12])for(const side of [-1,1]){
  const n=28;for(let i=0;i<n;i++){const u=side*(.18+(Math.PI/2-.18)*i/n),un=side*(.18+(Math.PI/2-.18)*(i+1)/n);beam(domePoint(u,v,7.58).toArray(),domePoint(un,v,7.58).toArray(),.085,.15,m.paint);}
 }
 for(const side of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  const u=side*(.2+i*.23),v=-1.3+j*.29;tube(domePoint(u,v,7.55).toArray(),domePoint(u+side*.21,v+.27,7.55).toArray(),.012,m.edge);
 }
 // The front arch is a thick exposed section through the roof.
 for(const r of [7.6,7.88]){
  const pts=Array.from({length:90},(_,i)=>domePoint(-pi/2+pi*i/89,.18,r).toArray());path(pts,r<7.7?.075:.1,m.edge);
 }
 mesh(panelGeometry(-pi/2+.001,pi/2-.001,.145,.215,7.96,.4),m.paint);
 // Curved guides on either side of the slit, raised clear of the main skins.
 for(const u of [-.18,.18]){
  girder(u,-pi/2,.18,8.28,.22,.16);
  path(Array.from({length:44},(_,i)=>domePoint(u,-pi/2+(pi/2+.18)*i/43,8.14).toArray()),.012,m.purple);
  for(const v of [-1.4,-.9,-.35,.15]){const p=domePoint(u,v,8.12);const o=box(.23,.18,.25,p.toArray(),m.black);o.rotation.z=-u;}
 }
 // Traversing rails lie in XY planes at fixed Z, matching the shutter rotation axis.
 const railStations=[-.9,-.45,.13];
 for(const v of railStations){
  const z=domePoint(.09,v,8.1).z,rho=Math.sqrt(8.22*8.22-z*z);
  for(const dz of [-.045,.045])path(Array.from({length:35},(_,i)=>{const a=-.52+i*1.04/34;return [rho*Math.sin(a),5+rho*Math.cos(a),z+dz];}),.025,m.edge);
  for(const a of [-.56,.56]){const rr=Math.sqrt(7.85*7.85-z*z);beam([rr*Math.sin(a),5+rr*Math.cos(a),z],[rho*Math.sin(a),5+rho*Math.cos(a),z],.15,.16,m.paint);}
 }
 const leaves=[];
 for(const side of [-1,1]){const g=new T.Group();g.position.y=5;dynamic.add(g);const leaf=mesh(panelGeometry(side*.001,side*.18,-pi/2,.18,8.02,.16),m.shell,[0,-5,0],g);for(const v of railStations){const p=domePoint(side*.09,v,8.1);const roller=cyl(.075,.12,[p.x,p.y-5,p.z],m.bronze,g,.075,16);roller.rotation.x=Math.PI/2;const anchor=domePoint(side*.09,v,8.025);tube([anchor.x,anchor.y-5,anchor.z],[p.x,p.y-5,p.z],.035,m.paint,g);}
 batch(g);leaves.push({g,side});}
 // Bearing pads terminate the ribs at the heavy azimuth ring.
 for(let i=0;i<20;i++){const a=.78*pi+i*(1.44*pi)/19;const g=new T.Group();g.position.set(7.85*Math.cos(a),4.97,7.85*Math.sin(a));g.rotation.y=-a;root.add(g);box(.35,.25,.5,[0,0,0],m.paint,g);cyl(.075,.3,[0,.15,0],m.edge,g);}
 ring(7.85,5,.12,m.paint,root,.78*pi,2.22*pi);ring(7.91,5.08,.025,m.purple,root,.78*pi,2.22*pi);
 return leaves;
}

