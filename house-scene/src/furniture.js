import * as T from 'three';

// Bentwood shells and slender joined frames, all in metres.
function bentBack(parent,material,w=.62,h=.43,y=.77) {
 const shape=new T.Shape(),outer=w*.58,inner=outer-.045;
 shape.absarc(0,0,outer,Math.PI*.08,Math.PI*.92,false);
 shape.absarc(0,0,inner,Math.PI*.92,Math.PI*.08,true);shape.closePath();
 const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:3,steps:1,curveSegments:32});
 const back=new T.Mesh(geometry,material);back.rotation.x=Math.PI/2;back.position.set(0,y+h,.01);back.scale.y=.68;back.castShadow=true;back.receiveShadow=true;parent.add(back);
}
export function diningChair(parent,x,z,rotation,kit){
 const {box,rod,m}=kit,group=new T.Group();group.position.set(x,0,z);group.rotation.y=rotation;parent.add(group);
 box(group,.61,.09,.57,0,.465,0,m.woodDark,{radius:.08});
 box(group,.55,.08,.51,0,.52,.005,m.leather,{radius:.08});
 for(const dx of [-.23,.23])for(const dz of [-.2,.2])rod(group,[dx*1.12,.025,dz*1.22],[dx,.43,dz],.024,m.woodDark,12);
 for(const dx of [-.25,.25])rod(group,[dx,.44,-.16],[dx,.81,-.19],.023,m.woodDark,12);
 bentBack(group,m.wood,.62,.40,.65);
 return group;
}
export function barStool(parent,x,z,kit){
 const {box,rod,m}=kit,group=new T.Group();group.position.set(x,0,z);parent.add(group);
 box(group,.60,.075,.49,0,.71,0,m.wood,{radius:.075});
 for(const dx of [-.23,.23])for(const dz of [-.19,.19])rod(group,[dx*1.12,.035,dz*1.12],[dx,.68,dz],.019,m.gold,12);
 for(const dx of [-.24,.24])rod(group,[dx,.28,-.20],[dx,.28,.20],.013,m.gold,10);
 rod(group,[-.25,.28,.21],[.25,.28,.21],.014,m.gold,10);
 rod(group,[-.22,.7,.18],[-.22,.94,.18],.014,m.gold,10);rod(group,[.22,.7,.18],[.22,.94,.18],.014,m.gold,10);
 box(group,.48,.12,.07,0,.94,.18,m.wood,{radius:.035});
 return group;
}

export function islandCounter(parent,kit){
 const {box,m}=kit;
 function rect(shape,x,y,w,h,r){
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);shape.closePath();
 }
 const outline=new T.Shape();rect(outline,-1.79,-.855,3.58,1.71,.025);
 const hole=new T.Path();rect(hole,-1.10,-.09,.74,.50,.07);outline.holes.push(hole);
 const geometry=new T.ExtrudeGeometry(outline,{depth:.075,bevelEnabled:false,curveSegments:16});
 const counter=new T.Mesh(geometry,m.islandTop);counter.rotation.x=-Math.PI/2;counter.position.set(.95,.975,.98);counter.castShadow=true;counter.receiveShadow=true;parent.add(counter);
 // Recessed stainless bowl remains below the cut edge of the stone.
 box(parent,.71,.018,.47,.22,.955,.82,m.dark,{radius:.065});
 for(const x of [-.125,.565])box(parent,.022,.085,.45,x,1.005,.82,m.chrome,{radius:.008});
 for(const z of [.585,1.055])box(parent,.69,.085,.022,.22,1.005,z,m.chrome,{radius:.008});
 box(parent,.67,.012,.42,.22,.972,.82,m.blackGlass,{radius:.06});
 return counter;
}
