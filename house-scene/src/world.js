import {PLAN,planZ,planPoint,FRONT_SHIFT,FURNITURE_OFFSETS} from './layout.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {STAIRS,ROOM_BY_ID} from './config.js';
import {makeElevation,buildRoof,buildStair,foundation} from './architecture.js';
import {diningChair,barStool,islandCounter} from './furniture.js';
import {lounge,olive} from './lounge.js';
import {finishes} from './finishes.js';
import {setEntryDoorClosed} from './navigation.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
function microTexture(seed=18,size=256,wood=false){
 const data=new Uint8Array(size*size*4);let s=seed>>>0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  s=(s*1664525+1013904223)>>>0;const n=(s>>>25)&31;
  const grain=wood?Math.round(4*Math.sin(x*2.7+Math.sin(y*.16)*.35)+1.4*Math.sin(x*.7+y*.018)):0;
  const i=(y*size+x)*4,v=T.MathUtils.clamp(162+n+grain,75,235);
  data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;
 }
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function createMaterialSet(){
 const noise=microTexture(41,256),grain=microTexture(13,256,true);
 const standard=(color,metalness=.1,roughness=.45,texture=noise)=>new T.MeshStandardMaterial({color,metalness,roughness,map:texture,bumpMap:noise,bumpScale:.004,envMapIntensity:.35});
 const wood=standard('#b27a4d',.04,.43,grain);wood.bumpScale=.008;
 const m={
  concrete:standard('#34323b',.18,.82),plaster:new T.MeshStandardMaterial({color:'#3a363c',roughness:.88}),dark:standard('#111219',.58,.42),metal:standard('#393242',.78,.3),steel:standard('#79727e',.82,.25),
  wood,woodLight:standard('#c19468',.08,.38,grain),woodDark:standard('#614438',.12,.52,grain),floor:standard('#aa7952',.05,.42,grain),
  cabinet:standard('#312831',.32,.37),stone:standard('#46414b',.08,.25),cream:standard('#d6c6b4',.03,.54),linen:standard('#c5a98f',.02,.82),
  leather:standard('#806653',.04,.5),rug:standard('#514550',.02,.95),blackGlass:new T.MeshPhysicalMaterial({color:'#171720',metalness:.3,roughness:.18,clearcoat:.6}),
  glass:new T.MeshPhysicalMaterial({color:'#d2c8e3',metalness:.05,roughness:.11,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,envMapIntensity:.65,clearcoat:.7}),
  display:new T.MeshStandardMaterial({color:'#4b5360',emissive:'#233e50',emissiveIntensity:.8,roughness:.28}),
  chrome:new T.MeshStandardMaterial({color:'#b8b2bc',metalness:.86,roughness:.2}),gold:new T.MeshStandardMaterial({color:'#a97847',metalness:.72,roughness:.25}),
  light:new T.MeshStandardMaterial({color:'#ffe5bd',emissive:'#ffb95e',emissiveIntensity:.9,roughness:.3}),
  glow:new T.MeshBasicMaterial({color:'#c085ff'}),lime:new T.MeshBasicMaterial({color:'#c9ff55'}),
  leaf:new T.MeshStandardMaterial({color:'#607c3f',roughness:.9}),leafLight:new T.MeshStandardMaterial({color:'#8a9b48',roughness:.86}),
  ceramic:standard('#ded0bc',.04,.28),clothDark:standard('#8e7968',.02,.83)
 };
 return {m,resources:[noise,grain]};
}

