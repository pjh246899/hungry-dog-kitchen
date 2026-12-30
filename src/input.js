// 各种输入只派发命令，按下与抬起必须落在同一个交互目标。
HK.connect=function(canvas,v,redraw){
 const g=v.g,a=v.audio,tm=v.clock;
 let start;
 const point=ev=>{
  const r=canvas.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width,y=(ev.clientY-r.top)*H/r.height;
  return {x,y,h:v.locate(x,y)};
 };
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||innerWidth<innerHeight||tm.opening)return;
  e.preventDefault();start=point(e);if(start.h?.id.startsWith('slot'))start.food=g.slots[Number(start.h.id.slice(4))];if(start.h?.id!=='listen'&&start.h?.id!=='sound')a.unlock();v.pressed=start.h?.id||'';if(e.isTrusted)canvas.setPointerCapture?.(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(start?.food&&g.active&&e.isPrimary){const {x,y}=point(e);if(Math.hypot(x-start.x,y-start.y)>6)v.drag={x,y,food:start.food}}
  if(e.pointerType==='mouse'){v.hover=point(e).h?.id||'';canvas.style.cursor=v.hover?'pointer':'default'}
 });
 canvas.addEventListener('pointerleave',()=>{v.hover=''});
 canvas.addEventListener('pointercancel',()=>{start=null;v.drag=null;v.pressed=''});
 canvas.addEventListener('pointerup',e=>{
  if(!e.isPrimary)return;
  const {x,y,h}=point(e),before=v.pressed;v.pressed='';v.hover='';
  const from=start;start=null;const drag=v.drag;v.drag=null;
  if(from?.food&&g.active&&drag){
   const slot=Number(before.slice(4));
   if(g.slots[slot]===from.food){g.selected=slot;g.canMode=false;
    if(h?.id.startsWith('dog'))g.deliver(Number(h.id.slice(3)));
    else if(h?.id==='trash')g.discard();else g.selected=-1}
   redraw();return
  }
  // 只在案台内识别横滑，滑动放手不触发食材或刀具。
  if(from&&g.active&&from.y>=446&&Math.abs(x-from.x)>67&&Math.abs(x-from.x)>1.3*Math.abs(y-from.y)){
   const p=g.page+Math.sign(from.x-x);if(p>=0&&p<4)g.go(p,true);redraw();return;
  }
  if(h&&h.id===before&&innerWidth>=innerHeight&&!tm.opening){
   h.action();if((h.id==='board'||h.id==='dice')&&e.pointerType==='touch'&&a.enabled)navigator.vibrate?.(12);if(h.id.startsWith('slot'))a.play('select');
   tm.ripples.push({x,y,t:tm.time});redraw();
  }
 });
 window.addEventListener('keydown',e=>{if(g.active&&!e.repeat&&['ArrowLeft','ArrowRight'].includes(e.key)){const p=g.page+(e.key==='ArrowLeft'?-1:1);if(g.available(p)){g.go(p,true);redraw()}}
 if(e.key==='Escape'&&!e.repeat&&innerWidth>=innerHeight){g.pause(!g.paused);redraw()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){g.pause();start=null;v.drag=null;v.pressed=''}redraw()});
};
