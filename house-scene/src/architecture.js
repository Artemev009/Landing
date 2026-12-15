import {planZ} from './layout.js';
import * as T from 'three';
import {STAIRS} from './config.js';

// The first two floors remain open cutaways in both overview and walkthrough.
// Window openings have no glass, mullions or replacement walls.
export function makeElevation(room,level,kit){
 const {box,m}=kit,front=new T.Group();room.add(front);
 const h=3.08,slab=(parent,w,h,d,x,y,z,mat)=>box(parent,w,h,d,x,y,z,mat,{radius:.009});
 slab(room,13.1,.30,.23,0,-.15,4.53,m.exteriorShell);
 slab(room,13.1,h,.23,0,h/2,-4.47,m.exteriorShell);
 for(let i=0;i<8;i++)slab(room,1.602,h-.12,.04,-5.69+i*1.63,h/2,-4.325,m.wallWood);
 // Retain the original structural end pier, leaving its slit and side bay open.
 slab(room,.28,h,1.15,-6.41,h/2,-3.96,m.exteriorShell);
 slab(room,.28,.43,.38,-6.41,.215,-3.19,m.exteriorShell);
 slab(room,.28,.58,.38,-6.41,h-.29,-3.19,m.exteriorShell);
 slab(room,.28,h,.22,-6.41,h/2,-2.89,m.exteriorShell);
 slab(room,.23,h,1.4,6.43,h/2,-3.83,m.exteriorShell);
 slab(room,.23,h,.62,6.43,h/2,4.18,m.exteriorShell);
 for(const y of [1.02,2.04])box(room,.24,.012,.014,6.43,y,4.50,m.dark,{cast:false,radius:.002});
 // Only the existing solid stair-side wall closes for the interior view.
 // Front and left window openings stay completely empty at every explosion value.
 slab(front,.23,h,8.9,6.42,h/2,0,m.exteriorShell);
 slab(front,.035,h-.1,8.85,6.29,h/2,0,m.wallWood);
 slab(room,12.82,.12,.028,0,.08,-4.28,m.woodDark);
 return front;
}

export function buildStair(group, stair, kit) {
  const {box, rod, m} = kit;
  const {x1,x2,z1,z2,steps,low,high}=stair;
  const rise=(high-low)/steps, run=(z2-z1)/steps, cx=(x1+x2)/2;
  for(let i=0;i<steps;i++){
    const z=z2-(i+.5)*run, top=rise*(i+1);
    box(group,x2-x1,.087,run+.026,cx,top-.044,z,m.woodLight,{radius:.009});
    box(group,x2-x1-.055,rise,.05,cx,top-rise/2,z-run*.42,m.walnut,{radius:.003});
    box(group,x2-x1-.11,.016,.018,cx,top-.064,z+run*.48,m.light,{radius:.003});
  }
  for(const x of [x1,x2]){
    rod(group,[x,-.06,z2],[x,high-low-.06,z1],.062,m.dark,8);
    rod(group,[x,.95,z2],[x,high-low+.95,z1],.034,m.woodDark,12);
    for(let i=0;i<=6;i++){
      const t=i/6, y=(high-low)*t, z=z2-(z2-z1)*t;
      rod(group,[x,y,z],[x,y+.94,z],.018,m.steel,8);
    }
  }
  // Oak screen beside the stair, clear of the approach and far landing.
  for(let i=0;i<21;i++){
    const z=planZ(1.7-i*.207);
    box(group,.105,3.04,planZ(.073),x1-.09,1.52,z,m.walnut,{radius:.005});
  }
}

