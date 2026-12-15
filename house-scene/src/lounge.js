import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

function stitchedCushion(parent,w,h,d,x,y,z,material,tilt=0,roll=0) {
 const shape=new RoundedBoxGeometry(w,h,d,5,Math.min(w,h,d)*.33);
 const pts=shape.getAttribute('position');
 for(let i=0;i<pts.count;i++){
  const u=pts.getX(i)/(w*.5),v=pts.getY(i)/(h*.5),s=pts.getZ(i)/(d*.5);
  const fullness=Math.max(0,1-u*u)*Math.max(0,1-v*v);
  const folds=Math.sin(u*29+v*3)*Math.pow(Math.abs(u),7)*.006+Math.sin(v*33-u*4)*Math.pow(Math.abs(v),8)*.005;
  pts.setZ(i,pts.getZ(i)+Math.sign(s)*(fullness*d*.12+folds));
  pts.setY(i,pts.getY(i)+Math.sign(v)*.018*(1-u*u)*(1-s*s));
 }
 shape.computeVertexNormals();
 const group=new T.Group();group.position.set(x,y,z);group.rotation.set(tilt,0,roll);parent.add(group);
 const mesh=new T.Mesh(shape,material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 // Welt piping follows a rounded rectangle rather than a sharp box perimeter.
 const horizontal=h<d*.45;
 const aw=w*.47,ah=(horizontal?d:h)*.46,rad=Math.min(aw,ah)*.22;
 const curve=new T.Shape();curve.moveTo(-aw+rad,-ah);curve.lineTo(aw-rad,-ah);
 curve.quadraticCurveTo(aw,-ah,aw,-ah+rad);curve.lineTo(aw,ah-rad);curve.quadraticCurveTo(aw,ah,aw-rad,ah);
 curve.lineTo(-aw+rad,ah);curve.quadraticCurveTo(-aw,ah,-aw,ah-rad);curve.lineTo(-aw,-ah+rad);curve.quadraticCurveTo(-aw,-ah,-aw+rad,-ah);
 const points=curve.getPoints(48).map(p=>horizontal?new T.Vector3(p.x,h*.12,p.y):new T.Vector3(p.x,p.y,d*.43));
 const path=new T.CatmullRomCurve3(points,true,'centripetal');
 const thread=new T.Mesh(new T.TubeGeometry(path,64,.006,5,true),material);group.add(thread);
 return group;
}

export function lounge(upper,kit){
  const {box,cylinder,rod,point,pick,contact,m}=kit;
  // Sofa, table and lamp are arranged as a single seating group facing the open elevation.
  box(upper,5.55,.035,3.04,-1.7,.073,1.08,m.rug,{radius:.025});
  for(const z of [-.40,2.56])box(upper,5.48,.008,.035,-1.7,.096,z,m.clothDark,{radius:.006,cast:false});
  contact(upper,5.45,1.85,-1.75,.046,-.58);
  contact(upper,1.65,2.0,.52,.088,.31);
  contact(upper,2.2,1.34,-1.58,.088,1.54);
  box(upper,4.99,.19,1.26,-1.75,.235,-.61,m.clothDark,{radius:.08});
  stitchedCushion(upper,5.08,.29,1.39,-1.75,.398,-.61,m.linen);
  stitchedCushion(upper,4.67,.88,.34,-1.75,.74,-1.17,m.linen,-.13);
  stitchedCushion(upper,.43,.70,1.51,-4.16,.56,-.56,m.linen);
  for(const x of [-3.32,-1.76,-.20]){
    stitchedCushion(upper,1.53,.22,1.11,x,.58,-.45,m.cream);
    stitchedCushion(upper,1.50,.65,.29,x,.91,-.9,m.cream,-.17);
  }
  for(const [x,tilt,roll,mat] of [[-3.63,-.23,-.22,m.linen],[-2.49,-.21,.16,m.cream],[-.65,-.25,-.17,m.clothDark]]){
    stitchedCushion(upper,.70,.65,.225,x,.92,-.61,mat,tilt,roll);
  }
  // The return turns the long sofa into the cream sectional visible in the cutaway.
  box(upper,1.32,.19,1.78,.52,.24,.31,m.clothDark,{radius:.08});
  stitchedCushion(upper,1.34,.26,1.79,.52,.43,.31,m.linen);
  stitchedCushion(upper,1.18,.22,1.57,.48,.60,.36,m.cream);
  stitchedCushion(upper,.37,.69,1.70,1.16,.58,.35,m.linen);
  stitchedCushion(upper,.62,.56,.23,.49,.94,-.49,m.cream,-.17,.09);
  const table=cylinder(upper,1.05,1.05,.073,-1.58,.51,1.54,m.walnut,72);
  table.scale.z=.80;
  for(const x of [-2.32,-.84])for(const z of [1.24,1.84])
    rod(upper,[x,.07,z],[x,.49,z],.023,m.dark);
  box(upper,.45,.037,.31,-1.85,.57,1.49,m.clothDark,{radius:.007});
  box(upper,.42,.028,.29,-1.85,.602,1.49,m.cream,{radius:.004});
  cylinder(upper,.09,.07,.17,-1.33,.635,1.54,m.ceramic,24);
  cylinder(upper,.052,.059,.14,-1.12,.62,1.5,m.gold,20);
  pick(upper,[5.2,1.3,1.63],[-1.75,.68,-.58],'sofa','inspect',[-2.8,3.35,2.8],[1.0,4.15,-.3]);
  pick(upper,[1.45,1.3,1.75],[.52,.68,.31],'sofa','inspect',[-2.8,3.35,2.8],[1.85,4.1,.35]);
  pick(upper,[2.1,.55,1.35],[-1.58,.3,1.54],'coffee-table','inspect',[2.4,3.35,2.7],[.6,3.89,1.43]);

  const lamp=[-4.34,.12,-1.75],end=[-2.37,2.28,-.45];
  cylinder(upper,.23,.26,.09,...lamp,m.dark,40);
  const curve=new T.CubicBezierCurve3(new T.Vector3(...lamp),new T.Vector3(-4.4,3.63,-1.75),new T.Vector3(-2.39,3.1,-.46),new T.Vector3(...end));
  const arm=new T.Mesh(new T.TubeGeometry(curve,48,.018,8,false),m.gold);upper.add(arm);
  const shade=new T.Mesh(new T.LatheGeometry([[.016,.26],[.11,.24],[.24,.17],[.31,.08],[.325,0],[.30,0],[.27,.07],[.08,.17]].map(([r,h])=>new T.Vector2(r,h)),48),m.metal);
  shade.position.set(...end);shade.castShadow=true;upper.add(shade);
  cylinder(upper,.30,.30,.012,end[0],end[1]+.01,end[2],m.light,40);
  pick(upper,[.74,.54,.74],[end[0],end[1]+.10,end[2]],'floor-lamp','action');
  const light=new T.SpotLight('#ffdab0',10,5.5,Math.PI*.32,.8,2);
  light.position.set(end[0],end[1]-.04,end[2]);light.target.position.set(-1.58,.2,1.54);upper.add(light,light.target);
  return light;
}

export function olive(group,x,z,h,kit){
  const {rod,cylinder,m}=kit;
  const vase=new T.Mesh(new T.LatheGeometry([[.23,0],[.32,.04],[.37,.19],[.38,.41],[.31,.57],[.28,.58],[.28,.53]].map(([r,y])=>new T.Vector2(r,y)),40),m.concrete);
  vase.position.set(x,.055,z);group.add(vase);
  cylinder(group,.28,.28,.016,x,.59,z,m.woodDark,28);
  const leafGeo=new T.BufferGeometry();
  const rim=[[0,0,0],[-.021,.025,.004],[-.035,.069,.009],[-.021,.108,.006],[0,.152,0],[.021,.108,.006],[.035,.069,.009],[.021,.025,.004]];
  const leafPositions=[],leafUV=[];
  for(let i=0;i<rim.length;i++)for(const p of [[0,.075,.022],rim[i],rim[(i+1)%rim.length]]){
    leafPositions.push(...p);leafUV.push(.5+p[0]/.07,p[1]/.152);
  }
  leafGeo.setAttribute('position',new T.Float32BufferAttribute(leafPositions,3));
  leafGeo.setAttribute('uv',new T.Float32BufferAttribute(leafUV,2));leafGeo.computeVertexNormals();
  const foliage=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({roughness:.83,side:T.DoubleSide}),1440);
  const dummy=new T.Object3D();let index=0;
  rod(group,[x,.57,z],[x+.035,h*.8,z],.034,m.walnut,9);
  for(let i=0;i<15;i++){
    const a=2.39996*i,r=.5+.24*Math.sin(i*1.22),by=.76+i*.058;
    const bx=x+Math.sin(a)*r,bz=z+Math.cos(a)*r,ey=h-.45+.4*Math.sin(i*2.7);
    rod(group,[x,by,z],[bx,ey,bz],.015,m.walnut,7);
    for(let k=0;k<8;k++){
      const t=a+k*1.77,tx=bx+.26*Math.cos(t),tz=bz+.26*Math.sin(t),ty=ey+.26;
      rod(group,[bx,ey,bz],[tx,ty,tz],.006,m.walnut,6);
      for(let j=0;j<12;j++){
        const f=j/12, angle=t+j*2.39;
        dummy.position.set(bx+(tx-bx)*f+.065*Math.sin(angle),ey+.28*f,bz+(tz-bz)*f+.065*Math.cos(angle));
        dummy.rotation.set(.72*Math.sin(angle),angle,.87*Math.cos(angle));
        dummy.scale.setScalar(.78+.18*Math.sin(i*1.7+j*.82));dummy.updateMatrix();
        foliage.setMatrixAt(index,dummy.matrix);
        foliage.setColorAt(index++,new T.Color().setHSL(.255+.015*Math.sin(angle),.34,.085+.045*(1+Math.cos(angle))));
      }
    }
  }
  group.add(foliage);
}
