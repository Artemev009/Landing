import * as T from 'three';
import {workshop,batch} from './workshop.js';
export const telescopeEnvelope={radius:2.05,pivotY:4.05,bodyRadius:1.16,tip:5.55,tail:-1.65};
export function telescope(root,m,picks){
 m={...m,paint:new T.MeshPhysicalMaterial({color:'#292a30',metalness:.08,roughness:.49,clearcoat:.22,clearcoatRoughness:.35,roughnessMap:m.paint.roughnessMap,bumpMap:m.paint.bumpMap,bumpScale:.0018})};
 const {mesh,box,cyl,tube,path,ring,annulus,lathe,plate,label}=workshop(root),pi=Math.PI;
 // A stepped bearing housing, with a recessed slew race and service access.
 lathe([[0,0],[1.8,0],[1.92,.1],[1.92,.52],[1.86,.65],[1.68,.7],[1.68,.84],[0,.84]],m.paint);
 ring(1.88,.59,.035,m.edge);ring(1.78,.74,.032,m.bronze);annulus(1.58,1.84,.77,.055,m.black);
 for(let i=0;i<24;i++){
  const a=i/24*pi*2,g=new T.Group();g.position.set(1.927*Math.cos(a),.31,1.927*Math.sin(a));g.rotation.y=-a+pi/2;root.add(g);box(.31,.28,.035,[0,0,0],m.black,g);
  for(let j=0;j<5;j++)box(.26,.018,.02,[0,-.08+j*.04,.025],m.edge,g);
 }
 const yaw=new T.Group();yaw.position.y=.79;root.add(yaw);lathe([[0,0],[1.62,0],[1.73,.08],[1.73,.23],[1.58,.3],[0,.3]],m.paint,yaw);
 for(let i=0;i<40;i++){const a=i/40*pi*2;cyl(.035,.035,[1.6*Math.cos(a),.27,1.6*Math.sin(a)],m.edge,yaw,.035,6);}
 const supportShape=new T.Shape();[[-1.18,.27],[1.18,.27],[.78,1.12],[.52,3.15],[.3,3.55],[-.3,3.55],[-.52,3.15],[-.78,1.12]].forEach(([x,y],i)=>i?supportShape.lineTo(x,y):supportShape.moveTo(x,y));supportShape.closePath();
 const hole=new T.Path();hole.moveTo(-.62,.65);hole.lineTo(-.24,2.25);hole.quadraticCurveTo(0,2.55,.24,2.25);hole.lineTo(.62,.65);hole.closePath();supportShape.holes.push(hole);
 for(const z of [-1.46,1.46]){
  mesh(new T.ExtrudeGeometry(supportShape,{depth:.38,bevelEnabled:true,bevelSegments:3,bevelSize:.045,bevelThickness:.035,curveSegments:12}),m.paint,[0,0,z-.19],yaw);
  const outer=Math.sign(z);let o=cyl(.55,.21,[0,3.26,z+outer*.22],m.edge,yaw);o.rotation.x=pi/2;o=cyl(.42,.24,[0,3.26,z+outer*.27],m.black,yaw);o.rotation.x=pi/2;o=cyl(.22,.26,[0,3.26,z+outer*.3],m.bronze,yaw);o.rotation.x=pi/2;
  for(let i=0;i<16;i++){const a=i/16*pi*2;o=cyl(.028,.03,[.47*Math.cos(a),3.26+.47*Math.sin(a),z+outer*.34],m.steel,yaw,.028,6);o.rotation.x=pi/2;}
  box(.4,.55,.13,[.46,1.15,z+outer*.27],m.black,yaw);box(.06,.43,.01,[.3,1.15,z+outer*.35],m.lime,yaw);
 }
 // The altitude axle and both fork bearings share the same Z axis.
 const pitch=new T.Group();pitch.position.y=3.26;yaw.add(pitch);const axle=cyl(.21,3.02,[0,0,0],m.edge,pitch);axle.rotation.x=pi/2;
 lathe([[0,-1.62],[.78,-1.62],[1.02,-1.53],[1.12,-1.4],[1.12,-.22],[1.05,0],[1.05,.38],[.96,.5],[0,.5]],m.paint,pitch);
 // The optical cell has machined flange profiles and independent rubber isolation seams.
 for(const y of [-1.4,-.23,.42,5.45]){
  const g=new T.Group();g.position.y=y;pitch.add(g);lathe([[1.03,-.08],[1.2,-.08],[1.24,-.04],[1.24,.055],[1.18,.1],[1.03,.1],[1.03,-.08]],m.edge,g);
  for(let j=0;j<32;j++){const a=j/32*pi*2;cyl(.022,.035,[1.15*Math.cos(a),.11,1.15*Math.sin(a)],m.steel,g,.022,6);}
 }
 ring(1.125,-.16,.025,m.rubber,pitch);ring(1.125,-1.31,.025,m.rubber,pitch);
 // Recessed mirror, baffles and central obstruction are visible through the open cage.
 cyl(1.025,.06,[0,.2,0],m.glass,pitch);for(let i=0;i<5;i++)annulus(.9,1.04,.23+i*.032,.018,m.black,pitch);
 cyl(.29,1.3,[0,4.7,0],m.black,pitch);ring(.29,4.12,.025,m.edge,pitch);ring(.29,5.25,.025,m.edge,pitch);cyl(.18,.06,[0,5.04,0],m.glass,pitch);
 for(let i=0;i<4;i++){const a=i*pi/2;tube([0,5.4,0],[1.12*Math.cos(a),5.4,1.12*Math.sin(a)],.016,m.edge,pitch);}
 // Four paired truss bays. Thick dark spars, narrow machined ends and real connection shoes.
 for(let i=0;i<8;i++){
  const a=i*pi/4,b=a+(i%2?.13:-.13),bottom=[1.11*Math.cos(a),.51,1.11*Math.sin(a)],top=[1.11*Math.cos(b),5.37,1.11*Math.sin(b)];
  tube(bottom,top,.061,m.paint,pitch);const dir=new T.Vector3(...top).sub(new T.Vector3(...bottom));
  for(const t of [.03,.92]){const aa=new T.Vector3(...bottom).addScaledVector(dir,t),bb=new T.Vector3(...bottom).addScaledVector(dir,t+.05);tube(aa.toArray(),bb.toArray(),.078,m.edge,pitch);}
  const shoe=box(.2,.19,.16,[...bottom],m.paint,pitch);shoe.rotation.y=-a;
 }
 // Dovetailed access covers are recessed into the cell rather than sitting like bright tiles.
 for(let i=0;i<8;i++){
  const a=i*pi/4,g=new T.Group();g.position.set(1.1*Math.cos(a),-.8,1.1*Math.sin(a));g.rotation.y=-a+pi/2;pitch.add(g);
  box(.53,.69,.055,[0,0,0],m.black,g);box(.46,.61,.038,[0,0,.035],m.paint,g);
  for(let j=0;j<8;j++)box(.3,.023,.013,[0,-.21+j*.06,.06],m.black,g);
  for(const x of [-.19,.19])for(const y of [-.26,.26]){const bolt=cyl(.016,.017,[x,y,.06],m.edge,g,.016,6);bolt.rotation.x=pi/2;}
 }
 const drive=box(.43,.42,.25,[1.1,-.4,.15],m.black,pitch);box(.025,.31,.015,[1.32,-.4,.28],m.lime,pitch);
 // Guided elevation cable loop, attached at the fixed axle and the moving cell.
 for(let j=0;j<5;j++)path([[-.7,.3,1.71+j*.035],[-1.1,1.1,1.72+j*.035],[-.8,2.1,1.71+j*.035],[-.15,2.9,1.7+j*.035]],.018,m.rubber,yaw);
 for(let j=0;j<3;j++)path([[.9,-1.35,.2+j*.07],[1.22,-1.15,.2+j*.07],[1.23,-.5,.2+j*.07],[1.1,-.35,.2+j*.07]],.018,m.rubber,pitch);
 label('O-02 / RITCHEY–CHRÉTIEN',1.25,.17,[0,.46,1.74],undefined,yaw);
 // Human-height relay observing station, outside the bearing enclosure.
 tube([-1.65,1.65,0],[-2.25,1.65,0],.09,m.paint);tube([-1.65,1.65,0],[-1.65,3.2,0],.065,m.paint);const ocular=cyl(.15,.16,[-2.3,1.65,0],m.rubber);ocular.rotation.z=pi/2;
 box(.55,.08,.42,[-2.1,1.2,0],m.paint);tube([-2.1,0,0],[-2.1,1.2,0],.05,m.edge);label('ОКУЛЯР',.6,.15,[-2.15,1.02,.24]);
 const hit=mesh(new T.CylinderGeometry(1.3,1.3,7.2,20),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),[0,1.95,0],pitch);hit.userData.action='aim';picks.push(hit);
 batch(yaw,[pitch]);batch(pitch);
 return {yaw,pitch};
}
