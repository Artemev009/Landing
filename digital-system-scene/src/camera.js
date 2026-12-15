import * as T from 'three';
import { VIEWS } from './config.js';

// Fifth-order easing matches the city camera's stationary departure and arrival.
const ease = t => t*t*t*(t*(t*6-15)+10);
const { clamp, lerp } = T.MathUtils;

export function createCamera(camera, reduced) {
  const target = new T.Vector3();
  const orbit = new T.Spherical();
  let selected = 'overview', transition, aspect = 1.6;

  function destination(id) {
    const {target,orbit:[theta,phi,radius]} = VIEWS[id];
    const short = Math.atan2(Math.sin(theta-orbit.theta),Math.cos(theta-orbit.theta));
    return {
      point: new T.Vector3(...target),
      orbit: new T.Spherical(radius * Math.max(1,1.33/aspect),phi,orbit.theta+short),
    };
  }
  function apply() {
    camera.position.setFromSpherical(orbit).add(target);
    camera.lookAt(target);
  }
  function jump(id) {
    const end = destination(id);
    orbit.copy(end.orbit);
    target.copy(end.point);
    apply();
  }

  return {
    get selected() { return selected; },
    focus(id, instant = false) {
      selected = id;
      transition = null;
      if (instant || reduced()) { jump(id); return; }
      transition = { start: orbit.clone(), point: target.clone(), end: destination(id), elapsed: 0 };
    },
    resize(nextAspect) {
      const factor = Math.max(1,1.33/nextAspect)/Math.max(1,1.33/aspect);
      aspect = nextAspect;
      orbit.radius *= factor;
      if (transition) {
        transition.start.radius *= factor;
        transition.end.orbit.radius *= factor;
      }
      apply();
    },
    rotate(dx,dy) {
      transition = null;
      orbit.theta -= dx*.006;
      orbit.phi = clamp(orbit.phi-dy*.006,.25,1.91);
      apply();
    },
    zoom(factor) {
      transition = null;
      orbit.radius = clamp(orbit.radius * factor, 4.2, 42);
      apply();
    },
    update(dt) {
      if (!transition) return;
      const {start,point,end} = transition;
      const p = reduced() ? 1 : clamp((transition.elapsed += dt)/.92,0,1);
      const t = ease(p);
      target.lerpVectors(point,end.point,t);
      orbit.set(lerp(start.radius,end.orbit.radius,t),lerp(start.phi,end.orbit.phi,t),lerp(start.theta,end.orbit.theta,t));
      apply();
      if (p === 1) transition = null;
    },
  };
}
