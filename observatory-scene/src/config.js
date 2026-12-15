import {ROOMS,ANNEXES,annexWallBoxes,roomFurnitureBoxes} from './rooms-layout.js';
export const EYE=1.65,RADIUS=.26;
export const ENTRY=[-4.5,0,9];
export const OVERVIEW={position:[7,10,29],target:[0,5.2,0],fov:42};
export const INITIAL_OVERVIEW=OVERVIEW;
export const ROOM_BY_ID={
 stairs:{id:'stairs',title:'Лестница · ручная прогулка',view:[-5.7,0,4],target:[-5.7,2,-2]},
 entry:{id:'entry',title:'Внутри обсерватории',view:[-4.5,0,4.4],target:[0,3.8,0]},
 telescope:{id:'telescope',title:'Телескоп · оптическая система',view:[2.9,0,2.7],target:[0,5.6,0]},
 console:{id:'console',title:'Пульт наведения',view:[4.1,0,2.5],target:[5.6,1.3,1]},
 upper:{id:'upper',title:'Круговая площадка',view:[-5.7,3,-2.2],target:[0,5.6,0]},
 edge:{id:'edge',title:'Открытый край галереи · идите вперёд',view:[6.2,3,2.7],target:[6.2,1.5,5.5]},
 eyepiece:{id:'eyepiece',title:'Окуляр · художественная симуляция',view:[-3.4,0,.7],target:[-2.3,1.65,0]}
};
export const STAIR={x1:-6.45,x2:-4.95,z1:-1.9,z2:3.4,low:0,high:3,steps:18};
export const STAIRS=[{...STAIR,axis:'z',reverse:true}];
export const DECKS=[];
export const OBSTACLES=[{x1:-1.9,x2:1.9,z1:-1.9,z2:1.9,y1:0,y2:7},
{x1:5,x2:6.7,z1:-.7,z2:2,y1:0,y2:1.9},
{x1:-5.65,x2:-5.35,z1:6.3,z2:6.7,y1:0,y2:3},
{x1:-3.65,x2:-3.35,z1:6.3,z2:6.7,y1:0,y2:3}];


// Structural posts and seats share the dimensions of architecture.js / console.js.
for(let i=0;i<18;i++){
 const a=i*Math.PI*2/18;if(Math.sin(a)>.44||ANNEXES.some(r=>Math.abs(7.2*Math.cos(a)-r.x)<.95&&Math.abs(7.2*Math.sin(a)-r.zFront)<.7))continue;const x=7.2*Math.cos(a),z=7.2*Math.sin(a);
 OBSTACLES.push({x1:x-.09,x2:x+.09,z1:z-.11,z2:z+.11,y1:0,y2:2.8});
}
for(const z of [-.12,1.38])OBSTACLES.push({x1:4.19,x2:5.01,z1:z-.37,z2:z+.37,y1:0,y2:1.3});

for(const r of ROOMS)ROOM_BY_ID[r.id]={id:r.id,title:r.title+' · '+(r.level===0?'этаж 1':'этаж 2'),view:[r.x,r.level,r.zFront-2.3],target:[r.center,r.level+1.3,r.zBack+2]};
OBSTACLES.push(...annexWallBoxes(),...roomFurnitureBoxes());
