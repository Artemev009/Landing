import * as T from 'three';
import {workshop} from './workshop.js';
export function interiorMaterials(m){
 const mat=(color,roughness=.7,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const fabric=mat('#43445e',.98),wood=mat('#736457',.76),paper=mat('#c4c0b3',.95);
 for(const [material,type] of [[fabric,'fabric'],[wood,'wood']]){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=type==='fabric'?'#adb0b8':'#aaa092';x.fillRect(0,0,256,256);
  for(let i=0;i<256;i++){x.strokeStyle=`rgba(32,28,30,${.06+(i%7)*.014})`;x.beginPath();x.moveTo(i,0);x.lineTo(type==='wood'?i+Math.sin(i)*3:i,256);x.stroke();if(type==='fabric'){x.beginPath();x.moveTo(0,i);x.lineTo(256,i);x.stroke();}}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(type==='fabric'?3:1.6,type==='fabric'?3:.8);material.bumpMap=t;material.bumpScale=type==='fabric'?.008:.004;material.roughnessMap=t;
 }
 const screens=[];
 for(let type=0;type<4;type++){
  const c=document.createElement('canvas');c.width=1024;c.height=576;const x=c.getContext('2d');x.fillStyle='#111a28';x.fillRect(0,0,1024,576);x.fillStyle='#b8c2ce';x.font='22px monospace';x.fillText(['SPECTROMETER  /  CALIBRATION','OBSERVATION LOG  /  PLATE ARCHIVE','OBSERVATORY  /  NIGHT SKY','IMAGE REDUCTION  /  SESSION 024'][type],28,38);x.strokeStyle='#324151';
  for(let i=0;i<12;i++){x.beginPath();x.moveTo(28,85+i*37);x.lineTo(990,85+i*37);x.stroke();}
  if(type===1){x.font='17px monospace';for(let i=0;i<10;i++){x.fillStyle=i%3?'#8f9eae':'#c3c6b3';x.fillText(`2026-12-${String(12-i).padStart(2,'0')}   NGC ${6820-i*37}    ${i%2?'HA / OIII':'L / R / G / B'}    180 s    VERIFIED`,38,103+i*40);}}
  else if(type===0){for(let j=0;j<3;j++){x.strokeStyle=['#b5bd81','#a5b7d1','#8a81b2'][j];x.beginPath();for(let i=0;i<920;i++){const y=365-j*80-Math.sin(i*.016+j)*23-110*Math.exp(-(((i-280-j*95)/20)**2));i?x.lineTo(i+45,y):x.moveTo(i+45,y);}x.stroke();}x.fillStyle='#c4c6b5';x.font='18px monospace';x.fillText('400 nm             550 nm             700 nm',80,520);}
  else{for(let i=0;i<360;i++){x.fillStyle=i%9?'#6c7f9a':'#d0d5d9';x.fillRect(40+((i*379)%940),75+((i*i*31)%435),i%9?1:3,i%9?1:3);}x.strokeStyle='#647594';for(let i=0;i<6;i++){x.beginPath();x.moveTo(220+i*70,220+(i%2)*56);x.lineTo(290+i*70,220+((i+1)%2)*56);x.stroke();}if(type===3){x.strokeStyle='#b0b97e';x.strokeRect(400,170,230,200);}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;screens.push(new T.MeshBasicMaterial({map:t}));
 }
 return {...m,fabric,wood,paper,screens,wall:mat('#414653',.87),floor:mat('#2e3442',.86),ceiling:mat('#343944',.9),trim:mat('#252533',.45,.25),muted:mat('#70758b'),ceramic:mat('#b9b8ba',.4),cork:mat('#6a5a52',.98),glass:new T.MeshStandardMaterial({color:'#45657e',metalness:.45,roughness:.22,side:T.DoubleSide}),light:new T.MeshBasicMaterial({color:'#d2d5e0'})};
}
export function furnishRoom(root,r,fixtures,m){
 const {box,cyl,tube,mesh,path,label}=workshop(root);
 const local=(x,z,rot=0)=>{const g=new T.Group();g.position.set(x,r.level,z);g.rotation.y=rot;root.add(g);return g;};
 function monitor(g,x,y,z,type=0,scale=1){box(.7*scale,.44*scale,.045,[x,y,z],m.black,g);box(.055,.2,.05,[x,y-.3,z-.01],m.edge,g);box(.28,.018,.18,[x,y-.39,z+.03],m.edge,g);mesh(new T.PlaneGeometry(.655*scale,.39*scale),m.screens[type],[x,y,z+.024],g);box(.028,.004,.004,[x+.28*scale,y-.205*scale,z+.026],m.lime,g);}
 function keyboard(g,x,z,y=.805){box(.47,.018,.17,[x,y,z],m.black,g);for(let row=0;row<4;row++)for(let col=0;col<13;col++)box(.026,.006,.026,[x-.205+col*.034,y+.012,z-.055+row*.036],m.muted,g);box(.07,.027,.1,[x+.36,y+.007,z],m.black,g);}
 function chair(x,z,rot=0){const g=local(x,z,rot);cyl(.035,.43,[0,.28,0],m.steel,g,.035,16);box(.5,.12,.48,[0,.5,0],m.fabric,g,.065);box(.48,.54,.11,[0,.81,.21],m.fabric,g,.065);for(const x of [-.3,.3]){tube([x,.49,.15],[x,.73,.15],.018,m.edge,g);box(.07,.04,.3,[x,.74,.03],m.black,g);}for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=.32*Math.cos(a),z=.32*Math.sin(a);tube([0,.12,0],[x,.08,z],.018,m.edge,g);const o=cyl(.04,.04,[x,.055,z],m.black,g,.04,10);o.rotation.z=Math.PI/2;}}
 function mug(g,x,z,y=.83){cyl(.037,.095,[x,y+.048,z],m.ceramic,g,.043,20);cyl(.033,.002,[x,y+.096,z],m.black,g,.033,20);mesh(new T.TorusGeometry(.026,.007,5,12),m.ceramic,[x+.048,y+.05,z],g);}
 function papers(g,x,z,y=.8){box(.23,.012,.3,[x,y,z],m.paper,g);for(let i=0;i<7;i++)box(.15,.001,.003,[x,y+.007,z-.09+i*.023],m.muted,g);box(.008,.008,.17,[x+.15,y+.007,z],m.edge,g);}
 function sofa(f){const g=local(f.x,f.z,f.rot||0),width=f.w;for(const x of [-width/2+.18,width/2-.18])for(const z of [-.28,.28])cyl(.025,.16,[x,.08,z],m.edge,g,.025,12);box(width,.24,f.d,[0,.27,0],m.trim,g,.08);box(width-.15,.57,.19,[0,.63,-f.d/2+.08],m.fabric,g,.095);for(const x of [-width/2+.08,width/2-.08])box(.17,.5,f.d,[x,.53,0],m.fabric,g,.075);const n=width>2.3?3:2,cw=(width-.4)/n;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*cw;box(cw-.025,.17,f.d-.23,[x,.48,.06],m.fabric,g,.07);box(cw-.035,.4,.14,[x,.78,-f.d/2+.2],m.fabric,g,.065);tube([x-cw/2+.06,.57,f.d/2-.09],[x+cw/2-.06,.57,f.d/2-.09],.004,m.muted,g);}const pillow=box(.34,.32,.13,[-width/2+.39,.72,-.03],m.muted,g,.08);pillow.rotation.z=.18;pillow.rotation.x=-.14;}
 function cabinet(f){const g=local(f.x,f.z);box(f.w,2.1,f.d,[0,1.08,0],m.trim,g);box(f.w-.06,.08,f.d+.03,[0,2.17,0],m.wood,g);for(const s of [-1,1]){box(f.w/2-.025,1.98,.035,[s*f.w/4,1.1,f.d/2+.012],m.wall,g);tube([s*.08,1.03,f.d/2+.045],[s*.08,1.28,f.d/2+.045],.009,m.edge,g);}box(f.w-.2,.09,.015,[0,1.83,f.d/2+.035],m.paper,g);}
 function shelf(f){const g=local(f.x,f.z,f.x<r.center?Math.PI/2:-Math.PI/2),width=f.d;box(width,2.15,.04,[0,1.1,-.23],m.trim,g);for(const x of [-width/2,width/2])box(.045,2.2,.48,[x,1.1,0],m.edge,g);for(let j=0;j<5;j++){const y=.12+j*.45;box(width,.035,.48,[0,y,0],m.wood,g);for(let i=0;i<Math.floor(width/.26)-1;i++){const x=-width/2+.2+i*.27;if(j===0||j===3){box(.23,.28,.35,[x,y+.16,0],i%3?m.wall:m.muted,g);box(.14,.07,.008,[x,y+.17,.18],m.paper,g);box(.045,.018,.015,[x,y+.09,.19],m.black,g);}else{box(.065,.28+(i%3)*.035,.25,[x,y+.17,0],i%3?m.wall:m.wood,g);box(.07,.005,.22,[x,y+.18,.02],m.paper,g);}}}}
 function table(g,width,depth,y=.78,material=m.wood){box(width,.055,depth,[0,y,0],material,g);for(const x of [-width/2+.12,width/2-.12])for(const z of [-depth/2+.12,depth/2-.12])box(.045,y-.03,.045,[x,(y-.03)/2,z],m.edge,g);tube([-width/2+.12,.18,-depth/2+.12],[width/2-.12,.18,-depth/2+.12],.02,m.edge,g);}
 function desk(f){const g=local(f.x,f.z);table(g,f.w,f.d);monitor(g,-.4,1.23,-.2,r.id==='archive'?1:3);if(r.id!=='archive')monitor(g,.42,1.23,-.2,2);keyboard(g,-.2,.15);papers(g,f.w/2-.27,.13);mug(g,-f.w/2+.22,.15);box(.38,.57,.58,[-f.w/2+.25,.32,0],m.trim,g);for(let j=0;j<3;j++){box(.34,.16,.03,[-f.w/2+.25,.16+j*.18,f.d/2],m.wall,g);box(.1,.012,.025,[-f.w/2+.25,.2+j*.18,f.d/2+.02],m.edge,g);}path([[-.4,.84,-.23],[-.4,.68,-.38],[-.65,.3,-.38],[-f.w/2+.3,.1,-.25]],.008,m.black,g);chair(f.x,f.z+.95);}
 function optics(f){const g=local(f.x,f.z);table(g,f.w,f.d,.85,m.edge);box(f.w-.08,.075,f.d-.08,[0,.91,0],m.black,g);for(let i=0;i<12;i++)for(let j=0;j<16;j++)cyl(.009,.002,[-f.w/2+.15+i*.17,.95,-f.d/2+.15+j*.17],m.edge,g,.009,6);for(let i=0;i<7;i++){const x=-.65+(i%3)*.53,z=-1.05+i*.34;box(.24,.025,.18,[x,.963,z],m.edge,g);cyl(.022,.24,[x,1.08,z],m.steel,g,.022,12);mesh(new T.TorusGeometry(.092,.018,6,20),m.black,[x,1.25,z],g);mesh(new T.CircleGeometry(.078,24),m.glass,[x,1.25,z+.005],g);box(.026,.025,.08,[x+.11,1.25,z],m.edge,g);}box(.32,.23,.5,[.3,1.08,-1.03],m.paint,g);box(.16,.11,.015,[.3,1.1,-.77],m.black,g);path([[.3,1,-1.02],[.7,1,-.8],[.8,1,.4],[.2,1,.95]],.009,m.black,g);label('OPTICS / CALIBRATION',.75,.09,[0,.85,f.d/2+.012],'#acb8cc',g);}
 function bench(f){const g=local(f.x,f.z);table(g,f.w,f.d,.88,m.warm);for(let j=0;j<3;j++){const z=-1.2+j*1.1;box(.44,.27,.54,[0,1.045,z],m.wall,g);box(.28,.15,.008,[-.045,1.05,z+.276],m.black,g);mesh(new T.PlaneGeometry(.24,.115),m.screens[0],[-.045,1.05,z+.282],g);for(const x of [.13,.18]){const k=cyl(.022,.025,[x,1.03,z+.29],m.edge,g,.022,10);k.rotation.x=Math.PI/2;}box(.68,.65,.82,[0,.37,z],m.trim,g);for(let i=0;i<3;i++){box(.6,.18,.018,[0,.2+i*.2,z+.42],m.wall,g);box(.16,.012,.02,[0,.24+i*.2,z+.44],m.edge,g);}}}
 for(const f of fixtures){
  if(f.kind==='sofa')sofa(f);if(f.kind==='cabinet')cabinet(f);if(f.kind==='shelf')shelf(f);if(f.kind==='desk')desk(f);if(f.kind==='optics')optics(f);if(f.kind==='bench')bench(f);
  if(f.kind==='armchair')sofa({...f,w:.85,d:.85});
  if(f.kind==='coffee'){const g=local(f.x,f.z);table(g,f.w,f.d,.38);papers(g,-.2,0,.418);mug(g,.45,0,.411);}
  if(f.kind==='meeting'){const g=local(f.x,f.z);table(g,f.w,f.d,.75);papers(g,-.2,0,.79);mug(g,.35,.2,.78);for(const s of [-1,1])chair(f.x+s*(f.w/2+.55),f.z,s>0?Math.PI/2:-Math.PI/2);}
  if(f.kind==='kitchen'){const g=local(f.x,f.z,-Math.PI/2);box(f.d,.85,.62,[0,.425,0],m.trim,g);box(f.d+.04,.05,.67,[0,.88,0],m.warm,g);for(let i=0;i<4;i++){const x=-f.d/2+.36+i*.69;box(.65,.72,.03,[x,.44,.327],m.wall,g);box(.17,.015,.025,[x,.72,.35],m.edge,g);}box(.34,.34,.33,[-.45,1.08,-.03],m.black,g);box(.24,.16,.025,[-.45,1.1,.15],m.steel,g);box(.25,.025,.2,[-.45,.927,.16],m.edge,g);mug(g,-.45,.16,.94);mug(g,.2,.12,.91);box(.04,.4,.37,[.88,1.13,-.04],m.wood,g);}
  if(f.kind==='rack'){const g=local(f.x,f.z);box(f.w,2.05,f.d,[0,1.025,0],m.trim,g);for(let j=0;j<9;j++){box(f.w-.06,.18,.025,[0,.15+j*.21,f.d/2],m.black,g);for(let i=0;i<7;i++)box(.045,.008,.005,[-.19+i*.045,.17+j*.21,f.d/2+.015],m.edge,g);box(.012,.012,.008,[.23,.17+j*.21,f.d/2+.017],j%3?m.muted:m.lime,g);}}
 }
 const back=r.zBack+.12,mid=r.center;
 for(const x of [mid-1.6,mid+1.6]){box(.18,.09,.025,[x,r.level+.28,back+.015],m.ceramic);for(const dx of [-.045,.045])box(.013,.025,.004,[x+dx,r.level+.28,back+.031],m.black);}
 const clock=local(mid,back+.04),face=cyl(.23,.035,[0,2.25,0],m.ceramic,clock,.23,32);face.rotation.x=Math.PI/2;for(let i=0;i<12;i++){const a=i*Math.PI/6;box(.016,.036,.007,[.18*Math.sin(a),2.25+.18*Math.cos(a),.024],m.trim,clock);}tube([0,2.25,.027],[.09,2.31,.027],.007,m.trim,clock);tube([0,2.25,.028],[-.04,2.4,.028],.005,m.trim,clock);
 const board=local(mid+1.5,back+.025);box(1.45,.8,.025,[0,1.62,0],m.cork,board);for(let i=0;i<4;i++){box(.25,.32,.006,[-.5+i*.32,1.62+(i%2)*.07,.02],m.paper,board);for(let j=0;j<5;j++)box(.18,.006,.001,[-.5+i*.32,1.7-j*.042+(i%2)*.07,.025],m.muted,board);}
 for(const side of [-1,1]){const g=local(mid+side*(r.width/2-.1),r.zFront-5.3,side===-1?Math.PI/2:-Math.PI/2);box(1.45,.35,.025,[0,2.35,0],m.trim,g);for(let i=0;i<10;i++)box(1.3,.012,.014,[0,2.22+i*.027,.02],m.edge,g);}
 const display=local(mid+(r.id==='lounge'?-1.85:-2.2),back+.05);
 box(r.id==='lounge'?1.85:1.3,.86,.065,[0,1.7,0],m.black,display);mesh(new T.PlaneGeometry(r.id==='lounge'?1.77:1.22,.78),m.screens[r.id==='lab'?0:r.id==='archive'?1:2],[0,1.7,.035],display);
 if(r.id==='lounge'){
  box(2.15,.42,.4,[mid-1.85,r.level+.28,back+.22],m.wood);for(const x of [mid-2.85,mid-.85])box(.04,.12,.3,[x,r.level+.06,back+.22],m.trim);
  box(3.35,.012,3.8,[mid-1.65,r.level+.009,r.zFront-7.2],m.fabric);
 }
}



