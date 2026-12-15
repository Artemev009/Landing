import * as T from 'three';
import { VIEWS } from './config.js';
import { createCamera } from './camera.js';
import { bindInput } from './input.js';
import { createProcess } from './process.js';
import { frameDelta } from './time.js';
import { makeWorld, updateWorld } from './world.js';

const byId = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const stage = document.querySelector('.stage');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
if (!canvas.getContext('webgl2',{alpha:true,antialias:true})) {
  byId('error').hidden = false;
  document.querySelectorAll('button,select,input').forEach(element=>element.disabled=true);
} else {
  renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  start();
}

function start() {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38,1,.1,100);
  const orbit = createCamera(camera,()=>motion.matches);
  const world = makeWorld(scene);
  const process = createProcess();
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const buttons = [...document.querySelectorAll('[data-view]')];
  let visible = true, last, elapsed = 0, frame;
  let displayedView, displayedStatus, displayedResult;
  orbit.focus('overview',true);

  const follow = byId('follow');
  let automatic = false;
  let lastStage;
  function setFollow(enabled) {
    automatic = enabled;
    lastStage = null;
    follow.setAttribute('aria-pressed',String(enabled));
  }
  follow.onclick = ()=>setFollow(!automatic);
  for (const event of ['pointerdown','wheel','keydown']) {
    canvas.addEventListener(event,()=>setFollow(false));
  }
  for(const button of document.querySelectorAll('[data-view],[data-zoom]')) {
    button.addEventListener('click',()=>setFollow(false));
  }

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX-rect.x)/rect.width*2-1,1-(event.clientY-rect.y)/rect.height*2);
    ray.setFromCamera(pointer,camera);
    const hits = ray.intersectObjects(world.picks,false);
    const hit = hits.find(entry=>!entry.object.userData.deck) ?? hits[0];
    if (hit) orbit.focus(hit.object.userData.view);
  }

  bindInput(canvas,orbit,pick);
  buttons.forEach(button=>button.addEventListener('click',()=>orbit.focus(button.dataset.view)));
  document.querySelectorAll('[data-zoom]').forEach(button=>button.addEventListener('click',()=>orbit.zoom(button.dataset.zoom==='in'?.86:1/.86)));

  const scenario = byId('scenario'), rate = byId('rate');
  const run = byId('run'), stop = byId('stop'), reset = byId('reset');
  function selectScenario() { process.select(scenario.value); orbit.focus('actions'); }
  scenario.addEventListener('change',selectScenario);
  function setRate() {
    process.setRate(rate.valueAsNumber);
    byId('rate-value').textContent = rate.value.replace('.',',')+'×';
    rate.setAttribute('aria-valuetext',byId('rate-value').textContent);
  }
  rate.addEventListener('input',setRate);
  setRate();
  run.addEventListener('click',()=>process.run());
  stop.addEventListener('click',()=>process.stop());
  reset.addEventListener('click',()=>process.reset());

  function updateReadout(state) {
    const selected = orbit.selected;
    if (selected !== displayedView) {
      const view = VIEWS[selected];
      byId('module').textContent = view.title;
      byId('detail').textContent = view.detail;
      const section = ({compute:'core',memory:'core',rate:'core',trigger:'actions',graph:'analytics'})[selected] ?? selected;
      buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===section)));
      displayedView = selected;
    }
    const status = ({
      ready:'Готова к запуску', running: state.stage, paused: 'Пауза · '+state.stage, done: 'Обработка завершена',
    })[state.status];
    if (status !== displayedStatus) {
      byId('status').textContent = status;
      run.disabled = state.status==='running';
      stop.disabled = state.status!=='running';
      run.textContent = state.status==='paused'?'Продолжить':'Запустить';
      displayedStatus = status;
    }
    const result = state.result?.label ?? '';
    if (result !== displayedResult) {
      byId('result').textContent = result;
      displayedResult = result;
    }
  }

  function resize() {
    const {clientWidth:w,clientHeight:h} = stage;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w<580?1.35:1.55,Math.sqrt(1500000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    orbit.resize(camera.aspect);
  }
  function tick(now) {
    frame = undefined;
    if (!visible || document.hidden) { last = undefined; return; }
    const ms = last === undefined ? 0 : now-last;
    const dt = frameDelta(ms);
    last = now;
    if (!motion.matches) elapsed += dt;
    process.update(Math.max(0,ms/1000));
    orbit.update(dt);
    const state = process.snapshot();
    const holdCore = state.stage === 'Обновление аналитики' && state.fraction < .30 && !motion.matches;
    if (automatic && !holdCore && state.stage !== lastStage && state.status === 'running') {
      const views = state.scenario === 'stream'
        ? ['actions','overview','core','analytics']
        : ['actions','actions','overview','core','analytics'];
      const next = views[state.phase];
      if (orbit.selected !== next) orbit.focus(next);
      lastStage = state.stage;
    }
    if (state.status === 'ready') lastStage = null;
    updateReadout(state);
    updateWorld(world,state,rate.valueAsNumber,elapsed,camera,motion.matches,dt);
    renderer.render(scene,camera);
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    last = undefined;
    if (frame === undefined && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; schedule();}).observe(stage);
  document.addEventListener('visibilitychange',schedule);
  resize();
  schedule();
}