export function buildRoof(roof,kit) {
 const {box,rod,m}=kit;
 const half=5.18,width=14.3,pitch=.48,ridge=3.88;
 const height=z=>ridge-Math.abs(z)*Math.tan(pitch);
 const L=-width/2,R=width/2,a=-1.05,b=2.1,c=.63,d=3.95;
 const skin=(x1,x2,z1,z2,side)=>{
  const z=(z1+z2)/2,len=(z2-z1)/Math.cos(pitch);
  box(roof,x2-x1,.22,len,(x1+x2)/2,height(z),z,m.slate,{radius:.012,rotation:[side*pitch,0,0]});
  box(roof,x2-x1,.065,len,(x1+x2)/2,height(z)-.145,z,m.walnut,{radius:.005,rotation:[side*pitch,0,0]});
 };
 skin(L,R,-half,0,-1);
 skin(L,a,0,half,1);skin(b,R,0,half,1);skin(a,b,0,c,1);skin(a,b,d,half,1);
 // The skylight is an opening, with deep curb, frame and clear glass.
 const pane=new T.Group();roof.add(pane);
 pane.position.set((a+b)/2,height((c+d)/2)+.09,(c+d)/2);pane.rotation.x=pitch;
 const span=(d-c)/Math.cos(pitch);
 for(const x of [a,b]){
  box(pane,.1,.24,span+.18,x-(a+b)/2,-.04,0,m.dark,{radius:.012});
  box(pane,.035,.15,span-.02,x-(a+b)/2,-.19,0,m.woodLight,{radius:.005});
 }
 for(const z of [-span/2,span/2])box(pane,b-a+.10,.24,.1,0,-.04,z,m.dark,{radius:.012});
 box(pane,b-a-.1,.018,span-.1,0,.023,0,m.roofGlass,{radius:.003,cast:false,receive:false});
 for(const side of [-1,1]){
  box(roof,width,.24,.14,0,height(half),side*half,m.slate,{radius:.009});
  for(let i=0;i<42;i++){
   const z=side*(i+.5)*half/42;
   if(side>0&&z>c&&z<d){
    box(roof,a-L,.022,.025,(L+a)/2,height(z)-.19,z,m.woodDark,{radius:.003,cast:false});
    box(roof,R-b,.022,.025,(b+R)/2,height(z)-.19,z,m.woodDark,{radius:.003,cast:false});
   }else box(roof,width-.04,.022,.025,0,height(z)-.19,z,m.woodDark,{radius:.003,cast:false});
  }
  for(const x of [L,R]){
   rod(roof,[x,ridge+.015,0],[x,height(half)+.015,side*half],.045,m.slate,4);
   rod(roof,[x,ridge-.14,0],[x,height(half)-.14,side*half],.024,m.woodLight,6);
  }
 }
 rod(roof,[L-.015,ridge-.02,0],[L-.015,height(half)-.02,-half],.035,m.lime,6);
 box(roof,width,.022,.027,0,height(half)+.05,half+.083,m.glow,{radius:.004,cast:false});
 box(roof,width,.025,.11,0,ridge+.05,0,m.slate,{radius:.012});
 for(const x of [-6.43,6.43]){
  const shape=new T.Shape();
  shape.moveTo(-4.44,0);shape.lineTo(4.44,0);shape.lineTo(4.44,height(4.44)-.16);shape.lineTo(0,ridge-.16);shape.lineTo(-4.44,height(4.44)-.16);shape.closePath();
  const glass=new T.Mesh(new T.ShapeGeometry(shape),x<0?m.overviewGlass:m.plaster);
  glass.rotation.y=Math.PI/2;glass.position.x=x;roof.add(glass);
  for(const z of [-4.44,-3,-1.5,0,1.5,3,4.44]){
   const h=height(z)-.16;box(roof,.075,h,.055,x,h/2,z,m.dark,{radius:.006});
  }
  box(roof,.1,.11,8.94,x,.025,0,m.dark,{radius:.007});
 }
 for(const z of [-4.45,4.45]){
  const h=height(z)-.16;
  box(roof,12.85,h,.025,0,h/2,z,z>0?m.glass:m.walnut,{radius:.003,cast:false});
  for(const x of [-6.4,-3.2,0,3.2,6.4])box(roof,.052,h,.08,x,h/2,z,m.dark,{radius:.005});
  box(roof,12.85,.1,.09,0,.04,z,m.dark,{radius:.006});
 }
 const x=4.65,z=1.18,top=5.42,low=height(z)-.55;
 for(const dx of [-.54,.54])box(roof,.12,top-low,1.05,x+dx,(top+low)/2,z,m.chimney,{radius:.012});
 for(const dz of [-.49,.49])box(roof,1.17,top-low,.12,x,(top+low)/2,z+dz,m.chimney,{radius:.012});
 box(roof,.99,.04,.86,x,top-.24,z,m.dark,{radius:.003});
 for(const y of [top-.34,top-.65]){
  box(roof,1.19,.014,.014,x,y,z+.556,m.dark,{radius:.002,cast:false});
  box(roof,.014,.014,1.08,x-.607,y,z,m.dark,{radius:.002,cast:false});
 }
 return [];
}