export function createWorld(scene,renderer){
 const {m,resources}=createMaterialSet(),pickables=[],animated=[],lights=[];
 finishes(m,resources);
 RectAreaLightUniformsLib.init();
 const shadowPixels=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const u=(x-63.5)/63.5,v=(y-63.5)/63.5,r=Math.min(1,Math.hypot(u,v)),j=(y*128+x)*4;
  shadowPixels[j]=19;shadowPixels[j+1]=13;shadowPixels[j+2]=20;
  shadowPixels[j+3]=Math.round(115*Math.pow(1-r,1.8));
 }
 const contactTexture=new T.DataTexture(shadowPixels,128,128,T.RGBAFormat);
 contactTexture.colorSpace=T.SRGBColorSpace;contactTexture.needsUpdate=true;resources.push(contactTexture);
 const contactGeometry=new T.PlaneGeometry(1,1);
 const contactMaterial=new T.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.74,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const kit={box,rod,cylinder,point,pick,contact,m};
 const frontPanels=[];
 const floorHits=[];
 function structure(parent){const group=new T.Group();group.scale.z=PLAN.depthScale;parent.add(group);return group;}
 function arrange(parent,start,anchor,forward=0){
  const group=new T.Group();group.position.z=planZ(anchor)-anchor+forward;
  for(const part of parent.children.slice(start)){parent.remove(part);group.add(part);}
  parent.add(group);return group;
 }
 function plant(parent,x,z,h,forward=0){const group=new T.Group();group.position.z=planZ(z)-z+forward;parent.add(group);olive(group,x,z,h,kit);}
 function placeFurniture(group,id){const [x,z]=FURNITURE_OFFSETS[id]||[0,0];group.position.x+=x;group.position.z+=z;return group;}

 const root=new T.Group();scene.add(root);
 const lower=new T.Group(),upper=new T.Group(),attic=new T.Group(),roof=new T.Group();root.add(lower,upper,attic,roof);
 const boxGeom=new Map();
 function geometry(w,h,d,r=.02){const key=[w,h,d,r].join(':');if(!boxGeom.has(key))boxGeom.set(key,r>.005?new RoundedBoxGeometry(w,h,d,r>.05?3:1,Math.max(.006,Math.min(r,w/3,h/3,d/3))):new T.BoxGeometry(w,h,d));return boxGeom.get(key);}
 function box(parent,w,h,d,x,y,z,mat,opts={}){
  const mesh=new T.Mesh(geometry(w,h,d,opts.radius??.02),mat);mesh.position.set(x,y,z);
  if(opts.rotation)mesh.rotation.set(...opts.rotation);mesh.castShadow=opts.cast!==false;mesh.receiveShadow=opts.receive!==false;
  parent.add(mesh);return mesh;
 }
 function cylinder(parent,r1,r2,h,x,y,z,mat,segments=16,rotation=null){const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,segments),mat);mesh.position.set(x,y,z);if(rotation)mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function sphere(parent,r,x,y,z,mat,scale=[1,1,1]){const mesh=new T.Mesh(new T.SphereGeometry(r,20,14),mat);mesh.position.set(x,y,z);mesh.scale.set(...scale);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 function rod(parent,a,b,r,mat,segments=10){const start=V(...a),end=V(...b),dir=end.clone().sub(start);const mesh=new T.Mesh(new T.CylinderGeometry(r,r,dir.length(),segments),mat);mesh.position.copy(start.add(end).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
 function pick(parent,boxSize,center,id,kind='inspect',view=null,target=null){
  if(kind==='floor'){boxSize=[boxSize[0],boxSize[1],planZ(boxSize[2])];center=planPoint(center);}
  view=view?planPoint(view):view;
  if(target){
   const anchors={'sofa':.2,'coffee-table':.2,'kitchen-island':.98,'dining-table':1.22,'plant':1.18,'bookshelf':-3.91,'attic-bed':1.25,'attic-desk':2.8,'attic-shelf':-3.94};
   target=Object.hasOwn(anchors,id)?[target[0],target[1],target[2]+planZ(anchors[id])-anchors[id]]:planPoint(target);
  }
  if(target&&['sofa','coffee-table','kitchen-island','dining-table','plant'].includes(id))target[2]+=FRONT_SHIFT;
  if(target&&FURNITURE_OFFSETS[id]){target[0]+=FURNITURE_OFFSETS[id][0];target[2]+=FURNITURE_OFFSETS[id][1];}
  const proxy=new T.Mesh(new T.BoxGeometry(...boxSize),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));proxy.position.set(...center);proxy.userData={id,kind,view,target};parent.add(proxy);pickables.push(proxy);return proxy;
 }
 function point(parent,color,intensity,distance,x,y,z){const light=new T.PointLight(color,intensity,distance,2);light.position.set(x,y,z);light.castShadow=false;parent.add(light);lights.push(light);return light;}
 function line(parent,points,material,r=.014){for(let i=1;i<points.length;i++)rod(parent,points[i-1],points[i],r,material,8);}
 function contact(parent,w,d,x,y,z){
  const mesh=new T.Mesh(contactGeometry,contactMaterial);mesh.rotation.x=-Math.PI/2;
  mesh.position.set(x,y,z);mesh.scale.set(w,d,1);mesh.renderOrder=1;parent.add(mesh);return mesh;
 }
 function roomFloor(group,y=0,stairwell=false,opening=[STAIRS[0].x1,STAIRS[0].x2]){
  const [ox1,ox2]=opening;group=structure(group);
  const patches=stairwell?[[-6.55,ox1,-4.55,4.55],[ox2,6.55,-4.55,4.55],[ox1,ox2,-4.55,-3.25],[ox1,ox2,2.55,4.55]]:[[-6.55,6.55,-4.55,4.55]];
  for(const [x1,x2,z1,z2] of patches){
   const w=x2-x1,d=z2-z1,cx=(x1+x2)/2,cz=(z1+z2)/2;
   box(group,w,.30,d,cx,y-.15,cz,m.exteriorShell,{radius:.016});
   box(group,w-.018,.046,d-.018,cx,y+.018,cz,m.floor,{radius:.003});
   box(group,w-.04,.022,d-.04,cx,y-.31,cz,m.ceiling,{radius:.003});
  }
 }
 function addFacadeDoor(group){
  const pivot=new T.Group();pivot.position.set(-5.18,0,4.3);group.add(pivot);
  box(pivot,1.42,2.35,.075,.72,1.18,.09,m.woodDark,{radius:.012});
  for(const x of [0,1.44])box(pivot,.045,2.43,.09,x,1.18,.08,m.gold,{radius:.008});
  box(pivot,.06,.06,.13,1.23,1.13,.14,m.steel,{radius:.018});
  // The panel starts stacked beside the opening. The clear passage remains 1.4 m wide.
  pivot.position.x=-6.35;
  animated.push({type:'door',object:pivot,open:true});
  pick(group,[1.6,2.55,.55],[-4.45,1.25,4.38],'entry-door','action');
 }

 // Night-stage, concrete raft and exposed structural frame.
 scene.background=new T.Color('#17151c');
 scene.fog=new T.FogExp2('#17151c',.0018);
 const stageY=-3.77;
 const ground=new T.Mesh(new T.PlaneGeometry(480,480),new T.MeshBasicMaterial({color:'#17151c',toneMapped:false}));
 ground.rotation.x=-Math.PI/2;ground.position.y=stageY;scene.add(ground);
 const haloPixels=new Uint8Array(256*256*4);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=(x-127.5)/127.5,v=(y-127.5)/127.5,r=Math.sqrt(u*u+v*v),j=(y*256+x)*4;
  haloPixels[j]=72;haloPixels[j+1]=39;haloPixels[j+2]=92;
  haloPixels[j+3]=Math.round(115*Math.pow(Math.max(0,1-r),1.85));
 }
 const haloTexture=new T.DataTexture(haloPixels,256,256,T.RGBAFormat);
 haloTexture.colorSpace=T.SRGBColorSpace;haloTexture.needsUpdate=true;resources.push(haloTexture);
 const halo=new T.Mesh(new T.PlaneGeometry(31,31),new T.MeshBasicMaterial({map:haloTexture,transparent:true,depthWrite:false}));
 halo.rotation.x=-Math.PI/2;halo.position.y=stageY+.004;scene.add(halo);
 const base=new T.Group();root.add(base);foundation(structure(base),kit);
 const groundLine=new T.LineBasicMaterial({color:'#504255',transparent:true,opacity:.43});
 function stageLine(points,material=groundLine){
   const line=new T.Line(new T.BufferGeometry().setFromPoints(points.map(p=>V(...p))),material);root.add(line);
 }
 for(const radius of [10.5,13.4])stageLine(Array.from({length:193},(_,i)=>[radius*Math.cos(i*Math.PI/96),stageY+.009,radius*Math.sin(i*Math.PI/96)]));
 // Sparse calibration marks frame the model without turning the stage into a grid.
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
   stageLine([12.9,13.52].map(r=>[r*c,stageY+.012,r*s]),new T.LineBasicMaterial({color:'#c7d647',transparent:true,opacity:.78}));
   const t=new T.Mesh(new T.BoxGeometry(.24,.012,.018),new T.MeshBasicMaterial({color:'#c7d647',toneMapped:false}));
   t.position.set(13.15*c,stageY+.018,13.15*s);t.rotation.y=-a;scene.add(t);
 }
 const guides=new T.Group(),guideSegments=[];root.add(guides);
 for(const x of [-6.43,6.43])for(const z of [-4.42,4.42])for(let gap=0;gap<3;gap++){
  const geometry=new T.BufferGeometry().setFromPoints([V(x,0,planZ(z)),V(x,1,planZ(z))]);
  const line=new T.Line(geometry,new T.LineDashedMaterial({color:'#d0d46e',dashSize:.16,gapSize:.18,transparent:true,opacity:.65}));
  line.computeLineDistances();guides.add(line);guideSegments.push({line,gap});
 }
 // Three continuous, furnished volumes. Their parent offsets are animated only in overview.
 roomFloor(lower);frontPanels.push(makeElevation(structure(lower),0,kit));
 const entryFront=new T.Group();lower.add(entryFront);entryFront.scale.z=PLAN.depthScale;addFacadeDoor(entryFront);frontPanels.push(entryFront);
 box(lower,2.6,.15,planZ(1.3),-4.45,-.08,planZ(5.08),m.slate,{radius:.012});
 frontPanels.push(lower.children.at(-1));
 roomFloor(upper,0,true);frontPanels.push(makeElevation(structure(upper),1,kit));
 upper.position.y=3.35;
 roomFloor(attic,0,true,[STAIRS[1].x1,STAIRS[1].x2]);
 attic.position.y=6.7;
 buildStair(lower,STAIRS[0],kit);buildStair(upper,STAIRS[1],kit);
 const partitionStart=attic.children.length;
 // The attic has actual room partitions with a 1.14 m doorway, deep trim,
 // skirting and a timber portal. Its front stays glazed for the cutaway view.
 for(const z1 of [-4.25,.62]){
  const depth=z1<0?3.63:3.58,zc=z1<0?-2.43:2.41;
  box(attic,.2,1.95,depth,-1.54,1.04,zc,m.plaster);
  box(attic,.035,1.92,depth-.08,-1.42,1.04,zc,m.walnut);
  box(attic,.24,.13,depth+.08,-1.54,.12,zc,m.metal,{radius:.015});
 }
 for(const z of [-.57,.57]){
  box(attic,.12,2.84,.12,-2.16,1.42,z,m.woodDark,{radius:.025});
  box(attic,1.36,.16,.17,-2.16,2.84,z,m.woodLight,{radius:.025});
 }
 const atticDoor=new T.Group();atticDoor.position.set(-1.43,0,-.58);atticDoor.rotation.y=-.92;attic.add(atticDoor);
 box(atticDoor,.065,2.24,.84,0,1.14,.42,m.woodDark,{radius:.025});
 box(atticDoor,.022,1.88,.62,.045,1.15,.42,m.woodLight,{radius:.02});
 box(atticDoor,.025,.045,.72,.062,2.14,.42,m.gold,{radius:.008});
 cylinder(atticDoor,.035,.035,.08,.065,1.1,.77,m.gold,16,[Math.PI/2,0,0]);
 const partitions=arrange(attic,partitionStart,0);partitions.scale.z=PLAN.depthScale;
 // A quiet bedroom and a useful study make the top floor read as a lived-in
 // attic suite rather than an empty extra platform.
 const bedStart=attic.children.length;
 box(attic,4.25,.04,3.3,-4.05,.11,.4,m.rug,{radius:.1});
 box(attic,3.55,.42,2.12,-4.28,.36,.15,m.woodDark,{radius:.06});
 box(attic,3.42,.22,1.98,-4.28,.66,.15,m.cream,{radius:.13});
 box(attic,3.3,.22,.46,-4.28,.89,-.62,m.linen,{radius:.09});
 for(const x of [-5.48,-4.28,-3.08]){
  box(attic,1.08,.14,.76,x,.94,.03,m.cream,{radius:.1});
  box(attic,1.04,.28,.13,x,1.09,-.25,m.linen,{radius:.055});
 }
 box(attic,.62,.56,.58,-2.04,.3,-.55,m.woodDark,{radius:.045});
 box(attic,.73,.07,.63,-2.04,.62,-.55,m.woodLight,{radius:.035});
 for(const x of [-2.26,-1.82])box(attic,.06,.22,.06,x,.13,-.55,m.gold,{radius:.01});
 cylinder(attic,.14,.11,.28,-2.04,.81,-.55,m.ceramic,24);
 const bedroom=new T.Group();bedroom.position.z=planZ(1.25);
 for(const part of attic.children.slice(bedStart)){attic.remove(part);bedroom.add(part);}
 attic.add(bedroom);
 placeFurniture(bedroom,'attic-bed');
 point(attic,'#ffcb9c',12,4,-4.4,1.9,-4.5);
 const guardStart=attic.children.length;
 // Guard rails protect the third-floor stair opening and stop clear of its landing.
 for(const x of [STAIRS[1].x1-.04,STAIRS[1].x2+.04]){
  for(let i=0;i<6;i++){const z=-3.12+i*.96;rod(attic,[x,.14,z],[x,1.06,z],.024,m.steel,8);}
  line(attic,Array.from({length:6},(_,i)=>[x,1.06,-3.12+i*.96]),m.gold,.03);
  line(attic,Array.from({length:6},(_,i)=>[x,.16,-3.12+i*.96]),m.steel,.025);
 }
 const guards=arrange(attic,guardStart,0);guards.scale.z=PLAN.depthScale;
 const mediaStart=attic.children.length;
 for(const x of [-5.7,-2.85]){
  box(attic,.72,.72,.64,x,.42,3.05,m.woodDark,{radius:.055});
  box(attic,.86,.08,.72,x,.82,3.05,m.woodLight,{radius:.035});
  box(attic,.66,.045,.52,x,.88,3.05,m.blackGlass,{radius:.025});
  for(let i=0;i<3;i++)box(attic,.045,.14,.045,x-.21+i*.21,.98,3.05,m.gold,{radius:.01});
 }
 arrange(attic,mediaStart,3.05);
 const workspace=new T.Group();workspace.position.x=-2.7;workspace.position.z=planZ(2.8)-2.8;attic.add(workspace);
 box(workspace,2.5,.1,.76,4.2,.78,2.8,m.woodLight,{radius:.06});
 for(const x of [3.2,5.2])for(const z of [2.56,3.04])rod(workspace,[x,.04,z],[x,.73,z],.035,m.steel,8);
 // A compact, fully modelled workstation gives the desk a human-scale focal detail.
 box(workspace,.94,.055,.62,4.05,.87,2.66,m.dark,{radius:.045});
 box(workspace,.87,.018,.54,4.05,.91,2.65,m.steel,{radius:.03});
 for(let row=0;row<4;row++)for(let col=0;col<11;col++)box(workspace,.047,.012,.035,3.63+col*.084,.925,2.48+row*.085,m.cream,{radius:.004,cast:false});
 box(workspace,.86,.62,.045,4.05,1.22,2.96,m.steel,{radius:.025});
 box(workspace,.76,.5,.012,4.05,1.22,2.928,m.display,{radius:.012,cast:false});
 for(let i=0;i<5;i++)box(workspace,.12+(i%3)*.06,.018,.008,3.79+(i%2)*.1,1.37-i*.07,2.916,[m.light,m.glow,m.lime][i%3],{radius:.004,cast:false});
 box(workspace,.18,.012,.02,3.99,.99,2.921,m.glow,{radius:.004,cast:false});
 cylinder(workspace,.1,.08,.19,4.75,.97,2.58,m.ceramic,20);
 cylinder(workspace,.065,.065,.035,4.75,1.075,2.58,m.cream,20);
 box(workspace,.38,.035,.28,3.36,.91,2.8,m.woodDark,{radius:.012});
 for(let i=0;i<3;i++)box(workspace,.36,.025,.26,3.36,.94+i*.025,2.8,[m.cream,m.woodDark,m.woodLight][i],{radius:.008});
 cylinder(workspace,.16,.12,.28,4.95,.98,2.85,m.dark,20);
 box(workspace,.5,.04,.05,4.95,1.14,2.85,m.steel,{radius:.018});
 const deskLamp=point(workspace,'#ffcb8c',13,5,4.95,1.4,2.85);
 rod(workspace,[4.95,.92,2.85],[4.95,1.47,2.85],.025,m.gold);cylinder(workspace,.22,.11,.14,4.95,1.5,2.85,m.steel,24);
 pick(workspace,[2.8,1.7,1.0],[4.2,.8,2.8],'attic-desk','inspect',[.15,6.7,1.2],[1.5,7.8,2.8]);
 const atticShelfStart=attic.children.length;
 box(attic,1.35,.68,.5,.5,.38,-3.94,m.woodDark,{radius:.035});
 for(let i=0;i<5;i++)box(attic,.18,.32,.28,-.10+i*.26,.88,-3.94,[m.ceramic,m.gold,m.cream][i%3],{radius:.012});
 const atticShelf=arrange(attic,atticShelfStart,-3.94);
 const atticLight=point(attic,'#ffcb8c',18,8,-.4,2.62,.45);
 cylinder(attic,.38,.16,.18,-.4,2.83,.45,m.steel,32);cylinder(attic,.28,.09,.04,-.4,2.72,.45,m.light,32);
 pick(attic,[3.55,1.6,2.12],[-4.28,.75,planZ(1.25)+.15+FURNITURE_OFFSETS['attic-bed'][1]],'attic-bed','inspect',[-2.4,6.7,-1.1],[-4.2,7.85,1.35]);
 // Desk and screen remain static; their warm task light is tracked with the room lights.
 void deskLamp;
 pick(atticShelf,[2.4,2.9,.72],[.5,.65,-3.94],'attic-shelf','inspect',[.6,6.7,-2.52],[.5,7.53,-3.95]);
 void atticLight;

 // Kitchen: fitted storage, stone worktop, sink, brass tap, hob, island and stools.
 const kitchen=lower;
 const wallStart=kitchen.children.length;
 for(let i=0;i<6;i++){
  const x=-2.65+i*.88;
  box(kitchen,.82,.83,.62,x,.47,-3.72,m.cabinet,{radius:.025});
  box(kitchen,.025,.66,.025,x-.34,.47,-3.39,m.gold,{radius:.006});
  box(kitchen,.022,.58,.018,x+.31,.47,-3.37,m.steel,{radius:.004});
  box(kitchen,.79,.78,.46,x,2.02,-4.02,i<2?m.woodDark:m.cabinet,{radius:.028});
  box(kitchen,.025,.5,.025,x-.32,2.02,-3.77,m.gold,{radius:.006});
 }
 box(kitchen,5.5,.1,.92,-.45,.96,-3.72,m.stone,{radius:.035});
 box(kitchen,5.28,.018,.7,-.45,1.018,-3.72,m.woodLight,{radius:.008});
 box(kitchen,1.05,.045,.58,-1.65,1.046,-3.72,m.blackGlass,{radius:.025});
 for(const [x,z] of [[-1.94,-3.88],[-1.35,-3.88],[-1.94,-3.55],[-1.35,-3.55]]){
  const ring=new T.Mesh(new T.TorusGeometry(.105,.012,6,24),m.steel);ring.rotation.x=Math.PI/2;ring.position.set(x,1.08,z);kitchen.add(ring);
 }
 // Undermount basin with a deep dark interior and a curved gooseneck tap.
 box(kitchen,.82,.035,.5,.25,1.04,-3.72,m.dark,{radius:.08});box(kitchen,.64,.04,.35,.25,1.06,-3.72,m.blackGlass,{radius:.07});
 rod(kitchen,[.69,1.06,-3.72],[.69,1.58,-3.72],.025,m.chrome);
 rod(kitchen,[.69,1.58,-3.72],[.48,1.72,-3.72],.025,m.chrome);rod(kitchen,[.48,1.72,-3.72],[.48,1.42,-3.72],.025,m.chrome);
 for(let i=0;i<3;i++){
  const x=-.98+i*.45;box(kitchen,.4,.035,.25,x,.53,-4.08,m.dark,{radius:.025});
  box(kitchen,.025,.45,.025,x-.15,.72,-4.08,m.gold,{radius:.004});box(kitchen,.025,.45,.025,x+.15,.72,-4.08,m.gold,{radius:.004});
 }
 // Oven front and controls.
 box(kitchen,.88,.68,.045,-2.65,.49,-3.36,m.dark,{radius:.02});box(kitchen,.66,.38,.025,-2.65,.45,-3.325,m.blackGlass,{radius:.02});
 for(let i=0;i<4;i++)cylinder(kitchen,.035,.035,.025,-2.94+i*.19,.84,-3.325,m.chrome,12,[Math.PI/2,0,0]);
 const wallKitchen=new T.Group();wallKitchen.position.x=2.2;wallKitchen.position.z=planZ(-3.72)+3.72;
 for(const part of kitchen.children.slice(wallStart)){kitchen.remove(part);wallKitchen.add(part);}
 kitchen.add(wallKitchen);
 const islandStart=kitchen.children.length;
 // Honed stone end panels wrap around a recessed walnut cabinet.
 contact(kitchen,4.2,2.1,.95,.046,.98);
 box(kitchen,3.37,.82,1.38,.95,.52,.86,m.cabinet,{radius:.016});
 for(const x of [-.24,.94,2.1])box(kitchen,.018,.73,.02,x,.53,1.56,m.dark,{radius:.003});
 islandCounter(kitchen,kit);
 for(const x of [-.805,2.705])box(kitchen,.07,.94,1.71,x,.51,.98,m.stone,{radius:.009});
 
 const spout=new T.CatmullRomCurve3([V(.51,1.04,.58),V(.51,1.5,.58),V(.5,1.58,.71),V(.47,1.49,.82)]);
 kitchen.add(new T.Mesh(new T.TubeGeometry(spout,22,.019,10,false),m.chrome));
 pick(kitchen,[3.57,1.15,1.75],[.95,.58,.98],'kitchen-island','inspect',[3.23,0,1.92],[1.1,1.1,.88]);
 for(let i=0;i<3;i++)barStool(kitchen,-.15+i*1.18,2.0,kit);
 placeFurniture(arrange(kitchen,islandStart,.98,FRONT_SHIFT),'kitchen-island');
 const backsplashStart=kitchen.children.length;
 // Warm reflected light from the recessed strip at the underside of the tall cabinets.
 box(kitchen,5.27,.028,.05,1.75,1.615,-3.79,m.light,{radius:.003});
 box(kitchen,5.45,.62,.045,1.75,1.32,-4.215,m.stone,{radius:.004});
 point(kitchen,'#ffcb94',4,4,1.75,1.56,-3.53);
 // Backlit stone splash, cutting boards and small counter accessories.
 for(const x of [.3,1.1,1.9,2.7,3.5,4.3])box(kitchen,.012,.69,.012,x,1.32,-4.18,m.dark,{radius:.002,cast:false});
 for(const [x,w,h] of [[2.75,.34,.47],[3.14,.28,.39]]){
  box(kitchen,w,h,.05,x,1.02+h/2,-3.93,m.wood,{radius:.06,rotation:[-.10,0,.06]});
  cylinder(kitchen,.045,.045,.04,x,1.02+h-.06,-3.895,m.dark,16,[Math.PI/2,0,0]);
 }
 for(const [x,r,h] of [[.06,.08,.20],[.29,.10,.26],[3.75,.11,.15]]){
  cylinder(kitchen,r,r*.91,h,x,1.02+h/2,-3.72,m.ceramic,24);
  cylinder(kitchen,r*.95,r*.95,.025,x,1.03+h,-3.72,m.woodDark,24);
 }
 arrange(kitchen,backsplashStart,-3.72);
 const diningStart=kitchen.children.length;
 // Dining table, sculpted chairs, upholstered seats and a small ceramic centerpiece.
 contact(kitchen,2.9,2.4,-3.45,.046,1.22);
 const diningTop=cylinder(kitchen,1.32,1.28,.095,-3.45,.79,1.22,m.wood,72);diningTop.scale.z=.82;
 pick(kitchen,[2.55,1.25,1.65],[-3.45,.7,1.22],'dining-table','inspect',[-5.48,0,2.12],[-3.45,1.5,1.22]);
 for(const x of [-4.25,-2.65])for(const z of [.77,1.67])rod(kitchen,[x,.04,z],[x,.73,z],.05,m.woodDark,10);
 for(const [x,z,rot] of [[-4.1,.28,0],[-2.78,.28,0],[-4.1,2.15,Math.PI],[-2.78,2.15,Math.PI]]){
  diningChair(kitchen,x,z,rot,kit);
 }
 cylinder(kitchen,.2,.12,.12,-3.45,.91,1.22,m.ceramic,24);
 cylinder(kitchen,.09,.04,.26,-3.45,1.08,1.22,m.gold,20);
 for(let i=0;i<7;i++)sphere(kitchen,.035,-3.54+(i%3)*.07,1.22+(i%2)*.035,1.18+Math.floor(i/3)*.05,i%2?m.gold:m.ceramic,[1,.7,1]);
 for(let i=0;i<9;i++){
  const a=i*2.39996,reach=.24+.11*(i%3),tip=[-3.45+Math.cos(a)*reach,1.78+.18*Math.sin(i*1.7),1.22+Math.sin(a)*reach*.78];
  rod(kitchen,[-3.45,1.12,1.22],tip,.008,m.woodDark,7);
  for(let j=0;j<3;j++)sphere(kitchen,.035,tip[0]+Math.cos(a+j*1.6)*.055,tip[1]+(j-1)*.045,tip[2]+Math.sin(a+j*1.6)*.045,j===0?m.lime:m.gold,[.8,1.25,.75]);
 }
 placeFurniture(arrange(kitchen,diningStart,1.22,FRONT_SHIFT),'dining-table');
 const drawerStart=kitchen.children.length;
 // Open-front drawers, a moving drawer action and a few considered objects.
 const drawer=new T.Group();drawer.position.set(3.1,.65,-3.32);kitchen.add(drawer);box(drawer,.68,.18,.08,0,0,0,m.woodDark,{radius:.018});box(drawer,.08,.025,.04,0,.01,.055,m.gold,{radius:.01});animated.push({type:'drawer',object:drawer,open:false});
 pick(kitchen,[.9,.56,.52],[3.1,.65,-3.35],'drawer','action');
 cylinder(kitchen,.16,.12,.34,3.02,1.24,-3.69,m.ceramic,24);cylinder(kitchen,.14,.14,.04,3.02,1.43,-3.69,m.woodLight,20);
 arrange(kitchen,drawerStart,-3.72);
 const seating=new T.Group();seating.rotation.y=-.18;seating.position.set(2.42,0,planZ(.2)+FRONT_SHIFT);upper.add(seating);
 placeFurniture(seating,'sofa');
 const floorLampLight=lounge(seating,kit);animated.push({type:'lamp',object:floorLampLight,on:true});
 // Bookcase: real uprights, shelves, varied spines, ceramics and hidden light.
 const shelfStart=upper.children.length;
 for(const x of [.5,3.8])box(upper,.16,2.95,.62,x,1.55,-3.91,m.woodDark,{radius:.025});
 for(const y of [.23,.96,1.69,2.42,2.97]){
  box(upper,3.3,.075,.68,2.15,y,-3.86,m.woodLight,{radius:.022});
  box(upper,3.12,.02,.025,2.15,y+.105,-3.49,m.light,{radius:.006});
 }
 const spineMats=[m.woodDark,m.leather,m.gold,m.woodLight,m.cabinet,m.cream];
 for(let row=0;row<4;row++){
  const y=.31+row*.73;
  for(let i=0;i<11;i++){
   const h=.33+((i*3+row)%4)*.068,w=.12+((i+row)%3)*.026,x=.62+i*.245;
   box(upper,w,h,.27,x,y+h/2,-3.99,spineMats[(i*2+row)%spineMats.length],{radius:.009});
   box(upper,w*.61,.015,.014,x,y+h*.60,-3.84,m.woodDark,{radius:.003,cast:false});
  }
  for(let i=0;i<3;i++)box(upper,.42,.045,.30,2.85,y+.025+i*.055,-3.98,spineMats[(row+i+1)%spineMats.length],{radius:.01});
  cylinder(upper,.13+(row%2)*.035,.095,.23,3.22,y+.18,-3.91,row%2?m.gold:m.ceramic,24);
 }
 cylinder(upper,.24,.19,.3,2.9,2.58,-3.91,m.ceramic,24);sphere(upper,.22,2.9,2.84,-3.91,m.leaf,[1,.6,1]);
 pick(upper,[3.55,3.05,.82],[2.15,1.55,-3.92],'bookshelf','inspect',[.4,3.35,-2.32],[2.15,5.25,-3.9]);
 // A warm backing in each shelf recess picks out the books from the lounge.
 box(upper,3.38,2.96,.06,2.15,1.54,-4.18,m.walnut,{radius:.01});
 for(const y of [.89,1.62,2.35,2.9])point(upper,'#ffbd77',.65,2.8,2.15,y,-3.79);
 const shelf=new T.Group();shelf.position.x=2.65;shelf.position.z=planZ(-3.91)+3.91;
 for(const part of upper.children.slice(shelfStart)){upper.remove(part);part.position.x-=2.33;shelf.add(part);}
 upper.add(shelf);
 plant(upper,-4.25,1.18,2.46,FRONT_SHIFT);plant(lower,-5.05,-2.05,2.25);
 pick(upper,[1.2,2.6,1.2],[-4.25,1.3,planZ(1.18)+FRONT_SHIFT],'plant','inspect',[-4.9,3.35,3.43],[-4.25,5.08,1.18]);
 roof.scale.z=PLAN.depthScale;
 const roofSkirts=buildRoof(roof,kit);
 for(const [group,id,h] of [[base,'entry',.33],[lower,'kitchen',3.08],[upper,'living',3.08],[attic,'attic',2.45]]){
   const centerY=group===base?-1.5:h/2;
   const hit=pick(group,[13.12,group===base?3:h,9.12],[0,centerY,0],id,'floor');floorHits.push(hit);
 }
 // Lighting and reflection environment; restrained highlights keep details readable.
 const pmrem=new T.PMREMGenerator(renderer),env=new RoomEnvironment(),envRT=pmrem.fromScene(env,.04);scene.environment=envRT.texture;scene.environmentIntensity=.28;env.dispose();pmrem.dispose();resources.push(envRT);
 scene.add(new T.HemisphereLight('#b8b2c2','#17131d',.32));
 const key=new T.DirectionalLight('#ffe8d2',1.55);key.position.set(-14,22,18);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=3;Object.assign(key.shadow.camera,{left:-20,right:20,top:22,bottom:-17,near:1,far:65});key.shadow.bias=-.00015;key.shadow.normalBias=.035;scene.add(key);
 const rim=new T.DirectionalLight('#ab6bf4',.50);rim.position.set(15,13,-12);scene.add(rim);
 const fill=new T.DirectionalLight('#cfb8ec',.24);fill.position.set(20,9,16);scene.add(fill);
 // Large warm sources produce gradients instead of white point-light blotches.
 for(const parent of [lower,upper,attic]){
  const ceiling=new T.RectAreaLight('#ffdeb7',1.25,7.8,5.5);
  ceiling.position.set(-.6,2.98,planZ(.2));ceiling.rotation.x=-Math.PI/2;parent.add(ceiling);
  const wallWash=new T.RectAreaLight('#ffc17f',2.2,4.2,1.9);
  wallWash.position.set(1.6,2.55,planZ(-3.9));wallWash.lookAt(1.6,.6,.8);parent.add(wallWash);
  point(parent,'#ffdeb4',7,10,-1.4,2.7,1.5);point(parent,'#ffbc78',6,8,2.2,2.5,-2.5);
 }
 point(root,'#8750b2',2.5,5.5,5.75,-1.2,3.6);
 point(root,'#8650bd',1.8,5,-7.2,5.1,1.8);
 point(root,'#7342b2',.9,5,-7.2,1.55,1.2);
 point(root,'#ffbd77',11,5.5,5.1,5.25,-.2);
 point(root,'#ffbd77',10,5.5,5.1,1.85,-.2);
 point(root,'#bda9d6',12,9,-2.5,-1.45,5.6);
 point(root,'#bca9a2',8,9,3.8,-1.18,5.2);
 const plinthLight=new T.SpotLight('#8d55d0',19,8,Math.PI/3,.72,1.8);
 plinthLight.position.set(6.6,-1.45,5.9);plinthLight.target.position.set(2.4,-3.45,1.9);
 scene.add(plinthLight,plinthLight.target);

 // Batch static meshes per parent and material. Dynamic groups and invisible
 // click targets remain separate, while the detailed interior stays affordable.
 const proxySet=new Set(pickables);
 function mergeStaticMeshes(group){
  const batches=new Map();
  for(const child of [...group.children]){
   if(!child.isMesh||child.isInstancedMesh||proxySet.has(child)||!child.geometry||Array.isArray(child.material)||child.material.transparent)continue;
   child.updateMatrix();const list=batches.get(child.material)||[];
   const geometry=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();geometry.applyMatrix4(child.matrix);
   const tile=child.material.userData.tile;
   if(tile){
    const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
    for(let i=0;i<p.count;i++){
      const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
      const horizontal=ay>=ax&&ay>=az;
      uv.setXY(i,(horizontal||az>ax?p.getX(i):p.getZ(i))/tile,(horizontal?p.getZ(i):p.getY(i))/tile);
    }
   }
   list.push({geometry,cast:child.castShadow,receive:child.receiveShadow});batches.set(child.material,list);group.remove(child);
  }
  for(const [material,items] of batches){
   const geometry=mergeGeometries(items.map(item=>item.geometry),false);
   if(!geometry){for(const item of items)group.add(new T.Mesh(item.geometry,material));continue;}
   const mesh=new T.Mesh(geometry,material);mesh.castShadow=items.some(item=>item.cast);mesh.receiveShadow=items.some(item=>item.receive);group.add(mesh);
   for(const item of items)item.geometry.dispose();
  }
 }
 function mergeTree(group){for(const child of [...group.children])if(child.isGroup)mergeTree(child);mergeStaticMeshes(group);}
 mergeTree(root);
 const actions={doorOpen:true,drawerOpen:false};let targetExplosion=1,currentExplosion=1;
 function activate(hit){
  if(!hit)return null;const item=animated.find(v=>v.type==='door'&&hit.userData.id==='entry-door')||animated.find(v=>v.type==='drawer'&&hit.userData.id==='drawer')||animated.find(v=>v.type==='lamp'&&hit.userData.id==='floor-lamp');
  if(item?.type==='door'){
   item.open=!item.open;actions.doorOpen=item.open;setEntryDoorClosed(!item.open);return {action:'Дверь '+(item.open?'открыта':'закрыта'),didAct:true};
  }
  if(item?.type==='drawer'){item.open=!item.open;actions.drawerOpen=item.open;return {action:'Ящик '+(item.open?'выдвинут':'закрыт'),didAct:true};}
  if(item?.type==='lamp'){item.on=!item.on;item.object.intensity=item.on?10:0;return {action:'Торшер '+(item.on?'включён':'выключен'),didAct:true};}
  return hit.userData.kind==='inspect'?{id:hit.userData.id,view:hit.userData.view,target:hit.userData.target,didAct:false}:null;
 }
 function setExploded(value,instant=false){targetExplosion=T.MathUtils.clamp(value,0,1);if(instant){currentExplosion=targetExplosion;renderer.shadowMap.needsUpdate=true;update(0);}}
 function update(dt){
  const previousExplosion=currentExplosion;
  currentExplosion=T.MathUtils.damp(currentExplosion,targetExplosion,3.0,dt);
  if(Math.abs(currentExplosion-targetExplosion)<.001)currentExplosion=targetExplosion;
  if(previousExplosion!==currentExplosion)renderer.shadowMap.needsUpdate=true;
  lower.position.y=currentExplosion*.60;
  upper.position.y=3.35+currentExplosion*1.36;
  attic.position.y=6.70+currentExplosion*1.58;
  roof.position.y=attic.position.y;
  // The cutaway presents the inhabited roof as a shallow gable. At entry the full headroom returns.
  roof.scale.y=1-currentExplosion*.13;attic.scale.y=1-currentExplosion*.36;
  // The attic and roof keep a common base in the presentation too.
  for(const panel of roofSkirts)panel.scale.y=1-currentExplosion*.66;
  for(const panel of frontPanels)panel.visible=currentExplosion<.14;
  guides.visible=currentExplosion>.05;
  const gaps=[[-.16,lower.position.y-.31],[lower.position.y+3.1,upper.position.y-.31],[upper.position.y+3.1,attic.position.y-.31]];
  for(const {line,gap} of guideSegments){const [lo,hi]=gaps[gap];line.visible=hi-lo>.04;line.position.y=lo;line.scale.y=Math.max(.001,hi-lo);}
  for(const hit of floorHits)hit.visible=currentExplosion>.98;
  for(const item of animated){
   if(item.type==='door'){const target=item.open?-6.35:-5.18;if(Math.abs(item.object.position.x-target)>.001)renderer.shadowMap.needsUpdate=true;item.object.position.x=T.MathUtils.damp(item.object.position.x,target,7,dt);}
   if(item.type==='drawer'){const target=-3.32+(item.open ? 0.35 : 0);if(Math.abs(item.object.position.z-target)>.001)renderer.shadowMap.needsUpdate=true;item.object.position.z=T.MathUtils.damp(item.object.position.z,target,8,dt);}
  }
 }
 return {pickables:pickables.filter(p=>!floorHits.includes(p)),floorHits,actions,activate,setExploded,update,dispose(){for(const r of resources)r.dispose();for(const g of boxGeom.values())g.dispose();contactGeometry.dispose();contactMaterial.dispose();}};
}
