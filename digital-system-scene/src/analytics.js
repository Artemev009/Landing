import * as T from 'three';
import { LEVEL } from './config.js';
import { arc, basic, curve, metal, plate, trace, tube } from './geometry.js';

const y = LEVEL.analytics;

function landscape(parent,depth,tint,amplitude,phase) {
  const count = 64;
  const vertices = [], indices = [], crest = [];
  for (let i=0;i<=count;i++) {
    const t = i/count;
    const x = -3.32+4.25*t;
    const z = depth+.28*Math.sin(t*7.7+phase)*Math.sin(t*Math.PI);
    const h = Math.pow(Math.sin(t*Math.PI),.8)*(.51+.49*Math.sin(t*9.3+phase))*amplitude;
    vertices.push(x,y+.105,z+.64*Math.sin(t*Math.PI),x,y+.11+h,z);
    crest.push([x,y+.116+h,z]);
    if (i<count) indices.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{base:{value:new T.Color(tint)}},
    vertexShader:`
      varying float height;
      void main(){
        height=position.y-${y+.1};
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float height;
      uniform vec3 base;
      void main(){
        float line=pow(abs(cos(height*70.)),14.);
        gl_FragColor=vec4(base+vec3(.35,.25,.5)*(height+line*.22),.2+height+.18*line);
        #include <colorspace_fragment>
      }`
  });
  mat.side = T.DoubleSide;
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo,mat);
  mesh.renderOrder = 4;
  parent.add(mesh);
  const line = tube(curve(crest),.009,basic(0xad82f2,.79),64);
  line.renderOrder = 5;
  parent.add(line);
}

export function createAnalytics(parent,pick,module,place,sphere) {
  const grid = basic(0xa28eba,.22);
  const lime = basic(0xd0ef86);
  const violet = basic(0xb394ed);
  const barMat = metal(0x9b69e6,.28);
  landscape(parent,-.65,0x7142b2,.39,1.4);
  landscape(parent,.22,0x8550d4,.57,-2.2);
  for (const [i,z] of [-.79,.02,.83,1.64].entries()) {
    parent.add(trace([[-3.26,y+.1,z],[.63,y+.1,z]],.006,grid));
    if (i<3) place(parent,sphere(.039,lime),-3.13+i*.23,y+.134,-1.59);
  }
  for (let i=0;i<3;i++) {
    place(parent,plate(.29,.06,.026,.027,.009,i===1?lime:violet,violet),-.48+i*.34,y+.121,1.71);
  }
  pick(module(parent,2.38,1.99,.125,1.93,y+.165,-.64),'graph');
  for (let i=0;i<4;i++) {
    const z = -.16-i*.37;
    parent.add(trace([[.93,y+.231,z],[2.93,y+.231,z]],.005,grid));
  }
  const bars = Array.from({length:7},(_,i)=>
    pick(place(parent,plate(.179,1,.038,.039,.014,barMat,violet),1.08+i*.28,y+.254,.13),'graph'));
  const peak = basic(0xffbf89);
  const lineGeo = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(21),3);
  positions.setUsage(T.DynamicDrawUsage);
  lineGeo.setAttribute('position',positions);
  const line = new T.Line(lineGeo,lime);
  line.frustumCulled = false;
  parent.add(line);
  const dots = bars.map(()=>place(parent,sphere(.027,lime)));

  pick(module(parent,1.24,.62,.12,1.45,y+.161,1.03),'analytics');
  place(parent,plate(.86,.06,.029,.026,.01,violet,violet),1.45,y+.234,1.03);
  const slider = place(parent,new T.Mesh(new T.CylinderGeometry(.113,.124,.065,24),barMat),1.5,y+.264,1.03);
  pick(slider,'analytics');
  pick(module(parent,.78,.62,.12,2.66,y+.163,1.03),'analytics');
  place(parent,arc(.209,0,Math.PI*2,.021,violet),2.66,y+.243,1.03);
  const indicator = place(parent,arc(.209,.1,4.59,.024,basic(0x806a9c)),2.66,y+.247,1.03);
  const data = [.17,.25,.33,.31,.48,.56,.67];
  const baseline = [...data];
  let previousResult;
  let reveal = 0;

  return {
    update(result,dt,reduced) {
      if (previousResult !== result) {
        reveal = 0;
        previousResult = result;
      }
      reveal += dt;
      const target = result?.values ?? baseline;
      const weight = reduced ? 1 : 1 - Math.exp(-dt*8);
      for (const [i,bar] of bars.entries()) {
        const ready = !result || reduced || reveal >= i*.057;
        const anomaly = ready && result?.scenario === 'anomaly' && target[i]>.7;
        bar.material[0] = anomaly ? peak : barMat;
        bar.material[1] = anomaly ? peak : violet;
        dots[i].material = anomaly ? peak : lime;
        if (ready) data[i] = T.MathUtils.lerp(data[i],target[i],weight);
        const length = .15+data[i]*.95;
        bar.scale.z = length;
        bar.position.z = .13-length/2;
        const z = .08-length-.19;
        dots[i].position.set(bar.position.x,y+.297,z);
        positions.setXYZ(i,bar.position.x,y+.297,z);
      }
      positions.needsUpdate = true;
      slider.position.x = T.MathUtils.lerp(slider.position.x,result ? 1.12+result.score*.007 : 1.5,weight);
      indicator.material.color.setHex(result ? (result.scenario==='anomaly'?0xeac09b:0xd9fb93) : 0x806a9c);
    }
  };
}


