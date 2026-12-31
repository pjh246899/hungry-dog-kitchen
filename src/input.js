// 各种输入只派发命令，按下与抬起必须落在同一个交互目标。
HK.connect=function(canvas,v,redraw){
 const g=v.g,a=v.audio,tm=v.clock;
 let start;
 // 商城滚动独立于切台手势，移动超过阈值后松开不会误购。
 const scroll=dy=>{v.shopY=Math.max(0,Math.min(v.shopMax||0,(v.shopY||0)+dy));redraw()};
 canvas.addEventListener('wheel',e=>{
  if(g.screen!=='home'||!g.shop)return;
  e.preventDefault();scroll(e.deltaY*(e.deltaMode===1?24:e.deltaMode===2?480:1));
 },{passive:false});
 const point=ev=>{
  const r=canvas.getBoundingClientRect();const x=(ev.clientX-r.left)*W/r.width,y=(ev.clientY-r.top)*H/r.height;
  return {x,y,h:v.locate(x,y)};
 };
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||tm.opening)return;
  e.preventDefault();start=point(e);
  // 点按期间若客人已换桌，不把上一位的餐交给新入座的客人。
  if(start.h?.id.startsWith('dog'))start.guest=g.seats[Number(start.h.id.slice(3))];
  start.shop=g.shop;start.can=start.h?.id==='can'&&g.cans>0;if(start.h?.id.startsWith('slot'))start.food=g.slots[Number(start.h.id.slice(4))];if(start.h?.id!=='listen'&&start.h?.id!=='sound')a.unlock();v.pressed=start.h?.id||'';if(e.isTrusted)canvas.setPointerCapture?.(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(start?.shop&&g.shop&&e.isPrimary){
   const {y}=point(e);
   if(start.scroll||Math.abs(y-start.y)>8){start.scroll=true;const delta=(start.lastY??start.y)-y;start.lastY=y;v.pressed='';scroll(delta)}
   return
  }
  if(start?.can&&g.active&&e.isPrimary){
   const {x,y}=point(e);if(Math.hypot(x-start.x,y-start.y)>7)v.drag={x,y,food:{kind:'tin'}};
  }
  if(start?.food&&g.active&&e.isPrimary){const {x,y}=point(e);if(Math.hypot(x-start.x,y-start.y)>6)v.drag={x,y,food:start.food}}
  if(e.pointerType==='mouse'){v.hover=point(e).h?.id||'';canvas.style.cursor=v.choosing&&v.hover.startsWith('chef')?HK.chefCursor:v.hover?'pointer':'default'}
 });
 canvas.addEventListener('pointerleave',()=>{v.hover=''});
 canvas.addEventListener('pointercancel',()=>{start=null;v.drag=null;v.pressed=''});
 canvas.addEventListener('pointerup',e=>{
  if(!e.isPrimary)return;
  const {x,y,h}=point(e),before=v.pressed;v.pressed='';v.hover='';
  const from=start;start=null;const drag=v.drag;v.drag=null;
  if(from?.scroll)return;
  if(from?.guest&&g.seats?.[from.guest.seat]!==from.guest){redraw();return}
  // 触摸期间原碗可能被小火车取走。不可将其替代品送出或误选。
  if(from?.food&&g.slots?.[Number(before.slice(4))]!==from.food){redraw();return}
  if(before?.startsWith('slot')&&!from?.food){redraw();return}
  if(from?.can&&g.active&&drag){
   if(h?.id.startsWith('dog')){
    const prev=g.canMode;g.canMode=true;
    if(!g.giveCan(Number(h.id.slice(3))))g.canMode=prev;
    else g.selected=-1;
   }
   redraw();return
  }
  if(from?.food&&g.active&&drag){
   const slot=Number(before.slice(4));
   if(g.slots[slot]===from.food){g.selected=slot;g.canMode=false;
    if(h?.id.startsWith('dog'))g.deliver(Number(h.id.slice(3)));
    else if(h?.id==='trash')g.discard();else g.selected=-1}
   redraw();return
  }
  // 滑过岛台不触发落点。
  if(from&&g.active&&from.y>=395&&Math.hypot(x-from.x,y-from.y)>70)return;
  if(h&&h.id===before&&!tm.opening){
   h.action();if((h.id==='board'||h.id==='dice')&&e.pointerType==='touch'&&a.enabled)navigator.vibrate?.(12);if(h.id.startsWith('slot'))a.play('select');
   tm.ripples.push({x,y,t:tm.time});redraw();
  }
 });
 window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat){if(v.choosing)v.closeChefs();else if(v.mapOpen)v.closeMap();else g.pause(!g.paused);redraw()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){g.pause();start=null;v.drag=null;v.pressed=''}redraw()});
};
