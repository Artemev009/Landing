import {planPoint,stretchBounds,moveFurnitureBounds,offsetFurnitureBounds,FRONT_SHIFT,FRONT_FURNITURE} from './layout.js';
// Human scale in metres. The room geometry and navigation share these bounds.
export const EYE=1.65,RADIUS=.28;
export const OVERVIEW={position:[-55,22,39],target:[0,4.6,0],fov:18.7};
export const INITIAL_OVERVIEW=OVERVIEW;
export const STAIR_X1=4.85,STAIR_X2=6.25;
export const ENTRY=[-4.45,0,5.35];
export const ENTRY_INSIDE=[-4.45,0,3.55];
export const STAIRS=[
 {id:'main',x1:STAIR_X1,x2:STAIR_X2,z1:-3.25,z2:2.55,low:0,high:3.35,axis:'z',reverse:true,steps:20},
 {id:'upper',x1:STAIR_X1,x2:STAIR_X2,z1:-3.25,z2:2.55,low:3.35,high:6.7,axis:'z',reverse:true,steps:20}
];
export const DECKS=[
 {id:'lower',x1:-6.55,x2:6.55,z1:-4.55,z2:4.55,y:0,thickness:.24},
 {id:'porch',x1:-5.75,x2:-3.15,z1:4.45,z2:5.8,y:0,thickness:.18},
 {id:'upper-left',x1:-6.55,x2:STAIR_X1,z1:-4.55,z2:4.55,y:3.35,thickness:.24},
 {id:'upper-right',x1:STAIR_X2,x2:6.55,z1:-4.55,z2:4.55,y:3.35,thickness:.24},
 {id:'upper-landing',x1:STAIR_X1-.03,x2:STAIR_X2+.03,z1:-4.55,z2:-3.25,y:3.35,thickness:.24},
 {id:'upper-front-landing',x1:STAIR_X1-.03,x2:STAIR_X2+.03,z1:2.55,z2:4.55,y:3.35,thickness:.24},
 ...[
   [-6.55,STAIR_X1,-4.55,4.55],[STAIR_X2,6.55,-4.55,4.55],
   [STAIR_X1,STAIR_X2,-4.55,-3.25],[STAIR_X1,STAIR_X2,2.55,4.55]
 ].map(([x1,x2,z1,z2],index)=>({id:'attic-'+index,x1,x2,z1,z2,y:6.7,thickness:.24}))
];
export const OBSTACLES=[
 // Lower store wall and island
 {id:'lower-cabinets',x1:-1.15,x2:4.45,z1:-4.22,z2:-3.35,y1:0,y2:2.25},
 {id:'kitchen-island',x1:-.82,x2:2.65,z1:.22,z2:1.75,y1:0,y2:1.12},
 {id:'dining-table',x1:-4.78,x2:-2.12,z1:.12,z2:2.32,y1:0,y2:1.04},
 {id:'sofa',x1:-1.99,x2:3.15,z1:-1.83,z2:.44,y1:3.35,y2:4.65},
 {id:'sofa-chaise',x1:2.02,x2:4.02,z1:-.43,z2:1.73,y1:3.35,y2:4.65},
 {id:'coffee-table',x1:-.32,x2:1.95,z1:.9,z2:2.54,y1:3.35,y2:3.99},
 {id:'bookshelf',x1:.28,x2:3.86,z1:-4.32,z2:-3.5,y1:3.35,y2:6.44},
 {id:'plant-upper',x1:-4.63,x2:-3.87,z1:.8,z2:1.56,y1:3.35,y2:5.88},
 {id:'plant-lower',x1:-5.8,x2:-4.3,z1:-2.9,z2:-1.35,y1:0,y2:2.35},
 {id:'attic-bed',x1:-6.05,x2:-2.5,z1:.33,z2:2.47,y1:6.7,y2:8.25},
 {id:'attic-nightstand',x1:-2.4,x2:-1.67,z1:.38,z2:1.04,y1:6.7,y2:7.75},
 {id:'attic-desk',x1:.25,x2:2.75,z1:2.4,z2:3.2,y1:6.7,y2:8.25},
 {id:'attic-bookcase',x1:-.21,x2:1.23,z1:-4.32,z2:-3.58,y1:6.7,y2:8.55}
];
// Rail and screen footprints follow the two sides of each visible stair.
for(const s of STAIRS){
 for(const x of [s.x1,s.x2])OBSTACLES.push({id:s.id+'-rail-'+x,x1:x-.036,x2:x+.036,z1:s.z1+.12,z2:s.z2-.12,y1:s.low,y2:s.high+.94});
 OBSTACLES.push({id:s.id+'-screen',x1:s.x1-.145,x2:s.x1-.035,z1:-2.45,z2:1.76,y1:s.low,y2:s.low+3.09});
}
for(const x of [STAIR_X1-.04,STAIR_X2+.04])OBSTACLES.push({id:'attic-guard-'+x,x1:x-.025,x2:x+.025,z1:-3.12,z2:1.68,y1:6.7,y2:7.8});
// Existing room boundaries still keep the visitor on the floor. The front and
// side cutaway openings have no glass; the attic retains its original glazing.
OBSTACLES.push(
 {id:'lower-front-left-wall',x1:-6.55,x2:-4.92,z1:4.34,z2:4.52,y1:0,y2:3.0},
 {id:'lower-front-right-wall',x1:-3.275,x2:6.55,z1:4.34,z2:4.52,y1:0,y2:3.0},
 {id:'upper-front-wall',x1:-6.55,x2:6.55,z1:4.34,z2:4.52,y1:3.35,y2:6.35},
 {id:'lower-rear-wall',x1:-6.55,x2:6.55,z1:-4.55,z2:-4.34,y1:0,y2:3.0},
 {id:'upper-rear-wall',x1:-6.55,x2:6.55,z1:-4.55,z2:-4.34,y1:3.35,y2:6.35},
 {id:'lower-left-wall',x1:-6.55,x2:-6.3,z1:-4.55,z2:4.55,y1:0,y2:3.0},
 {id:'upper-left-wall',x1:-6.55,x2:-6.3,z1:-4.55,z2:4.55,y1:3.35,y2:6.35},
 {id:'lower-right-wall',x1:6.3,x2:6.55,z1:-4.55,z2:4.55,y1:0,y2:3.0},
 {id:'upper-right-wall',x1:6.3,x2:6.55,z1:-4.55,z2:4.55,y1:3.35,y2:6.35}
 ,{id:'attic-front-glass',x1:-6.55,x2:6.55,z1:4.34,z2:4.52,y1:6.7,y2:9.75}
 ,{id:'attic-rear-wall',x1:-6.55,x2:6.55,z1:-4.55,z2:-4.34,y1:6.7,y2:9.75}
 ,{id:'attic-left-wall',x1:-6.55,x2:-6.3,z1:-4.55,z2:4.55,y1:6.7,y2:9.75}
 ,{id:'attic-right-wall',x1:6.3,x2:6.55,z1:-4.55,z2:4.55,y1:6.7,y2:9.75}
 ,{id:'attic-partition-a',x1:-1.64,x2:-1.44,z1:-4.55,z2:-.62,y1:6.7,y2:9.55}
 ,{id:'attic-partition-b',x1:-1.64,x2:-1.44,z1:.52,z2:4.34,y1:6.7,y2:9.55}
);
for(const stair of STAIRS)stretchBounds(stair);
for(const deck of DECKS)stretchBounds(deck);
const furnitureAnchors={
 'lower-cabinets':-3.72,'kitchen-island':.98,'dining-table':1.22,
 'sofa':.2,'sofa-chaise':.2,'coffee-table':.2,'bookshelf':-3.91,
 'plant-upper':1.18,'plant-lower':-2.05,'attic-bed':1.25,'attic-nightstand':1.25,
 'attic-desk':2.8,'attic-bookcase':-3.94
};
for(const obstacle of OBSTACLES){
 if(Object.hasOwn(furnitureAnchors,obstacle.id))moveFurnitureBounds(obstacle,furnitureAnchors[obstacle.id]);else stretchBounds(obstacle);
 if(FRONT_FURNITURE.has(obstacle.id)){obstacle.z1+=FRONT_SHIFT;obstacle.z2+=FRONT_SHIFT;}
 offsetFurnitureBounds(obstacle);
}
ENTRY[2]=planPoint(ENTRY)[2];ENTRY_INSIDE[2]=planPoint(ENTRY_INSIDE)[2];
export const ROOMS=[
 {id:'entry',title:'Вход в дом',subtitle:'Порог · первый этаж',view:ENTRY_INSIDE,target:[-4.45,1.5,-.4],inspectEye:EYE},
 {id:'kitchen',title:'Кухня и столовая',subtitle:'Каменный остров и дубовая столовая',view:[3.32,0,1.9],target:[.55,1.2,-.073],inspectEye:EYE},
 {id:'lower',title:'Этаж 1',subtitle:'Кухня и столовая',view:[-4.45,0,3.45],target:[-.6,1.1,.2],inspectEye:EYE},
 {id:'upper',title:'Этаж 2',subtitle:'Гостиная · лестница на третий этаж',view:[5.55,3.35,-3.45],target:[-.3,4.45,.1],inspectEye:EYE},
 {id:'attic',title:'Этаж 3',subtitle:'Мансарда · спальня и рабочая зона',view:[3.26,6.7,-.55],target:[1.55,8.05,2.95],inspectEye:EYE},
 {id:'living',title:'Гостиная',subtitle:'Диван · библиотека · мягкий свет',view:[-3.0,3.35,3.18],target:[-.2,4.25,-1.29],inspectEye:EYE}
];
for(const room of ROOMS){if(room.id!=='entry')room.view=planPoint(room.view);room.target=planPoint(room.target);if(['living','kitchen','lower'].includes(room.id))room.target[2]+=FRONT_SHIFT;}
export const ROOM_BY_ID=Object.fromEntries(ROOMS.map(room=>[room.id,room]));
