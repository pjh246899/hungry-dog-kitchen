// 同一套验收场景可以在测试画布和浏览器运行。操作经过原版 input.js 的指针事件。
async function acceptance(v,canvas,dispatch,report){
 const {g,clock}=v;
 const check=(ok,step)=>{if(!ok)throw Error('L'+(g.index+1)+' '+step+' t='+g.t+' '+g.msg?.text+' '+v.hits.map(h=>h.id).join())};
 const frame=(t=0)=>{while(t>1e-6){const dt=Math.min(.2,t);clock.step(dt);t-=dt}v.draw();g.events.length=0};
 const point=key=>{const h=v.hits.find(h=>h.id===key);check(h,key);return [h.x+h.w/2,h.y+h.h/2]};
 const tap=(...keys)=>{for(const key of keys){const xy=point(key);dispatch('pointerdown',xy);dispatch('pointerup',xy);frame(.13)}};
 const drag=(a,b)=>{dispatch('pointerdown',point(a));dispatch('pointermove',point(b));frame(.1);dispatch('pointerup',point(b));frame(.15)};
 function fry(k){
  tap('nav0','raw'+k,'board');
  if(!g.gear.knife)tap('board');else frame(.6);
  tap('pan');check(g.pan?.kind===k,'pan '+k);
 }
 function prepare(k){
  if(['beef','chicken'].includes(k)){fry(k);frame(3.1);tap('bowl')}
  else{
   tap('nav1');
   for(const a of k==='green'?['cubes','broccoli']:[k]){
    tap(a,'dice');if(!g.gear.prep)tap('dice');tap('mix');
   }
   if(k==='green')tap('mix')
  }
  frame(.4);check(g.slots[0]?.kind===k,'plate '+k)
 }
 frame();
 for(let i=0;i<5;i++){
  tap('start');frame(3.5);check(g.screen==='home','opening');frame(2.9);
  check(g.index===i&&g.active,'start');
  if(i===4){
   fry('beef');tap('nav1');frame(8);check(g.heat()==='trash','burn');
   tap('pause');frame(8);check(g.heat()==='trash','pause');
   tap('resume');frame(4);check(g.heat()==='fire','fire');
   tap('heat','heat');check(g.heat()==='spray','spray');frame(1.05);tap('heat');
   check(g.waste===3&&!g.pan,'clear');tap('pause','restart');frame(2)
  }
  for(const [j,[dog,order]] of g.level.queue.entries()){
   let d;
   for(let t=0;t<40;t++){d=g.seats.find(d=>d?.id===j+1&&d.phase==='in');if(d)break;frame(.5)}
   check(d,'seat '+j);
   for(const k of order){
    prepare(k);
    if(i===4){tap('slot0');check(g.job,'dispatch');frame(.5);check(g.job&&!g.job.delivered,'in transit');frame(1.1)}
    else if(!i||i===3)drag('slot0','dog'+d.seat);
    else tap('slot0','dog'+d.seat);
    frame(i===0?14.1:.45);
   }
  }
  frame(9);
  check(g.sales===[40,36,30,54,52][i]&&g.stars===3&&!g.lost,'score '+g.sales);
  if(!i)check(g.tips===0,'no tips');
  report('L'+(i+1)+' sales='+g.sales+' tips='+g.tips+' stars='+g.stars+' served='+g.paidIds.size);
  const buy=[0,1,-1,2,3][i];
  if(buy>=0){
   tap('store','buy'+buy);check(g.wallet.gear[HK.items[buy][0]],'upgrade '+buy);tap('back')
  }else tap('home','next');
 }
 const restored=new HK.Wallet(g.wallet.storage);
 check(restored.coins===g.wallet.coins&&restored.best.every(s=>s===3),'save');
 tap('start');frame(7);prepare('green');tap('slot0');frame(1.6);check(g.sales===10,'salad replay');frame(55);check(g.rating<100,'timeout');
 tap('pause','home','trial');frame(9);tap('nav2','nav3','nav1','nav0');frame(55);check(g.lost===0,'trial');
 report('PASS: 5 levels, shop, saved progress, pause, fire, timeout, trial');
}
if(typeof module!=='undefined')module.exports=acceptance;
