import { signalLighting, contactShadow } from './signal.js';
import { crystal, optics, deckFinish } from './optics.js';
import * as T from 'three';
import { LEVEL, DECK } from './config.js';
import { arc, basic, curve, glass, halo, metal, plate, ribbon, trace, tube, v } from './geometry.js';
import { createAnalytics } from './analytics.js';

const violet = 0xa581ef;
const lime = 0xd7fa91;
const fine = basic(0xc5acff,.42);
const ring = basic(0x9b6fec,.34);
const icon = basic(0xe4dbff);
const socket = metal(0x352a47);
const moduleTop = metal(0x231e35);
const bevel = metal(0x76688c,.47);
const full = Math.PI * 2;

function place(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}

function sphere(radius, material) {
  return new T.Mesh(new T.SphereGeometry(radius,48,32),material);
}

function module(parent,w,d,h,x,y,z) {
  const floor = Object.values(LEVEL).find(level=>Math.abs(y-h/2-level-.1)<.04);
  if (floor !== undefined) place(parent,contactShadow(w,d),x,floor+.098,z+.026);
  return place(parent,plate(w,d,h,.18,.045,moduleTop,bevel),x,y,z);
}

function deck(parent,y) {
  const {width:w,depth:d,thickness:h,radius:r} = DECK;
  const edge = deckFinish(true);
  const surface = deckFinish(false);
  const mesh = place(parent,plate(w,d,h,r,.065,surface,edge),0,y);
  mesh.renderOrder = 2;
  mesh.userData.deck = true;
  const lip = place(parent,plate(w-.025,d-.025,.022,r,.009,basic(0x000000,0),basic(0xe4d6ff,.86)),0,y+h/2-.022);
  lip.renderOrder = 3;
  return mesh;
}

function feet(parent) {
  for (const x of [-3.23,3.23]) {
    const z = x > 0 ? -1.22 : -1.64;
    const path = curve([[x*.91,-1.58,z],[x,-1.43,z],[x,1.79,z],[x*.92,1.99,z]]);
    for (const [offset, radius, material] of [[0,.078,bevel],[.043,.022,basic(0xae8df3,.61)]]) {
      const rail = tube(path,radius,material,40);
      place(parent,rail,0,0,offset);
    }
    for (const y of [-1.52,0,1.91]) {
      place(parent,new T.Mesh(new T.CylinderGeometry(.151,.151,.09,18),socket),x,y,z);
    }
  }
}

function glyph(parent,x,y,z,kind) {
  const paths = {
    play: [[[-.12,-.16],[.17,0],[-.12,.16],[-.12,-.16]]],
    stack: [[[-.20,0],[0,-.13],[.20,0],[0,.13],[-.20,0]],[[-.17,.09],[0,.2],[.17,.09]]],
    branch: [[[0,-.15],[0,-.03],[-.15,.12]],[[0,-.03],[.15,.12]]],
    check: [[[-.16,0],[-.05,.11],[.17,-.12]]],
    diamond: [[[-.12,0],[0,-.095],[.12,0],[0,.095],[-.12,0]]],
  };
  for (const points of paths[kind]) parent.add(trace(points.map(([a,b])=>[x+a,y,z+b]),.014,icon));
  if (kind === 'branch') {
    for (const [a,b] of [[0,-.15],[-.15,.12],[.15,.12]]) place(parent,sphere(.032,icon),x+a,y,z+b);
  }
}

function actions(parent,pick) {
  const y = LEVEL.actions;
  pick(deck(parent,y),'actions');
  const lamps = [];
  const nodes = [[-2.56,.84],[-.88,.84],[.77,.84],[2.43,.84],[1.28,1.72],[2.3,1.72]];
  const kinds = ['play','stack','branch','check','diamond','diamond'];
  nodes.forEach(([x,z],i)=>{
    const compact = i >= 4;
    pick(module(parent,compact?.59:1.04,compact?.43:.69,.14,x,y+.18,z),i===0?'trigger':'actions');
    glyph(parent,x,y+.257,z,kinds[i]);
    lamps.push(place(parent,sphere(.042,basic(0x8c7c9f)),x-.29*(compact?.52:1),y+.263,z-.17*(compact?.53:1)));
  });
  parent.add(trace([[-2.56,y+.106,.84],[2.43,y+.106,.84]],.014,basic(0x9cb15e)));
  parent.add(tube(curve([[.77,y+.109,.84],[.79,y+.109,1.5],[1.28,y+.109,1.72],[2.3,y+.109,1.72]]),.016,basic(0x93a45e)));
  for (const x of [-1.7,-.06,1.61]) place(parent,sphere(.043,basic(lime)),x,y+.12,.84);
  const start = paths => paths.map(([x,z]) => [x,y+.27,z]);
  const main = start(nodes.slice(0,4));
  const branch = start([nodes[2],[.83,1.45],nodes[4],nodes[5],[2.67,1.46],nodes[3]]);
  return {lamps, main, branch};
}

