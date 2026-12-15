import * as T from 'three';

export const color = value => new T.Color(value);
export const v = (x, y, z) => new T.Vector3(x, y, z);
export const basic = (value, opacity = 1) => new T.MeshBasicMaterial({
  color: value, opacity, transparent: opacity < 1, depthWrite: opacity === 1,
});
export const metal = (value, roughness = .33) => new T.MeshStandardMaterial({
  color: value, roughness, metalness: .42,
});

export function glass(tint, alpha, edge = 1) {
  return new T.ShaderMaterial({
    uniforms: { tint: {value: color(tint)}, alpha: {value: alpha}, edge: {value: edge} },
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec3 p, n, local;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.);
        p = mv.xyz; local = position;
        n = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float alpha, edge;
      varying vec3 p, n, local;
      void main(){
        vec3 N = normalize(n);
        float f = pow(1. - abs(dot(N, normalize(-p))), 2.8);
        float stripe = pow(max(0., dot(N, normalize(vec3(-.72,.38,.32)))), 12.)
                     + .65 * pow(max(0., dot(N, normalize(vec3(.64,.36,.51)))), 21.);
        float sweep = exp(-pow((p.x + p.y * 1.5 + .8) * .8, 2.));
        vec3 c = tint * (.66 + .33 * sweep) + vec3(.34,.22,.59) * f * edge
                + vec3(.62,.52,.79) * stripe * (.34 + .55 * sweep) * edge;
        float facet = abs(normalize(n).y);
        float glint = exp(-pow((local.x + .7*local.z + 1.1)*2.1,2.))
                    + .65*exp(-pow((local.x - .58*local.z - 1.7)*3.1,2.));
        float facetLight = smoothstep(.7,1.,facet);
        c += vec3(.32,.23,.49) * (.17 + glint) * edge * smoothstep(.48,.65,alpha);
        gl_FragColor = vec4(c, clamp(alpha + (.19*f + .24*stripe) * edge + .045*facetLight,0.,.97));
        #include <colorspace_fragment>
      }`,
  });
}

function outline(w, d, r) {
  const shape = new T.Shape();
  const x = w / 2, z = d / 2;
  shape.moveTo(-x + r, -z);
  shape.lineTo(x - r, -z);
  shape.quadraticCurveTo(x, -z, x, -z + r);
  shape.lineTo(x, z - r);
  shape.quadraticCurveTo(x, z, x - r, z);
  shape.lineTo(-x + r, z);
  shape.quadraticCurveTo(-x, z, -x, z - r);
  shape.lineTo(-x, -z + r);
  shape.quadraticCurveTo(-x, -z, -x + r, -z);
  return shape;
}

export function plate(w, d, h, r, bevel, cap, side) {
  const geo = new T.ExtrudeGeometry(outline(w - 2*bevel, d - 2*bevel, r - bevel), {
    depth: h - 2*bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 3, curveSegments: 8, steps: 1,
  });
  geo.translate(0, 0, -(h - 2*bevel)/2);
  geo.rotateX(-Math.PI/2);
  return new T.Mesh(geo, [cap, side]);
}

export function curve(points) {
  return new T.CatmullRomCurve3(points.map(point => v(...point)));
}

export function tube(path, radius, material, segments = 36) {
  return new T.Mesh(new T.TubeGeometry(path, segments, radius, 6), material);
}

export function trace(points, radius, material) {
  const path = new T.CurvePath();
  points.slice(1).forEach((point, i) => path.add(new T.LineCurve3(v(...points[i]), v(...point))));
  return tube(path, radius, material, Math.max(12, points.length * 5));
}

export function arc(radius, start, end, thickness, material) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, thickness, 6, 74, end - start), material);
  mesh.rotation.set(Math.PI/2, 0, start);
  return mesh;
}

export function ribbon(path, width, tint, opacity) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= 88; i++) {
    const t = i / 88;
    const center = path.getPoint(t);
    const across = path.getTangent(t).cross(v(0,1,0)).normalize().multiplyScalar(width(t) / 2);
    positions.push(...center.clone().sub(across), ...center.clone().add(across));
    uvs.push(t, 0, t, 1);
    const n = 2*i;
    if (i < 88) indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  return new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: { tint: {value: color(tint)}, opacity: {value: opacity} },
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 st; uniform vec3 tint; uniform float opacity;
      void main(){
        float fade = smoothstep(0.,.19,st.x) * (1.-smoothstep(.81,1.,st.x));
        float rim = pow(abs(st.y*2.-1.),14.) + .42*pow(abs(cos(st.y*12.566)),28.);
        gl_FragColor=vec4(tint,fade*opacity*(.22+.78*rim));
        #include <colorspace_fragment>
      }`,
  }));
}

export function halo(tint, opacity, scale) {
  const mesh = new T.Mesh(new T.PlaneGeometry(scale,scale), new T.ShaderMaterial({
    uniforms: { tint: {value: color(tint)}, opacity: {value: opacity} },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 st; void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 st; uniform vec3 tint; uniform float opacity;
      void main(){
        float r=length(st-.5)*2.;
        gl_FragColor=vec4(tint,opacity*exp(-5.*r*r)*(1.-smoothstep(.65,1.,r)));
        #include <colorspace_fragment>
      }`,
  }));
  return mesh;
}


