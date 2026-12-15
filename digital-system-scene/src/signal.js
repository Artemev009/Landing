import * as T from 'three';
import {arc, basic} from './geometry.js';

// The same position drives the moving light and the head of the signal.
export function signalLighting(scene, orb, pulse) {
  const bounce = new T.PointLight(0xd0ff79,0,1.4);
  scene.add(bounce);
  const field = new T.Group();
  scene.add(field);
  field.position.copy(orb.position);
  const filament = basic(0xe4dbff,.7);
  const tracks = [];
  for (const tilt of [-.54,.54]) {
    const track = new T.Group();
    track.rotation.z = tilt;
    field.add(track);
    const orbit = new T.Group();
    track.add(orbit);
    orbit.add(arc(.78,0,4.35,.007,filament));
    const bead = new T.Mesh(new T.SphereGeometry(.035,16,10),basic(0xe0ff94));
    bead.position.x = .78;
    orbit.add(bead);
    tracks.push(orbit);
  }
  const rings = [0,1].map(()=>{
    const ring = arc(1,0,Math.PI*2,.011,basic(0xe2ceff,.8));
    ring.position.set(orb.position.x,.32,orb.position.z);
    ring.renderOrder=7;
    scene.add(ring);
    return ring;
  });

  return (stage, reduced)=>{
    const incoming = stage >= -1 && stage < 0;
    const outgoing = stage >= 0 && stage < 1;
    const charge = incoming ? T.MathUtils.smoothstep(stage,-.93,-.02)
      : outgoing ? 1-T.MathUtils.smoothstep(stage,0,.49) : 0;
    bounce.position.copy(pulse.position);
    bounce.position.y += .16;
    bounce.intensity = pulse.visible ? .24 : 0;
    field.visible = charge > 0 && !reduced;
    filament.opacity = .82*charge;
    field.scale.setScalar(.68+.32*charge);
    tracks[0].rotation.y = stage*6;
    tracks[1].rotation.y = -stage*6+Math.PI;
    for (const [i,ring] of rings.entries()) {
      const t = (stage+.06-i*.12)*2;
      ring.visible = !reduced && t>0 && t<1;
      if (!ring.visible) continue;
      ring.scale.setScalar(.59+1.23*(1-(1-t)**2));
      ring.material.opacity = .95*(1-t);
      ring.position.y = .32-.15*t;
    }
    return charge;
  };
}

export function contactShadow(width,depth) {
  const size = new T.Vector2(width,depth);
  const material = new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{size:{value:size}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform vec2 size;
      void main(){
        vec2 q=abs(coord)-size*.5+.17;
        float d=length(max(q,0.))-.17;
        gl_FragColor=vec4(.013,.006,.035,.68*(1.-smoothstep(-.06,.17,d)));
      }`
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(width+.36,depth+.36),material);
  mesh.rotation.x=-Math.PI/2;
  mesh.renderOrder=4;
  return mesh;
}