function processing(parent,pick) {
  pick(deck(parent,0),'core');
  const center = [0,.16,.44];
  for (const [r,w] of [[1.14,.017],[1.35,.007],[1.58,.013],[1.82,.007]]) {
    place(parent,arc(r,0,full,w,r===1.14?fine:ring),...center);
  }
  place(parent,arc(1.58,3.6,4.52,.022,basic(violet,.8)),0,.17,.44);
  for (const a of [.70,2.52,4.22,5.44]) {
    place(parent,sphere(.043,basic(lime)),1.64*Math.cos(a),.18, .44+1.64*Math.sin(a));
  }
  const chamber = glass(0x8255ce,.39,1.07);
  const dome = new T.Mesh(new T.SphereGeometry(1.03,48,20),chamber);
  dome.scale.y = .14;
  dome.renderOrder = 4;
  pick(place(parent,dome,0,.28,.44),'core');
  const plinth = new T.Mesh(new T.CylinderGeometry(.93,.99,.14,60),bevel);
  pick(place(parent,plinth,0,.178,.44),'core');
  const orb = pick(place(parent,sphere(.535,crystal()),0,.685,.44),'core');
  const glow = place(parent,halo(0xae65ff,.42,2.28),0,.193,.44);
  glow.rotation.x = -Math.PI/2;
  glow.renderOrder = 5;

  pick(module(parent,1.15,.87,.27,-2.27,.254,.92),'compute');
  for (let i=0;i<5;i++) {
    pick(place(parent,plate(.88,.082,.062,.032,.016,bevel,fine),-2.27,.417,.62+.149*i),'compute');
  }
  const compute = [];
  for (let i=0;i<3;i++) {
    compute.push(place(parent,new T.Mesh(new T.BoxGeometry(.035,.095,.014),basic(0x9cb15e)),-2.4+i*.13,.258,1.36));
  }
  const memory = [];
  for (let i=0;i<3;i++) {
    const tile = module(parent,.84,.68,.095,2.43,.151+.122*i,-.98);
    pick(tile,'memory');
    memory.push(place(parent,sphere(.03,basic(violet)),2.18,.207+.122*i,-.697));
  }

  pick(place(parent,new T.Mesh(new T.CylinderGeometry(.45,.47,.13,48),socket),2.16,.19,1.31),'rate');
  place(parent,arc(.312,0,full,.031,fine),2.16,.27,1.31);
  const rate = place(parent,arc(.312,.25,6.42,.031,basic(lime)),2.16,.273,1.31);
  place(parent,arc(.163,0,full,.011,icon),2.16,.267,1.31);
  return {orb,glow,compute,memory,rate};
}

