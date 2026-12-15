import * as T from 'three';
import {ROOMS,ANNEXES,roomFixtures} from './rooms-layout.js';
import {workshop} from './workshop.js';
import {interiorMaterials,furnishRoom} from './room-furniture.js';
export function createRooms(root,base,picks,scene){
 const {box,mesh,label}=workshop(root),m=interiorMaterials(base);
 for(const a of ANNEXES){
  const depth=a.zFront-a.zBack,mid=(a.zFront+a.zBack)/2,left=a.center-a.width/2,right=a.center+a.width/2;
  for(const y of [0,3])box(a.width,.16,depth,[a.center,y-.08,mid],m.floor);
  box(a.width,.16,depth,[a.center,5.75,mid],m.ceiling);
  for(const x of [left,right])box(.16,5.75,depth,[x,2.875,mid],m.wall);
  box(a.width,5.75,.16,[a.center,2.875,a.zBack],m.wall);
  for(const [lo,hi] of [[left,a.x-.68],[a.x+.68,right]])box(hi-lo,5.75,.16,[(lo+hi)/2,2.875,a.zFront],m.paint);
  for(const y of [0,3])box(1.36,.52,.18,[a.x,y+2.55,a.zFront],m.paint);
 }
 for(const r of ROOMS){
  const y=r.level,front=r.zFront,left=r.center-r.width/2,right=r.center+r.width/2,depth=front-r.zBack,mid=(front+r.zBack)/2;
  for(const x of [r.x-.7,r.x+.7])box(.045,2.26,.22,[x,y+1.13,front+.025],m.edge);
  box(1.44,.06,.22,[r.x,y+2.28,front+.025],m.edge);
  box(1.18,2.17,.075,[r.x-1.36,y+1.085,front-.16],m.paint);box(.16,.025,.045,[r.x-1.04,y+1,front-.1],m.steel);
  label(r.title.toUpperCase(),1.7,.2,[r.x,y+2.65,front+.11],'#c9c4e7');
  for(const x of [left+.11,right-.11]){box(.04,.12,depth-.18,[x,y+.06,mid],m.trim);box(.04,.08,depth-.18,[x,y+2.65,mid],m.trim);}
  box(r.width-.2,.12,.04,[r.center,y+.06,r.zBack+.1],m.trim);
  for(let z=front-1;z>r.zBack;z-=1.5)box(r.width-.2,.002,.006,[r.center,y+.003,z],m.trim);
  for(const x of [r.center-1.8,r.center+1.8])for(const z of [front-2.8,front-7.5]){box(.42,.055,1.5,[x,y+2.76,z],m.trim);box(.34,.008,1.35,[x,y+2.727,z],m.light);}
  const glow=new T.SpotLight('#e0deec',65,16,1.35,1,2);glow.position.set(r.center,y+2.7,front-5.3);glow.target.position.set(r.center,y,front-5.3);scene.add(glow,glow.target);
  furnishRoom(root,r,roomFixtures(r),m);
  const hit=mesh(new T.BoxGeometry(1.3,2.2,.035),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),[r.x,y+1.1,front]);hit.userData.action='room';hit.userData.room=r.id;picks.push(hit);
 }
}
