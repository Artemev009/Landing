// The two rear annexes are stacked, with the same doorway on each floor.
export const ANNEXES=[{x:-3.15,center:-4.05,zFront:-6.45,zBack:-16.95,width:7.6},{x:3.15,center:4.05,zFront:-6.45,zBack:-16.95,width:7.6}];
export const ROOMS=[
 {id:'lab',title:'Лаборатория',level:0,annex:0},
 {id:'archive',title:'Архив наблюдений',level:0,annex:1},
 {id:'lounge',title:'Комната отдыха',level:3,annex:0},
 {id:'study',title:'Кабинет наблюдений',level:3,annex:1}
].map(r=>({...r,...ANNEXES[r.annex]}));
export function inAnnex(x,z,pad=0){return ANNEXES.some(a=>x>=a.center-a.width/2+pad&&x<=a.center+a.width/2-pad&&z>=a.zBack+pad&&z<=a.zFront+.24);}
export function annexWallBoxes(){
 const out=[];
 for(const a of ANNEXES){
  const left=a.center-a.width/2,right=a.center+a.width/2;
  out.push({x1:left-.08,x2:left+.08,z1:a.zBack,z2:a.zFront,y1:0,y2:5.7},{x1:right-.08,x2:right+.08,z1:a.zBack,z2:a.zFront,y1:0,y2:5.7},{x1:left,x2:right,z1:a.zBack-.08,z2:a.zBack+.08,y1:0,y2:5.7});
  for(const [x1,x2] of [[left,a.x-.68],[a.x+.68,right]])out.push({x1,x2,z1:a.zFront-.07,z2:a.zFront+.07,y1:0,y2:5.7});
 }
 return out;
}

// Major furniture footprints, shared by the model and navigation. Local Z is
// measured from the front wall; circulation is checked with the visitor radius.
export function roomFixtures(r){
 const common=[{kind:'cabinet',x:-2.7,z:-9.5,w:1.55,d:.62},{kind:'cabinet',x:2.7,z:-9.5,w:1.55,d:.62}];
 const layouts={
  lab:[{kind:'optics',x:-1.85,z:-4.8,w:2.15,d:3.0},{kind:'bench',x:2.8,z:-4.9,w:1.05,d:3.7},{kind:'desk',x:0,z:-9.3,w:2.5,d:.8},{kind:'sofa',x:2.45,z:-1.9,w:2.05,d:.88}],
  archive:[{kind:'shelf',x:-3.18,z:-3.1,w:.52,d:3.6},{kind:'shelf',x:-3.18,z:-7.1,w:.52,d:3.6},{kind:'shelf',x:3.18,z:-3.1,w:.52,d:3.6},{kind:'desk',x:1.9,z:-6.9,w:2.45,d:.9},{kind:'sofa',x:-1.75,z:-9.1,w:2.1,d:.9},{kind:'cabinet',x:2.5,z:-9.5,w:1.8,d:.62}],
  lounge:[{kind:'sofa',x:-1.85,z:-6.2,w:2.65,d:.95,rot:Math.PI},{kind:'coffee',x:-1.85,z:-7.7,w:1.6,d:.75},{kind:'armchair',x:-3,z:-8.65,w:.85,d:.85,rot:Math.PI/2},{kind:'kitchen',x:2.95,z:-8.5,w:.65,d:2.8},{kind:'meeting',x:1.5,z:-3.9,w:1.65,d:1.8}],
  study:[{kind:'desk',x:-1.8,z:-4.1,w:2.65,d:.85},{kind:'desk',x:1.8,z:-6.5,w:2.65,d:.85},{kind:'sofa',x:-1.85,z:-9.0,w:2.45,d:.9},{kind:'rack',x:3.13,z:-9.1,w:.65,d:.9},{kind:'meeting',x:2.0,z:-2.3,w:1.4,d:1.3}]
 };
 return [...(r.id==='archive'?[]:r.id==='lounge'?common.slice(1):common),...layouts[r.id]].map(f=>({...f,x:r.center+f.x,z:r.zFront+f.z,level:r.level}));
}
export function roomFurnitureBoxes(){return ROOMS.flatMap(r=>{
 const fixtures=roomFixtures(r),boxes=fixtures.map(f=>({x1:f.x-f.w/2,x2:f.x+f.w/2,z1:f.z-f.d/2,z2:f.z+f.d/2,y1:r.level,y2:r.level+(f.kind==='shelf'||f.kind==='cabinet'||f.kind==='rack'?2.15:.85)}));
 for(const f of fixtures){const chairs=f.kind==='desk'?[[f.x,f.z+.95]]:f.kind==='meeting'?[-1,1].map(s=>[f.x+s*(f.w/2+.55),f.z]):[];for(const [x,z] of chairs)boxes.push({x1:x-.33,x2:x+.33,z1:z-.3,z2:z+.3,y1:r.level,y2:r.level+1.1});}
 if(r.id==='lounge')boxes.push({x1:r.center-2.925,x2:r.center-.775,z1:r.zBack+.1,z2:r.zBack+.65,y1:r.level,y2:r.level+.5});
 return boxes;
 });}


