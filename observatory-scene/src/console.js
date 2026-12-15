import * as T from 'three';
import {workshop} from './workshop.js';
export function consoleDesk(root,m,picks){
 const {box,cyl,mesh,tube,label,plate}=workshop(root),g=new T.Group();g.position.set(5.8,0,.7);g.rotation.y=-Math.PI/2;root.add(g);
 // Continuous rounded worktop and raked instrument plinth.
 const sh=new T.Shape();sh.moveTo(-1.7,-.5);sh.lineTo(1.7,-.5);sh.quadraticCurveTo(1.9,-.5,1.9,-.26);sh.lineTo(1.82,.4);sh.quadraticCurveTo(1.75,.65,1.5,.65);sh.lineTo(-1.5,.65);sh.quadraticCurveTo(-1.75,.65,-1.82,.4);sh.lineTo(-1.9,-.26);sh.quadraticCurveTo(-1.9,-.5,-1.7,-.5);
 const top=mesh(new T.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.02}),m.warm,[0,.87,0],g);top.rotation.x=Math.PI/2;
 for(const x of [-1.35,1.35]){box(.5,.8,.85,[x,.4,0],m.paint,g);for(let i=0;i<4;i++){box(.41,.14,.025,[x,.2+i*.16,.45],m.black,g);box(.13,.018,.03,[x,.24+i*.16,.47],m.edge,g);}}
 box(2.8,.14,.34,[0,.94,.13],m.paint,g);box(2.88,.045,.02,[0,1.01,.31],m.edge,g);
 for(let i=0;i<16;i++){const x=-1.24+i*.165;cyl(.023,.026,[x,1.025,.2],i%5===0?m.lime:m.black,g);tube([x,1.02,.06],[x,1.095,.035],.009,m.edge,g);}
 cyl(.1,.04,[1.15,1.04,.18],m.black,g);box(.29,.012,.17,[-.6,.915,.42],m.black,g);
 function screen(index){const c=document.createElement('canvas');c.width=1024;c.height=640;const x=c.getContext('2d');x.fillStyle='#0c131a';x.fillRect(0,0,1024,640);x.strokeStyle='#263a49';x.lineWidth=1;
  for(let i=1;i<20;i++){x.beginPath();x.moveTo(i*52,46);x.lineTo(i*52,600);x.stroke();}for(let i=1;i<12;i++){x.beginPath();x.moveTo(15,i*52);x.lineTo(1010,i*52);x.stroke();}
  for(let i=0;i<400;i++){const xx=(Math.sin(i*89.2)*.5+.5)*970+25,yy=(Math.sin(i*13.7+index)*.5+.5)*520+60;x.fillStyle=i%13===0?'#d9ddd9':'#82929b';x.fillRect(xx,yy,i%13===0?2:1,1);}
  if(index===0){const nebula=x.createRadialGradient(470,325,6,470,325,240);nebula.addColorStop(0,'#e0dbcf99');nebula.addColorStop(.15,'#a5acc56a');nebula.addColorStop(.5,'#786c9b2c');nebula.addColorStop(1,'#0c131a00');x.fillStyle=nebula;x.fillRect(100,50,760,520);x.save();x.translate(470,325);x.rotate(-.45);for(let j=90;j>0;j--){x.beginPath();x.strokeStyle=`rgba(181,189,208,${.03+(90-j)/2500})`;x.ellipse(0,0,j*3,j,0,0,7);x.stroke();}x.restore();}
  else{for(let r=1;r<5;r++){x.strokeStyle='#677b88';x.beginPath();x.arc(510,330,r*51,0,7);x.stroke();}x.strokeStyle='#a5af59';x.beginPath();x.moveTo(495,330);x.lineTo(525,330);x.moveTo(510,315);x.lineTo(510,345);x.stroke();}
  x.fillStyle='#c1c6b8';x.font='25px monospace';x.fillText(['OPTICAL ARRAY / O-02','TARGET ACQUISITION','DOME / TELEMETRY'][index],24,33);x.fillStyle='#b2ba62';x.font='20px monospace';x.fillText('RA 21h 03m  |  DEC +42°  |  TRACKING',25,610);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshBasicMaterial({map:t});}
 for(let i=0;i<3;i++){const x=(i-1)*1.12;box(1.08,.77,.065,[x,1.47,-.28],m.black,g);box(.065,.25,.1,[x,1.02,-.29],m.paint,g);box(.3,.025,.18,[x,.9,-.28],m.paint,g);mesh(new T.PlaneGeometry(1,.68),screen(i),[x,1.47,-.243],g);}
 // Upholstered seats, curved back shells, arm rests and castor bases.
 for(const z of [-.12,1.38]){const chair=new T.Group();chair.position.set(4.6,0,z);chair.rotation.y=-Math.PI/2;root.add(chair);cyl(.045,.5,[0,.27,0],m.edge,chair);box(.56,.13,.51,[0,.57,0],m.black,chair,.065);box(.54,.65,.1,[0,.94,.24],m.black,chair,.045);for(const x of [-.33,.33]){tube([x,.55,.15],[x,.79,.15],.022,m.paint,chair);box(.09,.055,.34,[x,.8,0],m.rubber,chair);}for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const end=[.36*Math.cos(a),.1,.36*Math.sin(a)];tube([0,.14,0],end,.022,m.paint,chair);const wheel=cyl(.045,.055,[end[0],.06,end[2]],m.rubber,chair,.045,12);wheel.rotation.z=Math.PI/2;}}
 const hit=box(3.2,1.8,1.2,[0,.9,0],new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),g);hit.userData.action='console';picks.push(hit);
}
