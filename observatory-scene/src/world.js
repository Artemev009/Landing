import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {STAIR} from './config.js';
import {consoleDesk} from './console.js';
import {createRooms} from './rooms.js';
import {ANNEXES} from './rooms-layout.js';
import {GALLERY_END} from './gallery-layout.js';
export function createWorld(scene,renderer){
 scene.background=new T.Color('#17151c');scene.fog=new T.Fog('#17151c',48,100);
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.06).texture;pm.dispose();
 const metal=(c,m=.65,r=.36)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
 const mats={dark:metal('#29263d'),edge:metal('#59546f'),black:metal('#15151c'),warm:metal('#c2b9a2',.5,.4),silver:metal('#aaa9ad',.85,.25),violet:metal('#53426e'),lime:metal('#b8c94b',.4,.4)};
 mats.purple=new T.MeshStandardMaterial({color:'#7553a7',emissive:'#6d32c2',emissiveIntensity:1.3});mats.light=new T.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffc17c',emissiveIntensity:2});
 const texCanvas=document.createElement('canvas');texCanvas.width=256;texCanvas.height=256;const ctx=texCanvas.getContext('2d'),img=ctx.createImageData(256,256);let seed=413;
 for(let i=0;i<img.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=115+((seed>>>24)%60);img.data.set([v,v,v,255],i);}ctx.putImageData(img,0,0);
 const grain=new T.CanvasTexture(texCanvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(5,5);
 for(const m of [mats.dark,mats.edge,mats.warm]){m.bumpMap=grain;m.bumpScale=.018;m.roughnessMap=grain;}
 const fixed=new T.Group();scene.add(fixed);const dynamic=new T.Group();scene.add(dynamic);const pickables=[];
 function mesh(g,m,p=[0,0,0],parent=fixed){const o=new T.Mesh(g,m);o.position.set(...p);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const box=(w,h,d,p,m=mats.dark,parent=fixed)=>mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(.035,w/6,h/6,d/6)),m,p,parent);
 function cyl(r,h,p,m=mats.dark,parent=fixed,rt=r){return mesh(new T.CylinderGeometry(rt,r,h,64),m,p,parent);}
 function tube(a,b,r=.035,m=mats.edge,parent=fixed){const v=new T.Vector3(...a),end=new T.Vector3(...b),o=mesh(new T.CylinderGeometry(r,r,v.distanceTo(end),10),m,v.add(end).multiplyScalar(.5).toArray(),parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(new T.Vector3(...a)).normalize());return o;}
 function arc(r,y,a=0,b=Math.PI*2,m=mats.edge,t=.035,parent=fixed){const g=new T.TorusGeometry(r,t,8,Math.max(3,Math.ceil((b-a)*r*10)),b-a);g.rotateX(Math.PI/2);g.rotateY(-a);return mesh(g,m,[0,y,0],parent);}
 function label(text,w,h,p,rot=0,parent=fixed,color='#ded8c4'){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#24232d';x.fillRect(0,0,1024,256);x.strokeStyle='#71677c';x.strokeRect(10,10,1004,236);x.fillStyle=color;x.font='44px monospace';x.textAlign='center';x.fillText(text,512,148);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}),p,parent);o.rotation.y=rot;return o;
 }
 function bolts(r,y,n,parent=fixed){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;cyl(.035,.035,[r*Math.cos(a),y,r*Math.sin(a)],mats.silver,parent);}}
 cyl(8.7,.32,[0,-.55,0],mats.black);cyl(8.45,.12,[0,-.34,0],mats.violet);cyl(8.5,.38,[0,-.2,0]);arc(8.53,-.35,0,Math.PI*2,mats.purple,.023);
 cyl(7.85,.16,[0,-.08,0],mats.dark);cyl(2.4,.025,[0,.012,0],mats.black);arc(2.5,.03,0,Math.PI*2,mats.lime,.018);
 for(let r=2.7;r<7.7;r+=.9)arc(r,.008,0,Math.PI*2,mats.edge,.008);
 for(let i=0;i<32;i++){const a=i*Math.PI/16;tube([2.6*Math.cos(a),.009,2.6*Math.sin(a)],[7.8*Math.cos(a),.009,7.8*Math.sin(a)],.008,mats.edge);}
 // Back wall panels leave the front open as a permanent architectural section.
 for(let i=0;i<22;i++){
  const a=Math.PI*.94+i*Math.PI*1.12/21,x=7.65*Math.cos(a),z=7.65*Math.sin(a);
  if(z<-4.9&&ANNEXES.some(a=>Math.abs(x-a.x)<a.width/2+1.23))continue;
  const p=new T.Group();p.position.set(x,0,z);p.rotation.y=-a+Math.PI/2;fixed.add(p);
  box(2.48,4.9,.2,[0,2.45,0],mats.dark,p);box(.1,5,.24,[-1.21,2.5,-.05],mats.edge,p);
  for(const yy of [.3,2.5,4.7])for(const xx of [-1.05,1.05]){const bolt=mesh(new T.SphereGeometry(.024,6,4),mats.silver,[xx,yy,.12],p);}
  box(1.05,.05,.17,[0,4.45,.17],mats.light,p);box(1.05,.05,.17,[0,2.55,.17],mats.light,p);
  if(i%3===0){box(.7,1.65,.08,[0,.92,.16],mats.black,p);for(let j=0;j<12;j++)box(.56,.025,.02,[0,.3+j*.1,.21],mats.edge,p);}
 }
 // Segmented annular mezzanine, with an actual stair opening on the left.
 for(let i=0;i<144;i++){
  const a=i/144*Math.PI*2,b=(i+1)/144*Math.PI*2,mid=(a+b)/2,x=6.45*Math.cos(mid),z=6.45*Math.sin(mid);
  if(x<-4.9&&x>-6.7&&z>-1.9&&z<3.4)continue;
  const polygon=[[5.55*Math.cos(a),5.55*Math.sin(a)],[5.55*Math.cos(b),5.55*Math.sin(b)],[7.65*Math.cos(b),7.65*Math.sin(b)],[7.65*Math.cos(a),7.65*Math.sin(a)]],clipped=[];
  for(let j=0;j<polygon.length;j++){const p=polygon[j],q=polygon[(j+1)%polygon.length],pi=p[1]<=GALLERY_END,qi=q[1]<=GALLERY_END;if(pi)clipped.push(p);if(pi!==qi){const t=(GALLERY_END-p[1])/(q[1]-p[1]);clipped.push([p[0]+(q[0]-p[0])*t,GALLERY_END]);}}
  if(clipped.length<3)continue;
  const sh=new T.Shape();clipped.forEach(([x,z],i)=>i?sh.lineTo(x,z):sh.moveTo(x,z));sh.closePath();
  const o=mesh(new T.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:false,curveSegments:2}),mats.dark,[0,3,0]);o.rotation.x=Math.PI/2;
  if(5.6*Math.sin(mid)<GALLERY_END){
   if(i%4===0)tube([5.6*Math.cos(mid),3,5.6*Math.sin(mid)],[5.6*Math.cos(mid),4.05,5.6*Math.sin(mid)],.025,mats.edge);
   arc(5.6,4.05,a,b,mats.lime,.019);arc(5.6,3.55,a,b,mats.edge,.012);
  }
 }
 // Open east-end threshold; no railing or invisible wall spans this edge.
 box(.8,.025,.08,[6.25,3.012,3.27],mats.edge);
 for(const x of [5.85,6.65])tube([x,3,3.25],[x,4.05,3.25],.025,mats.edge);
 for(let i=0;i<18;i++){
  const a=i*Math.PI*2/18;if(Math.sin(a)> .44||ANNEXES.some(r=>Math.abs(7.15*Math.cos(a)-r.x)<.95&&Math.abs(7.15*Math.sin(a)-r.zFront)<.7))continue;tube([7.15*Math.cos(a),0,7.15*Math.sin(a)],[7.15*Math.cos(a),3,7.15*Math.sin(a)],.075);
 }
 const s=STAIR,run=(s.z2-s.z1)/s.steps;
 for(let i=0;i<s.steps;i++){
  const h=(i+1)*3/s.steps,z=s.z2-(i+.5)*run;
  box(s.x2-s.x1,.12,run,[ (s.x1+s.x2)/2,h-.06,z],mats.edge);
  box(s.x2-s.x1-.12,.018,.035,[(s.x1+s.x2)/2,h+.012,z+run*.45],mats.light);
 }
 for(const x of [s.x1,s.x2]){
  tube([x,.06,s.z2],[x,3,s.z1],.075);tube([x,1.02,s.z2],[x,4.02,s.z1],.032,mats.lime);
  for(let i=0;i<=6;i++){const t=i/6,y=t*3,z=s.z2-t*(s.z2-s.z1);tube([x,y,z],[x,y+1,z],.024);}
 }
 // Door portal on the front-left. No invisible plane spans the opening.
 box(.25,3,.42,[-5.5,1.5,6.5]);box(.25,3,.42,[-3.5,1.5,6.5]);box(2.25,.25,.42,[-4.5,2.95,6.5]);box(1.5,.1,3.1,[-4.5,-.05,7.9],mats.warm);
 label('OBSERVATORY / 02',1.8,.35,[-4.5,2.62,6.74]);box(.18,.18,.1,[-3.5,1.25,6.75],mats.lime);label('ВХОД',.7,.22,[-4.5,.03,8.7]).rotation.x=-Math.PI/2;
 for(let i=0;i<45;i++){
  const a=.1+i*(Math.PI-.2)/44,x=7.65*Math.cos(a),z=7.65*Math.sin(a);
  if(x>-5.5&&x<-3.4)continue;
  tube([x,0,z],[x,1.03,z],.024);const b=a+.06;arc(7.65,1.03,a,b,mats.lime,.018);
  for(const yy of [.27,.48,.69])arc(7.65,yy,a,b,mats.edge,.009);
 }
 const entryHit=box(1.45,2.4,.03,[-4.5,1.2,6.5],new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));entryHit.userData.action='entry';pickables.push(entryHit);
 // Dome panels use a continuous spherical surface, edged with structural ribs.
 function shell(u0,u1,v0,v1,r=7.85){
  const pos=[],idx=[],nu=8,nv=10;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=u0+(u1-u0)*i/nu,v=v0+(v1-v0)*j/nv;pos.push(r*Math.sin(u),5+r*Math.cos(u)*Math.cos(v),r*Math.cos(u)*Math.sin(v));}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
  // Close outer and inner skins with edge faces so the panels have real thickness.
  const count=pos.length/3,outer=pos.slice(),faces=idx.slice();
  for(let k=0;k<outer.length;k+=3){const scale=(r-.11)/r;pos.push(outer[k]*scale,5+(outer[k+1]-5)*scale,outer[k+2]*scale);}
  for(let k=0;k<faces.length;k+=3)idx.push(faces[k]+count,faces[k+2]+count,faces[k+1]+count);
  const bridge=(a,b)=>idx.push(a,b,a+count,b,b+count,a+count);
  for(let i=0;i<nu;i++){bridge(i*(nv+1),(i+1)*(nv+1));bridge(i*(nv+1)+nv,(i+1)*(nv+1)+nv);}
  for(let j=0;j<nv;j++){bridge(j,j+1);bridge(nu*(nv+1)+j,nu*(nv+1)+j+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
 }
 const panelmat=metal('#35304e',.72,.4);panelmat.side=T.DoubleSide;
 for(const side of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const u0=side*(.18+i*(Math.PI/2-.18)/6),u1=side*(.18+(i+1)*(Math.PI/2-.18)/6),v0=-Math.PI/2+j*(Math.PI/2+.18)/6,v1=-Math.PI/2+(j+1)*(Math.PI/2+.18)/6;
  mesh(shell(u0,u1,v0+.006,v1-.006),panelmat);
 }
 function rib(u,v0=-Math.PI/2,v1=.18,r=7.72,m=mats.edge,thick=.045){const pts=Array.from({length:41},(_,i)=>{const v=v0+(v1-v0)*i/40;return new T.Vector3(r*Math.sin(u),5+r*Math.cos(u)*Math.cos(v),r*Math.cos(u)*Math.sin(v));});return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,thick,8,false),m);}
 for(let i=-6;i<=6;i++)rib(i*Math.PI/12);
 for(const u of [-1.4,-1.15,-.9,-.65,-.4,.4,.65,.9,1.15,1.4])rib(u,-1.55,.18,7.81,mats.black,.065);
 for(const u of [-.18,.18]){rib(u,-Math.PI/2,.18,7.92,mats.edge,.09);rib(u,-Math.PI/2,.18,8.02,mats.purple,.018);}
 arc(7.85,5,Math.PI*.94,Math.PI*2.06,mats.edge,.12);
 // Two curved shutter leaves slide in opposite directions on concentric rails.
 const shutters=[];
 for(const side of [-1,1]){const g=new T.Group();dynamic.add(g);const leaf=mesh(shell(side*.002,side*.18,-Math.PI/2,.18,7.96),panelmat,[0,0,0],g);g.position.y=5;leaf.position.y=-5;shutters.push({g,side});}
 const stars=[];for(let i=0;i<750;i++){const a=i*2.399963,yy=.1+(i%313)/360,r=70;stars.push(r*Math.sqrt(1-yy*yy)*Math.cos(a),r*yy,r*Math.sqrt(1-yy*yy)*Math.sin(a));}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(stars,3));const starMesh=new T.Points(sg,new T.PointsMaterial({color:'#c6c6df',size:.1,sizeAttenuation:true,fog:false}));scene.add(starMesh);
 let openness=.8,domeTarget=.8,az=0,alt=.68,targetAz=0,targetAlt=.68;
 // Telescope azimuth bearing, fork, elevation axle, and open truss optics.
 cyl(1.87,.55,[0,.29,0],mats.black);cyl(1.94,.13,[0,.58,0],mats.edge);bolts(1.78,.66,48);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2,p=new T.Group();p.position.set(1.84*Math.cos(a),.3,1.84*Math.sin(a));p.rotation.y=-a+Math.PI/2;fixed.add(p);box(.38,.25,.04,[0,0,0],mats.dark,p);for(let j=0;j<5;j++)box(.3,.012,.02,[0,-.08+j*.04,.025],mats.edge,p);}
 const yaw=new T.Group();yaw.scale.setScalar(1.42);yaw.position.y=.69;dynamic.add(yaw);cyl(1.64,.2,[0,.1,0],mats.dark,yaw);bolts(1.48,.21,40,yaw);
 for(const x of [-1.4,1.4]){
  const shape=new T.Shape();shape.moveTo(-.7,0);shape.lineTo(.7,0);shape.lineTo(.38,2.8);shape.quadraticCurveTo(0,3.25,-.38,2.8);shape.closePath();
  const o=mesh(new T.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.04,bevelThickness:.04}),mats.dark,[x-.15,.15,0],yaw);o.rotation.y=Math.PI/2;
  const axle=cyl(.52,.3,[x,2.8,0],mats.edge,yaw);axle.rotation.z=Math.PI/2;
  const cap=cyl(.24,.34,[x,2.8,0],mats.lime,yaw);cap.rotation.z=Math.PI/2;
 }
 const pitch=new T.Group();pitch.position.set(0,2.8,0);yaw.add(pitch);
 // Local optical axis +Y, elevation pivot passes through the lower optical cage.
 cyl(1.03,1.5,[0,-.35,0],mats.dark,pitch);cyl(.96,.1,[0,.44,0],mats.black,pitch);cyl(.9,.05,[0,.5,0],new T.MeshPhysicalMaterial({color:'#59566f',metalness:1,roughness:.08}),pitch);
 for(const y of [-1.12,-.9,.42,3.8]){
  const ring=mesh(new T.TorusGeometry(y===3.8?1.06:1.08,.085,10,80),mats.edge,[0,y,0],pitch);ring.rotation.x=Math.PI/2;bolts(y===3.8?1.06:1.08,y+.085,32,pitch);
 }
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,b=a+Math.PI/4;tube([1.04*Math.cos(a),.4,1.04*Math.sin(a)],[1.04*Math.cos(b),3.8,1.04*Math.sin(b)],.046,mats.silver,pitch);}
 cyl(.24,.55,[0,3.65,0],mats.black,pitch);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;tube([0,3.8,0],[Math.cos(a),3.8,Math.sin(a)],.018,mats.edge,pitch);}
 for(let i=0;i<12;i++){const a=i*Math.PI/6,p=new T.Group();p.position.set(1.025*Math.cos(a),-.4,1.025*Math.sin(a));p.rotation.y=-a+Math.PI/2;pitch.add(p);box(.42,.8,.05,[0,0,0],mats.edge,p);for(let j=0;j<6;j++)box(.3,.025,.025,[0,-.26+j*.1,.035],mats.black,p);}
 // A stationary relay eyepiece keeps the observing position at human eye height.
 tube([-1.65,1.65,0],[-2.25,1.65,0],.09,mats.black);tube([-1.65,1.65,0],[-1.65,3.8,0],.075,mats.edge);
 const relay=cyl(.15,.16,[-2.3,1.65,0],mats.black);relay.rotation.z=Math.PI/2;
 box(.55,.08,.42,[-2.1,1.2,0],mats.dark);tube([-2.1,0,0],[-2.1,1.2,0],.055,mats.edge);label('ОКУЛЯР',.6,.15,[-2.15,1.02,.24]);
 const eyepiece=cyl(.13,.5,[-1.26,-.7,0],mats.black,pitch);eyepiece.rotation.z=Math.PI/2;const eyering=cyl(.18,.09,[-1.53,-.7,0],mats.edge,pitch);eyering.rotation.z=Math.PI/2;
 // Cable loom is fixed to the fork with a flexible loop beside the elevation pivot.
 for(let j=0;j<4;j++){const pts=[[ -1.7-j*.055,.2,.3],[-1.72-j*.055,.9,.3],[-1.55-j*.055,1.9,.26],[-1.6-j*.055,2.65,.2]].map(a=>new T.Vector3(...a));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.025,6,false),mats.black,[0,0,0],yaw);}
 const telescopeHit=cyl(1.2,4.8,[0,1.6,0],new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),pitch);telescopeHit.userData.action='aim';pickables.push(telescopeHit);
 // Retain the redesigned workstation while restoring the first visual version.
 const roomMaterials={paint:mats.dark,black:mats.black,edge:mats.edge,steel:mats.silver,rubber:mats.black,warm:mats.warm,lime:mats.lime,lamp:mats.light};
 consoleDesk(fixed,roomMaterials,pickables);
 createRooms(fixed,roomMaterials,pickables,scene);
 label('02  /  OPTICAL OBSERVATORY',3.3,.46,[0,1.3,-7.42]);
 const hemi=new T.HemisphereLight('#d3cfed','#45372f',1.25);scene.add(hemi);
 const key=new T.DirectionalLight('#dfdcff',2.2);key.position.set(3,15,12);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-12,right:12,top:15,bottom:-12,near:1,far:45});key.shadow.normalBias=.035;scene.add(key);
 const fill=new T.DirectionalLight('#9d81df',1.8);fill.position.set(-12,10,-3);scene.add(fill);
 for(const [x,y,z] of [[-5,3.7,-3],[4,3.8,-4],[0,6,-5],[4,2,3]]){const l=new T.PointLight('#c6b8eb',20,10,2);l.position.set(x,y,z);scene.add(l);}
 // Combine static geometry by material to keep the detailed model inexpensive.
 fixed.updateMatrixWorld(true);const batches=new Map(),keep=[];
 fixed.traverse(o=>{if(o.isMesh){if(o.material.transparent){keep.push(o);return;}const g=o.geometry.clone().applyMatrix4(o.matrixWorld);const n=g.index?g.toNonIndexed():g;for(const k of Object.keys(n.attributes))if(!['position','normal','uv'].includes(k))n.deleteAttribute(k);if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material).push(n);}});
 for(const o of keep)scene.attach(o);scene.remove(fixed);
 for(const [mat,gs] of batches){const g=mergeGeometries(gs,false);const o=new T.Mesh(g,mat);o.castShadow=true;o.receiveShadow=true;scene.add(o);}
 // Preserve animation pivots while batching hardware in each local coordinate system.
 function batchMoving(group){
  group.updateWorldMatrix(true,true);const inverse=group.matrixWorld.clone().invert(),bins=new Map(),parts=[];
  group.traverse(o=>{if(o.isMesh&&!o.material.transparent){const g=o.geometry.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)),n=g.index?g.toNonIndexed():g;if(!bins.has(o.material))bins.set(o.material,[]);bins.get(o.material).push(n);parts.push(o);}});
  for(const o of parts)o.removeFromParent();
  for(const [m,gs] of bins){const o=new T.Mesh(mergeGeometries(gs,false),m);o.castShadow=true;o.receiveShadow=true;group.add(o);}
 }
 yaw.remove(pitch);batchMoving(yaw);yaw.add(pitch);batchMoving(pitch);
 const overviewPickables=[];scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)overviewPickables.push(o);});
 return {pickables,overviewPickables,setExploded(){},toggleDome(){domeTarget=domeTarget>.5?0:1;},aim(){targetAz=targetAz===0?.34:0;targetAlt=targetAlt<.8?1.0:.68;},update(dt,reduced){const before=[openness,az,alt];const k=reduced?1:1-Math.exp(-2.2*dt);openness=T.MathUtils.lerp(openness,domeTarget,k);az=T.MathUtils.lerp(az,targetAz,k);alt=T.MathUtils.lerp(alt,targetAlt,k);yaw.rotation.y=az;pitch.rotation.z=-alt;for(const {g,side} of shutters)g.rotation.z=-side*openness*.18;if(before.some((v,i)=>Math.abs(v-[openness,az,alt][i])>.00001))renderer.shadowMap.needsUpdate=true;return {openness,domeTarget,moving:Math.abs(openness-domeTarget)>.005,az,alt};}};
}