export function makeWorld(scene) {
  const picks = [];
  const pick = (mesh,id) => {
    mesh.userData.view = id;
    picks.push(mesh);
    return mesh;
  };
  scene.add(new T.HemisphereLight(0xdfd7f0,0x453359,1.64));
  for (const [xyz,tint,intensity] of [[[-5,7,5],0xe8d8ff,1.65],[[3,3,-4],0xbe93ff,.53],[[1,-3,3],0x8c56eb,.68]]) {
    place(scene,new T.DirectionalLight(tint,intensity),...xyz);
  }
  const ground = place(scene,halo(0x8251e0,.51,9),0,-2.52,1.42);
  ground.rotation.x = -Math.PI/2;
  ground.scale.y = .48;
  feet(scene);
  const lower = actions(scene,pick);
  const middle = processing(scene,pick);
  pick(deck(scene,LEVEL.analytics),'analytics');
  const top = createAnalytics(scene,pick,module,place,sphere);

  const ambient = [];
  for (let i=0;i<3;i++) {
    const path = curve([[-14,.16,-3],[-8,.35+i*.11,-1],[-5.7,.34+i*.52,.24],[-3.4,.52+i*.09,.51],
      [-1,.21+i*.09,.62],[1.6,.24+i*.04,.17],[4.3,.3+i*.14,.66],[6.5,-.32+i*.34,1.8],[9,.5+i*.41,2.4],[15,.1,3]]);
    const mesh = ribbon(path,t=>.16+.44*Math.pow(Math.abs(t-.5)*2,.9),i===1?0xe1ccff:violet,i===1?.88:.58);
    mesh.renderOrder = 6;
    scene.add(mesh);
    ambient.push({path, particle: place(scene,sphere(.045,basic(lime)))});
  }

  const a = LEVEL.actions, u = LEVEL.analytics;
  const compute = [-2.27,.47,.92], core = [0,.74,.44], start = lower.main.at(-1);
  const lift = [start,[3.51,a+.28,.97],[3.93,-1.12,1.12],[3.84,.46,1.12],[.7,.46,2.11],[-1.95,.49,1.97],compute];
  const direct = [compute,[-1.45,.49,.73],[-.56,.67,.40],core];
  const memory = [compute,[-1.52,.51,-1.10],[.5,.51,-1.59],[2.43,.51,-.98],[1.8,.53,-.42],core];
  const output = [core,[.81,.69,-.43],[3.48,.67,-1.12],[3.96,1.08,-1.12],[3.64,u+.22,-1.12],[2.42,u+.36,-.9]];
  const routes = {
    stream: [lower.main,lift,direct,output],
    anomaly: [lower.main.slice(0,3),lower.branch,lift,memory,output],
  };
  // Fine conduits establish the connections before the signal makes them active.
  for (const points of [lift,direct,memory,output]) scene.add(tube(curve(points),.011,ring,48));
  for (const key of Object.keys(routes)) routes[key] = routes[key].map(curve);
  const pulse = place(scene,sphere(.074,basic(lime)));
  const pulseGlow = place(scene,halo(0xdaffa0,.77,.45));
  pulseGlow.renderOrder = 7;

  return { signal: signalLighting(scene,middle.orb,pulse), effects: optics(scene,middle.orb,ambient), picks, ambient, routes, pulse, pulseGlow, lower, middle, top };
}

export function updateWorld(world, process, rate, elapsed, camera, reduced, dt) {
  const {ambient,pulse,pulseGlow,middle,lower,top,routes} = world;
  for (const [i,{path,particle}] of ambient.entries()) {
    path.getPointAt(((i*.153+.341+elapsed*.038)%1),particle.position);
  }
  const {phase,fraction,scenario,status,result} = process;
  const active = status === 'running' || status === 'paused';
  pulse.visible = pulseGlow.visible = active;
  if (active) {
    routes[scenario][phase].getPointAt(reduced ? .78 : fraction,pulse.position);
    pulseGlow.position.copy(pulse.position);
    pulseGlow.quaternion.copy(camera.quaternion);
  }
  const computePhase = scenario==='stream'?1:2;
  const stage = active ? phase + fraction - (computePhase+2) : -4;
  const charge = world.signal(stage,reduced);
  const processing = stage >= -1.24 && stage < 0;
  middle.orb.material.uniforms.power.value = charge*1.65 + (result ? .26 : 0);
  middle.glow.material.uniforms.opacity.value = .36 + charge*.39;

  const rateArc = middle.rate;
  const arcFraction = .23 + (rate-.5)*.49;
  rateArc.geometry.setDrawRange(0,Math.floor(74*arcFraction)*6*6);
  const sequence = scenario==='stream' ? [0,.33,.66,.99] : [0,.5,.99,1.99,1.42,1.72];
  lower.lamps.forEach((led,i)=>{
    const lit = i<sequence.length && (result || (active && phase+fraction>=sequence[i]));
    led.material.color.setHex(lit?lime:0x8c7c9f);
  });
  middle.compute.forEach((led,i)=>{
    const lit = processing && stage >= -1.24+i*.095;
    led.material.color.setHex(lit?lime:0x9cb15e);
  });
  middle.memory.forEach((led,i)=>{
    const read = scenario==='anomaly' && stage>=-.53+i*.06 && stage<-.10;
    led.material.color.setHex(read?lime:violet);
  });
  world.effects(camera,elapsed,active && routes[scenario][phase],fraction,reduced);
  top.update(result,dt,reduced);
}






