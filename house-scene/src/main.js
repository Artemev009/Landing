import * as T from 'three';
import {createWorld} from './world.js';
import {NavigationSystem,standAt} from './navigation.js';
import {CameraController} from './camera.js';
import {InputManager} from './input.js';
import {ROOMS,OVERVIEW} from './config.js';
import {presentationRenderer} from './render.js';
import {frameDelta} from './time.js';
const $=s=>document.querySelector(s),canvas=$('#world'),viewer=$('#viewer');
function showError(error){$('#loading').hidden=true;$('#error').hidden=false;$('#error').textContent=error.message;console.error(error);}
try{
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.info.autoReset=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(OVERVIEW.fov,1,.08,130);
 const world=createWorld(scene,renderer),nav=new NavigationSystem(),presentation=presentationRenderer(renderer,scene,camera);
 const phaseNames={overview:'Общий вид',approach:'Подходим ко входу',walk:'Прогулка по дому',arrive:'Осмотр комнаты',inspect:'Внутри дома',returning:'Возвращаемся к общему виду'};
 function ui(c){
  $('#view-label').textContent=phaseNames[c.phase]||'Прогулка по дому';viewer.dataset.mode=c.mode;
  const inside=c.mode==='firstPerson';$('#mouse-lock').hidden=!inside;$('#walk-controls').hidden=!inside;$('#overview-controls').hidden=c.mode!=='overview';
  $('#caption-title').textContent=c.selected?.title||'Кликните, чтобы войти';$('#caption-kicker').textContent=c.selected?.subtitle||'Современный дом · разрез для обзора';
  $('#hint').textContent=inside?(matchMedia('(max-width:800px)').matches?'Экранные стрелки — движение · касание предмета — осмотр':'WASD — ходьба · стрелки — поворот · клик по предмету — осмотр или действие · Shift — быстрее'):
   c.mode==='overview'?'Кликните по этажу · перетащите для вращения дома':'Камера идёт по доступному маршруту. Нажмите движение, чтобы продолжить самостоятельно.';
  for(const b of document.querySelectorAll('[data-stop]'))b.setAttribute('aria-pressed',String(b.dataset.stop===c.selected?.id));
  if(!inside&&document.pointerLockElement)document.exitPointerLock();
 }
 const controller=new CameraController(camera,canvas,nav,world,ui);ui(controller);
 const safeSelect=id=>{try{controller.select(id);if(controller.mode==='transitioning')$('#hint').textContent='Камера идёт по доступному маршруту.';}catch(error){$('#hint').textContent='Путь сейчас закрыт. Проверьте дверь или выберите другую комнату.';console.warn(error);}};
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 const hitAt=e=>{const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);return ray.intersectObjects(controller.mode==='overview'?world.floorHits:world.pickables,false)[0]||null;};
 const input=new InputManager(canvas,controller,e=>{
  const hit=hitAt(e);
  if(controller.mode==='overview'){
   if(hit)safeSelect(hit.object.userData.id);
   return;
  }
  if(!hit)return;
  const result=world.activate(hit.object);
  if(result?.didAct){$('#hint').textContent=result.action;return;}
  if(result?.view)controller.inspect(result);
 },hitAt);
 for(const b of document.querySelectorAll('[data-stop]'))b.addEventListener('click',()=>safeSelect(b.dataset.stop));
 $('#reset').addEventListener('click',()=>{try{if(controller.mode==='overview'){controller.resize(camera.aspect);}controller.home();}catch(e){showError(e);}});
 for(const [id,factor] of [['zoom-in',.88],['zoom-out',1.13]])$('#'+id).addEventListener('click',()=>{if(controller.mode==='overview'){const delta=camera.position.clone().sub(controller.orbit.target);delta.multiplyScalar(factor).clampLength(18,controller.orbit.maxDistance);camera.position.copy(controller.orbit.target).add(delta);}});
 $('#reduce').checked=controller.reduced;$('#reduce').addEventListener('change',e=>controller.setReduced(e.target.checked));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener('change',e=>{controller.setReduced(e.matches);$('#reduce').checked=e.matches;});
 // Keep the premium render path selected by default. Performance pressure may
 // lower the frame rate, but must never silently downgrade the image quality.
 let low=false,quality='high',visible=true,stopped=false,frame=0,avgFrame=16,frameCount=0,last=performance.now(),elapsed=0;
 const resize=()=>{const w=viewer.clientWidth,h=viewer.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();controller.resize(camera.aspect);presentation.resize(w,h);ui(controller);};
 function setQuality(value){low=value==='low';renderer.setPixelRatio(low?Math.min(devicePixelRatio,1.15):Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.needsUpdate=true;resize();}
 $('#quality').value='high';
 $('#quality').addEventListener('change',e=>{quality=e.target.value;setQuality(quality==='low'?'low':'high');});
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewer);resize();
 const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)last=performance.now();});visibilityObserver.observe(viewer);
 document.addEventListener('visibilitychange',()=>{last=performance.now();});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;showError(new Error('Графический контекст потерян. Обновите страницу для восстановления сцены.'));});
 canvas.addEventListener('keydown',e=>{if(e.code==='Enter'&&controller.mode==='overview'){e.preventDefault();safeSelect('entry');}});
 function tick(now){
  if(stopped)return;frame=requestAnimationFrame(tick);const raw=now-last;last=now;if(document.hidden||!visible)return;
  // Keep the intended pace on heavy frames. Advance in safe <=50 ms steps
  // rather than discarding time and slowing all camera movement below 20 FPS.
  const steps=Math.max(1,Math.ceil(Math.max(0,Math.min(raw,200))/50));
  const dt=frameDelta(Math.min(raw,200)/steps);elapsed+=dt*steps;
  for(let i=0;i<steps;i++){controller.update(dt,input);world.update(dt);}
  renderer.info.reset();presentation.render(low);
  if(frameCount===1)$('#loading').hidden=true;frameCount++;avgFrame=avgFrame*.97+raw*.03;
  if(frameCount%20===0){$('#telemetry').textContent=JSON.stringify({mode:controller.mode,phase:controller.phase,selected:controller.selected?.id||null,foot:controller.foot,eyeHeight:camera.position.y-controller.foot[1],fov:camera.fov,walkable:!!standAt(controller.foot[0],controller.foot[2],controller.foot[1]),fps:Math.round(1000/avgFrame),quality:low?'low':'high',drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,navNodes:nav.nodes.length,routeQueue:controller.queue.length});}
 }
 frame=requestAnimationFrame(tick);
 window.addEventListener('pagehide',()=>{stopped=true;cancelAnimationFrame(frame);resizeObserver.disconnect();visibilityObserver.disconnect();input.dispose();controller.dispose();world.dispose();presentation.dispose();renderer.dispose();},{once:true});
}catch(error){showError(new Error('Не удалось создать 3D-дом. Нужен браузер с WebGL 2. '+error.message));}
