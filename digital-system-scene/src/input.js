export function bindInput(canvas,camera,pick) {
  const pointers = new Map();
  let dragged = false, start;
  const distance = () => {
    const [a,b] = pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };

  canvas.addEventListener('pointerdown',event=>{
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.focus({preventScroll:true});
    const point = {x:event.clientX,y:event.clientY};
    if (!pointers.size) { start = point; dragged = false; }
    else dragged = true;
    pointers.set(event.pointerId,point);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const pinch = pointers.size === 2;
    const before = pinch ? distance() : 0;
    const dx = event.clientX-point.x, dy = event.clientY-point.y;
    if (!dragged && Math.hypot(event.clientX-start.x,event.clientY-start.y)<6) return;
    dragged = true;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if (pinch) camera.zoom(Math.max(8,before)/Math.max(8,distance()));
    else camera.rotate(dx,dy);
  });
  canvas.addEventListener('pointerup',event=>{
    if (!pointers.delete(event.pointerId) || dragged) return;
    if (Math.hypot(event.clientX-start.x,event.clientY-start.y)<6) pick(event);
  });
  for (const event of ['pointercancel','lostpointercapture']) {
    canvas.addEventListener(event,e=>pointers.delete(e.pointerId));
  }
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1);
    camera.zoom(Math.exp(Math.max(-300,Math.min(300,delta))*.0014));
  },{passive:false});
  const commands = {
    ArrowLeft:()=>camera.rotate(-18,0), ArrowRight:()=>camera.rotate(18,0),
    ArrowUp:()=>camera.rotate(0,-18), ArrowDown:()=>camera.rotate(0,18),
    '+':()=>camera.zoom(.86), '=':()=>camera.zoom(.86), '-':()=>camera.zoom(1/.86),
    Home:()=>camera.focus('overview'),
  };
  canvas.addEventListener('keydown',event=>{
    const action = Object.hasOwn(commands,event.key) && commands[event.key];
    if (action) { event.preventDefault(); action(); }
  });
}
