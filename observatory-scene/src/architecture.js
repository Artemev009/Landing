import * as T from 'three';
import {STAIR} from './config.js';
import {workshop} from './workshop.js';
export function architecture(root,m,picks,scene){
 const {mesh,box,cyl,beam,tube,path,ring,annulus,label}=workshop(root),pi=Math.PI;
 cyl(8.7,.35,[0,-.56,0],m.black);cyl(8.65,.18,[0,-.32,0],m.edge);cyl(8.6,.24,[0,-.16,0],m.paint);ring(8.64,-.39,.018,m.purple);
 const floor=cyl(7.84,.12,[0,-.06,0],m.floor);floor.name='Floor';
 // Central recessed service race. All hardware remains inside the protected pedestal footprint.
 annulus(1.86,2.38,.006,.02,m.black);for(let i=0;i<100;i++){const a=i/100*pi*2,o=box(.012,.012,.34,[2.12*Math.cos(a),.018,2.12*Math.sin(a)],m.edge);o.rotation.y=-a;}
 ring(2.42,.022,.013,m.lime);
 const start=.78*pi,end=2.22*pi,count=28,da=(end-start)/count;
 annulus(7.63,8.04,5,.35,m.paint,root,start,end);annulus(7.65,8.06,.08,.23,m.paint,root,start,end);
 for(let i=0;i<count;i++){
  const a=start+(i+.5)*da,g=new T.Group();g.position.set(7.84*Math.cos(a),0,7.84*Math.sin(a));g.rotation.y=-a-pi/2;root.add(g);const w=7.84*da;
  box(w-.015,4.95,.36,[0,2.5,0],i%4===0?m.shell:m.panel,g,.035);
  box(.14,5.02,.22,[-w/2,2.52,.23],m.paint,g);box(.055,4.9,.05,[-w/2+.03,2.5,.36],m.edge,g);
  for(const yy of [.3,2.6,4.7])for(const xx of [-w*.38,w*.38]){const o=cyl(.025,.018,[xx,yy,.2],m.edge,g,.025,6);o.rotation.x=pi/2;}
  for(const level of [0,3]){
   if(i%4===1){box(.72,level===0?2.16:1.75,.09,[0,level+(level===0?1.12:.9),.24],m.black,g);box(.62,level===0?2.02:1.62,.06,[0,level+(level===0?1.12:.9),.3],m.paint,g);box(.04,.25,.07,[.22,level+1,.37],m.edge,g);label('SERVICE / '+String(i).padStart(2,'0'),.56,.12,[0,level+1.53,.34],undefined,g);}
   else if(i%4===2&&level===0){box(.71,1.3,.14,[0,.8,.29],m.black,g);for(let j=0;j<12;j++)box(.6,.026,.07,[0,.27+j*.09,.39],m.edge,g);}
   const yy=level===0?2.45:4.7;box(.73,.14,.23,[0,yy,.32],m.black,g);box(.57,.042,.05,[0,yy-.045,.46],m.lamp,g);
  }
  // Inboard conduits terminate at junction boxes.
  for(const dx of [-.31,-.23]){tube([dx,.1,.25],[dx,2.25,.25],.018,m.edge,g);box(.16,.18,.1,[dx,2.25,.3],m.paint,g);}
 }
 // Deep gallery fascia, outriggers and infill panels give the upper level a structural section.
 for(let i=0;i<160;i++){
  const a=i/160*pi*2,b=(i+1)/160*pi*2,mid=(a+b)/2,x=6.45*Math.cos(mid),z=6.45*Math.sin(mid);
  if(z>3.4||(x<-4.9&&x>-6.7&&z>-1.9&&z<3.4))continue;
  annulus(5.55,7.65,3,.24,m.paint,root,a,b);annulus(5.55,5.69,2.9,.34,m.edge,root,a,b);
  ring(5.62,4.06,.027,m.lime,root,a,b);ring(5.62,3.2,.027,m.paint,root,a,b);
  if(i%4===0){const post=box(.065,1.1,.07,[5.62*Math.cos(mid),3.53,5.62*Math.sin(mid)],m.paint);post.rotation.y=-mid;}
  const plane=new T.PlaneGeometry(5.62*(b-a),.7),panel=mesh(plane,m.mesh,[5.62*Math.cos(mid),3.59,5.62*Math.sin(mid)]);panel.rotation.y=-mid-pi/2;
 }
 for(let i=0;i<18;i++){
  const a=i*pi*2/18;if(Math.sin(a)>.44)continue;const x=7.2*Math.cos(a),z=7.2*Math.sin(a);
  box(.18,2.8,.22,[x,1.4,z],m.paint);beam([7.2*Math.cos(a),2.3,7.2*Math.sin(a)],[5.65*Math.cos(a),2.75,5.65*Math.sin(a)],.13,.14,m.paint);
 }
 const s=STAIR,run=(s.z2-s.z1)/s.steps;
 for(let i=0;i<s.steps;i++){
  const h=(i+1)*3/s.steps,z=s.z2-(i+.5)*run;
  box(1.5,.1,run,[-5.7,h-.05,z],m.edge);box(1.4,3/s.steps,.045,[-5.7,h-.083,z+run*.48],m.paint);box(1.35,.018,.07,[-5.7,h+.012,z+run*.32],m.black);
  box(1.25,.018,.017,[-5.7,h+.013,z+run*.46],m.lamp);
 }
 for(const x of [s.x1,s.x2]){
  beam([x,-.06,s.z2+.1],[x,2.95,s.z1],.12,.28,m.paint);tube([x,1.06,s.z2+.15],[x,4.06,s.z1-.12],.028,m.lime);
  for(let i=0;i<=6;i++){const t=i/6,y=t*3,z=s.z2-t*(s.z2-s.z1);box(.055,1,.065,[x,y+.5,z],m.paint);}
  const shape=new T.Shape();shape.moveTo(s.z2,.15);shape.lineTo(s.z1,3.15);shape.lineTo(s.z1,3.87);shape.lineTo(s.z2,.87);shape.closePath();const panel=mesh(new T.ShapeGeometry(shape),m.mesh,[x,0,0]);panel.rotation.y=-pi/2;
 }
 // Portal opens onto the same bridge used by navigation. The door leaf is parked outside the clear width.
 box(.25,3.3,.72,[-5.5,1.65,6.5],m.paint);box(.25,3.3,.72,[-3.5,1.65,6.5],m.paint);box(2.25,.42,.72,[-4.5,3.09,6.5],m.paint);
 for(const x of [-5.37,-3.63])box(.055,2.7,.05,[x,1.38,6.89],m.edge);
 box(1.5,.1,3.1,[-4.5,-.05,7.9],m.edge);box(.11,2.45,1.6,[-5.42,1.25,7.18],m.paint);box(.045,.29,.07,[-5.34,1.05,7.81],m.steel);
 label('OBSERVATORY / 02',1.8,.24,[-4.5,3.1,6.89]);box(1.22,.04,.05,[-4.5,2.83,6.86],m.lamp);box(.12,.22,.07,[-3.5,1.2,6.9],m.black);box(.035,.035,.01,[-3.5,1.23,6.95],m.lime);
 const hit=box(1.45,2.4,.02,[-4.5,1.2,6.5],new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.userData.action='entry';picks.push(hit);
 // The front safety barrier is low and follows the actual foundation edge.
 for(let i=0;i<52;i++){
  const a=.1+i*(pi-.2)/52,b=a+(pi-.2)/52,mid=(a+b)/2,x=7.65*Math.cos(mid);if(x>-5.5&&x<-3.4)continue;
  ring(7.65,1.03,.024,m.lime,root,a,b);ring(7.65,.14,.022,m.paint,root,a,b);
  if(i%2===0){const post=box(.065,1.04,.06,[7.65*Math.cos(a),.52,7.65*Math.sin(a)],m.paint);post.rotation.y=-a;}
  const panel=mesh(new T.PlaneGeometry(7.65*(b-a),.72),m.mesh,[7.65*Math.cos(mid),.57,7.65*Math.sin(mid)]);panel.rotation.y=-mid-pi/2;
 }
 // Service racks, with physical doors, cooling slits and patch strips.
 for(const x of [-3,3]){const g=new T.Group();g.position.set(x,0,-6.6);root.add(g);box(.9,1.9,.7,[0,.95,0],m.black,g);box(.76,1.68,.04,[0,.95,.37],m.paint,g);for(let j=0;j<12;j++){box(.62,.06,.035,[0,.2+j*.125,.4],m.edge,g);for(let k=0;k<4;k++)box(.018,.014,.015,[.14+k*.06,.2+j*.125,.425],j%4===0?m.lime:m.black,g);}label('INSTRUMENT / RACK',.65,.12,[0,1.66,.405],undefined,g);}
}
