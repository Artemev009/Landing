import {ANNEXES,inAnnex} from './rooms-layout.js';
import {planZ} from './layout.js';
import {DECKS,STAIRS,OBSTACLES,EYE,RADIUS} from './config.js';
import {inDropLane,GALLERY_END} from './gallery-layout.js';
const inside=(p,r,pad=0)=>p[0]>=r.x1-pad&&p[0]<=r.x2+pad&&p[2]>=r.z1-pad&&p[2]<=r.z2+pad;
export let entryDoorClosed=false;
export function setEntryDoorClosed(value){entryDoorClosed=!!value;}
export function stairHeight(s,x,z){
 const t=Math.max(0,Math.min(1,s.axis==='x'?(x-s.x1)/(s.x2-s.x1):(z-s.z1)/(s.z2-s.z1)));
 return s.low+(s.high-s.low)*(s.reverse?1-t:t);
}
export function heightsAt(x,z){
 const r=Math.hypot(x,z),out=[];
 if(inAnnex(x,z))out.push(0,3);
 if(r<7.7 || (x>=-5.25&&x<=-3.75&&z>=6&&z<=9.5))out.push(0);
 if(r>=5.55&&r<=7.65 && z<GALLERY_END && !(x>-6.45&&x<-4.95&&z>-1.9&&z<3.4))out.push(3);
 for(const st of STAIRS)if(inside([x,0,z],st))out.push(stairHeight(st,x,z));
 return [...new Set(out)].sort((a,b)=>a-b);
}
export function clearBody(p,r=RADIUS){
 const radial=Math.hypot(p[0],p[2]);
 if(radial>(p[1]>2.99&&!inDropLane(p[0],p[2])?7.1:7.32) && !inAnnex(p[0],p[2],RADIUS) && !(p[0]>-4.98&&p[0]<-4.02&&p[2]>6))return false;
 if(p[1]>2.99 && !inAnnex(p[0],p[2],RADIUS) && !inDropLane(p[0],p[2]) && (radial<5.85 || p[2]>3.15))return false;
 // Upper deck has a real opening above the stair flight.
 if(p[1]<2.7 && p[1]+EYE>2.82 && heightsAt(p[0],p[2]).includes(3) && !(p[0]>-6.46&&p[0]<-4.94&&p[2]>-1.91&&p[2]<3.41))return false;
 if(p[1]<2.7 && p[0]>-6.45 && p[0]<-4.95 && p[2]>-1.9&&p[2]<3.4){
  const h=stairHeight(STAIRS[0],p[0],p[2]);if(p[1]<h-.22)return false;
 }
 for(const st of STAIRS)if(p[2]>st.z1-.15&&p[2]<st.z2+.15&&p[1]>=stairHeight(st,p[0],p[2])-.25&&p[1]<=stairHeight(st,p[0],p[2])+1){
  if(Math.abs(p[0]-st.x1)<r+.04||Math.abs(p[0]-st.x2)<r+.04)return false;
 }
 for(const o of OBSTACLES) if(inside(p,o,r)&&p[1]<o.y2-.05&&p[1]+EYE>o.y1+.05)return false;
 for(const d of DECKS) if(inside(p,d,-.025)&&p[1]<d.y-.12&&p[1]+EYE>d.y-d.thickness+.05){
  return false;
 }
 for(const s of STAIRS) if(inside(p,s,-.025)){
  const tread=stairHeight(s,p[0],p[2]);
  if(p[1]<tread-.2 && p[1]+EYE>tread-.13)return false;
 }
 return true;
}
export function standAt(x,z,nearY,maxStep=.25){
 const choices=heightsAt(x,z).filter(y=>Math.abs(y-nearY)<=maxStep&&clearBody([x,y,z]));
 choices.sort((a,b)=>b-a);
 if(!choices.length)return null;
 const y=choices[0];
 // A capsule cannot hang over a ledge. Sample its footprint, tolerating slope rise.
 for(const [dx,dz] of [[RADIUS,0],[-RADIUS,0],[0,RADIUS],[0,-RADIUS]])
  if(!heightsAt(x+dx,z+dz).some(h=>Math.abs(h-y)<.26))return null;
 return [x,y,z];
}
export function moveFoot(p,dx,dz){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));let q=[...p];
 for(let i=0;i<count;i++){
  const full=standAt(q[0]+dx/count,q[2]+dz/count,q[1]);
  if(full)q=full;
  else { const a=standAt(q[0]+dx/count,q[2],q[1]);if(a)q=a;const b=standAt(q[0],q[2]+dz/count,q[1]);if(b)q=b; }
 }return q;
}
// Walking routes keep the supported-floor contract. Manual movement alone can
// step beyond the gallery end; gravity then lowers the body to the lower floor.
export function moveManualFoot(p,dx,dz,verticalSpeed,dt){
 let q=[...p],v=verticalSpeed||0;
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.06));
 for(let i=0;i<count;i++){
  const x=q[0]+dx/count,z=q[2]+dz/count,supported=v===0?standAt(x,z,q[1]):null;
  if(supported){q=supported;continue;}
  if(v===0&&q[1]===3&&inDropLane(x,z)&&z<GALLERY_END+RADIUS&&clearBody([x,3,z])){q=[x,3,z];continue;}
  if((inDropLane(q[0],q[2])||v<0)&&inDropLane(x,z)&&standAt(x,z,0)){
   // Once airborne, do not move back under the slab or cross the outer rail.
   if(!heightsAt(x,z).includes(3)){q=[x,q[1],z];if(v===0)v=-.001;}
  }else if(v===0)q=moveFoot(q,dx/count,dz/count);
 }
 if(v<0){
  v-=9.81*dt;const y=Math.max(0,q[1]+v*dt);
  q=[q[0],y,q[2]];if(y===0)v=0;
 }
 return {foot:q,verticalSpeed:v};
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
class Heap{
 constructor(){this.a=[];}push(v){let i=this.a.length;this.a.push(v);while(i){const p=(i-1)>>1;if(this.a[p].f<=v.f)break;this.a[i]=this.a[p];i=p;}this.a[i]=v;}
 pop(){const root=this.a[0],v=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].f<this.a[c].f)c++;if(v.f<=this.a[c].f)break;this.a[i]=this.a[c];i=c;}this.a[i]=v;}return root;}
}
export class NavigationSystem{
 moveFoot(position,dx,dz){return moveFoot(position,dx,dz);}
 moveManualFoot(position,dx,dz,verticalSpeed,dt){return moveManualFoot(position,dx,dz,verticalSpeed,dt);}
 constructor(){
  // Quarter-metre cells resolve stair pitches accurately while keeping the graph compact.
  this.step=.25;this.cells=new Map();this.nodes=[];
  const minZ=Math.floor(Math.min(...ANNEXES.map(a=>a.zBack))/this.step)-1;
  for(let ix=-33;ix<=33;ix++)for(let iz=minZ;iz<=39;iz++){
   const x=ix*this.step,z=iz*this.step;
   for(const y of heightsAt(x,z)){
    if(!standAt(x,z,y,.025))continue;
    const n={id:this.nodes.length,p:[x,y,z],ix,iz,edges:[]};this.nodes.push(n);
    const key=`${ix},${iz}`;if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(n);
   }
  }
  this.doorGraphState=entryDoorClosed;this.buildEdges();
 }
 buildEdges(){
  for(const n of this.nodes)n.edges.length=0;
  for(const n of this.nodes)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   for(const b of this.cells.get(`${n.ix+dx},${n.iz+dz}`)||[]){
    if(Math.abs(n.p[1]-b.p[1])>.22)continue;
    if(this.segmentSafe(n.p,b.p))n.edges.push({id:b.id,cost:dist(n.p,b.p)});
   }
  }
  // A stair can share a grid cell with its level landing. Connect nearby valid
  // surfaces at that cell so the graph can step from the flat floor onto a tread.
  for(const list of this.cells.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
   const a=list[i],b=list[j];if(Math.abs(a.p[1]-b.p[1])>.22)continue;
   if(this.segmentSafe(a.p,b.p)){const cost=dist(a.p,b.p);a.edges.push({id:b.id,cost});b.edges.push({id:a.id,cost});}
  }
 }
 segmentSafe(a,b){
  // Rounded camera routes can pass very close to thin stair rails. Check below
  // the rail width so a short blocked sliver is not skipped between samples.
  const count=Math.max(2,Math.ceil(dist(a,b)/.04));let prev=a;
  for(let i=1;i<=count;i++){
   const t=i/count,p=a.map((v,j)=>v+(b[j]-v)*t);
   const q=standAt(p[0],p[2],prev[1],.22);
   if(!q||!clearBody(q,RADIUS+.025)||Math.abs(q[1]-p[1])>.08)return false;prev=q;
  }return true;
 }
 nearest(p){let best=null,d=Infinity;for(const n of this.nodes){const nd=dist(n.p,p);if(nd<d&&Math.abs(n.p[1]-p[1])<.5&&this.segmentSafe(p,n.p)){d=nd;best=n;}}return best;}
 route(from,to){
  // A point on a step may have been supplied at the neighbouring landing's height.
  from=standAt(from[0],from[2],from[1],.12);
  to=standAt(to[0],to[2],to[1],.12);
  if(!from||!to)throw Error('Точка вне доступной пешеходной зоны');
  if(this.doorGraphState!==entryDoorClosed){this.buildEdges();this.doorGraphState=entryDoorClosed;}
  const start=this.nearest(from),goal=this.nearest(to);if(!start||!goal||!this.segmentSafe(goal.p,to))throw Error('Точка вне доступной пешеходной зоны');
  const open=new Heap(),cost=new Map([[start.id,0]]),came=new Map(),closed=new Set();open.push({id:start.id,f:dist(start.p,goal.p)});
  while(open.a.length){
   const {id}=open.pop();if(closed.has(id))continue;
   if(id===goal.id){
    const points=[to];let k=id;while(k!==undefined){points.push(this.nodes[k].p);k=came.get(k);}points.push(from);points.reverse();
    // String pulling only through validated walkable space; never cut through a wall.
    const simplified=[points[0]];let i=0;
    while(i<points.length-1){let end=i+1;for(let j=i+2;j<points.length;j++){if(this.segmentSafe(points[i],points[j]))end=j;else break;}simplified.push(points[end]);i=end;}
    return simplified;
   }
   closed.add(id);for(const edge of this.nodes[id].edges){const g=cost.get(id)+edge.cost;if(g<(cost.get(edge.id)??Infinity)){cost.set(edge.id,g);came.set(edge.id,id);open.push({id:edge.id,f:g+dist(this.nodes[edge.id].p,goal.p)});}}
  }throw Error('Между точками нет безопасного маршрута');
 }
}



