import * as T from 'three';
import {basic, halo, arc} from './geometry.js';

export function crystal() {
  return new T.ShaderMaterial({
    uniforms: {power:{value:0}, time:{value:0}},
    vertexShader: `
      varying vec3 normalView, eye;
      void main(){
        normalView=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 normalView, eye;
      uniform float power,time;
      void main(){
        vec3 n=normalize(normalView);
        float facing=max(0.,dot(n,normalize(eye)));
        float r=sqrt(max(0.,1.-facing*facing));
        float angle=atan(n.y,n.x);
        float t=time*.52;
        vec3 c=mix(vec3(.035,.006,.15),vec3(.14,.017,.61),facing);
        for(int i=1;i<=5;i++){
          float k=float(i);
          float spiral=sin(angle*3.+t*k+r*7.+k)*.08+sin(angle*5.-t+k)*.04;
          float d=abs(r-.14*k-.07-spiral);
          c+=vec3(.18,.10,.48)*(.009/(d+.006));
        }
        c+=vec3(1.,.79,1.)*(.024+.016*power)/(.011+r*r);
        c+=vec3(.64,.45,1.)*pow(1.-facing,2.);
        c+=vec3(.85,.76,1.)*pow(max(0.,dot(n,normalize(vec3(-.44,.68,.56)))),48.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
}

export function optics(scene, orb, ambient) {
  function flare(object,size,strength,tint){
    const glow=halo(tint,strength,size);
    glow.material.depthTest=object!==orb;
    glow.renderOrder=10;
    scene.add(glow);
    return camera=>{
      glow.position.copy(object.position);
      glow.quaternion.copy(camera.quaternion);
    };
  }
  const flares=[flare(orb,3.8,.19,0x9040ff),flare(orb,1.1,.22,0xffcbff)];
  for(const {particle} of ambient) flares.push(flare(particle,.54,.75,0xd4ff79));
  const light=new T.PointLight(0x9955ff,4,4);
  light.position.copy(orb.position);
  scene.add(light);
  const rotor=new T.Group();
  scene.add(rotor);
  rotor.position.set(0,.27,.44);
  for(let i=0;i<3;i++){
    const start=i*Math.PI*2/3;
    rotor.add(arc(.93,start,start+1.63,.016,basic(0xf4ddff)));
  }
  const dust=[];
  for(let i=0;i<530;i++){
    const a=i*2.39996;
    const r=.62+.65*((i*73)%211)/211;
    dust.push(r*Math.sin(a),.04+.48*Math.pow((i*37%167)/167,3),r*Math.cos(a));
  }
  const particles=new T.BufferGeometry();
  particles.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  rotor.add(new T.Points(particles,new T.PointsMaterial({
    size:.014,color:0xe6ccff,transparent:true,opacity:.76,depthWrite:false
  })));
  const ticks=new T.InstancedMesh(new T.BoxGeometry(.012,.012,.075),basic(0xd3beff,.75),120);
  const transform=new T.Object3D();
  for(let i=0;i<120;i++){
    const a=i*Math.PI/60;
    transform.rotation.y=a;
    transform.position.set(1.31*Math.sin(a),.16,.44+1.31*Math.cos(a));
    transform.scale.z=i%5===0?1.55:.5;
    transform.updateMatrix();
    ticks.setMatrixAt(i,transform.matrix);
  }
  scene.add(ticks);
  const trail=new T.InstancedMesh(new T.SphereGeometry(1,8,6),basic(0xdcff91),48);
  trail.frustumCulled=false;
  scene.add(trail);
  return (camera,time,path,fraction,reduced)=>{
    for(const follow of flares) follow(camera);
    rotor.rotation.y=time*.27;
    orb.material.uniforms.time.value=time;
    light.intensity=3+orb.material.uniforms.power.value*4;
    trail.visible=!!path&&!reduced;
    if(!trail.visible) return;
    const length=path.getLength();
    for(let i=0;i<trail.count;i++){
      path.getPointAt(Math.max(0,fraction-i*.023/length),transform.position);
      transform.scale.setScalar(.046*(1-i/trail.count));
      transform.updateMatrix();
      trail.setMatrixAt(i,transform.matrix);
    }
    trail.instanceMatrix.needsUpdate=true;
  };
}

export function deckFinish(edge) {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 pos,N,V;
      void main(){
        pos=position;
        N=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        V=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 pos,N,V;
      float shine(float x){return exp(-abs(x)*6.);}
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        float f=1.-abs(dot(n,v));
        float x=pos.x+.31*pos.z+.9*v.x;
        float flash=shine(x+2.7)+shine(x-.22)+shine(x-3.54);
        float wash=shine((x+1.8)*.21)+shine((x-2.8)*.25);
        vec2 q=abs(pos.xz)-vec2(3.24,1.865);
        float dist=.46-length(max(q,0.))-min(max(q.x,q.y),0.);
        vec3 c;
        float alpha;
        #ifdef EDGE
          float rim=smoothstep(.04,.095,abs(pos.y));
          c=vec3(.044,.018,.12)+vec3(.42,.24,.89)*(.27*wash+.2*f+flash);
          c+=vec3(.66,.51,1.)*rim*(.48+flash);
          alpha=.83;
        #else
          c=vec3(.013,.012,.031)+vec3(.082,.069,.135)*wash;
          c+=vec3(.19,.084,.44)*exp(-dist*10.);
          c+=vec3(.29,.18,.52)*shine((dist-.19)*22.);
          c+=vec3(.16,.095,.35)*exp(-dot(pos.xz,pos.xz)*.71);
          alpha=.53+.13*f;
        #endif
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`,
    defines:edge?{EDGE:1}:{}
  });
}