export function foundation(parent,kit) {
 const {box,rod,cylinder,m}=kit;
 const steel=m.frameSteel,bottom=-2.85,top=-.32;
 box(parent,13.75,.78,9.78,0,bottom-.39,0,m.exteriorShell,{radius:.035});
 // Open I sections, with no solid plate covering the structural grid.
 function beam(axis,x,y,z,len,h=.28,w=.28){
  if(axis==='x'){
   box(parent,len,h,.052,x,y,z,steel,{radius:.005});
   for(const dy of [-1,1])box(parent,len,.047,w,x,y+dy*h/2,z,steel,{radius:.006});
  }else{
   box(parent,.052,h,len,x,y,z,steel,{radius:.005});
   for(const dy of [-1,1])box(parent,w,.047,len,x,y+dy*h/2,z,steel,{radius:.006});
  }
 }
 const xs=[-6.25,-2.08,2.08,6.25],zs=[-4.25,0,4.25];
 for(const x of xs)for(const z of zs){
  box(parent,.065,top-bottom,.36,x,(top+bottom)/2,z,steel,{radius:.006});
  for(const dx of [-.15,.15])box(parent,.05,top-bottom,.38,x+dx,(top+bottom)/2,z,steel,{radius:.006});
  for(const y of [bottom+.045,top-.13])box(parent,.53,.085,.57,x,y,z,steel,{radius:.012});
  for(const dx of [-.19,.19])for(const dz of [-.21,.21])cylinder(parent,.033,.033,.034,x+dx,bottom+.10,z+dz,m.chrome,6);
 }
 for(const z of [-4.25,-2.12,0,2.12,4.25])beam('x',0,top,z,12.85);
 for(const x of xs)beam('z',x,top,0,8.8,.30,.32);
 for(const x of [-4.17,0,4.17])beam('z',x,top-.04,0,8.5,.20,.18);
 for(const z of [-4.25,4.25])for(const x of xs){
  box(parent,.64,.34,.06,x,top-.015,z+.18,steel,{radius:.014});
  for(const dx of [-.21,.21])for(const dy of [-.09,.09])cylinder(parent,.03,.03,.028,x+dx,top+dy,z+.223,m.chrome,6,[Math.PI/2,0,0]);
 }
 function strap(a,b){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
  const piece=box(parent,.19,dir.length(),.052,...start.add(end).multiplyScalar(.5).toArray(),m.brace,{radius:.007});
  piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
 }
 strap([-2.08,bottom+.1,4.25],[-6.25,top-.16,4.25]);
 strap([2.08,bottom+.1,4.25],[6.25,top-.16,4.25]);
 strap([-6.25,bottom+.1,4.25],[-6.25,top-.16,0]);
 for(const x of xs)beam('z',x,bottom+.14,0,8.5,.13,.16);
 for(const z of zs)beam('x',0,bottom+.14,z,12.55,.13,.16);
}
