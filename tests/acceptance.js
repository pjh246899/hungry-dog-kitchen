// 同一套验收场景可以在测试画布和浏览器运行。操作经过原版 input.js 的指针事件。
async function acceptance(v,canvas,dispatch,report){
 const {g,clock}=v;
 const check=(ok,step)=>{if(!ok)throw Error('L'+(g.index+1)+' '+step+' t='+g.t+' '+g.msg?.text+' '+v.hits.map(h=>h.id).join())};
 const frame=(t=0)=>{while(t>1e-6){const dt=Math.min(.2,t);clock.step(dt);t-=dt}v.draw();g.events.length=0};
 const hidden=()=>{const ids=v.hits.map(h=>h.id);
  check(!g.level.menu.includes('chicken')===!ids.includes('rawchicken'),'未解锁鸡肉隐藏');
  for(let p=0;p<4;p++)check(g.available(p)===ids.includes('nav'+p),'工位'+p+'显示规则');
  check(g.canUnlocked()===ids.includes('can'),'罐头显示规则');
  check(ids.includes('carrot')===!!(g.level.menu.includes('salad')&&g.page===1),'胡萝卜显示规则');
 };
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
  check(g.index===i&&g.active,'start');hidden();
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
 check(restored.coins===g.wallet.coins&&restored.best.slice(0,5).every(s=>s===3),'save');
 tap('prev','start');frame(7);prepare('green');tap('slot0');frame(1.6);check(g.sales===10,'salad replay');frame(55);check(g.rating<100,'timeout');
 tap('pause','home','trial');frame(9);tap('nav1','nav0');check(!v.hits.some(h=>h.id==='nav2'||h.id==='nav3'),'练习隐藏工位');frame(55);check(g.lost===0,'trial');
 // 6–15 关使用原画布逐关检查隐藏规则、多桌坐标、订单与结算；第 14 关检查限时截止。
 const consume=(d)=>{let n=0;while((d.eating||d.spare)&&n++<8){
  if(d.eating){const {food,ordered}=d.eating;if(ordered)d.left.splice(d.left.indexOf(food.kind),1);d.sat=Math.min(d.target,d.sat+g.cfg.recipes[food.kind].value);d.eating=null;
   if(d.spare){const f=d.spare;d.spare=null;g.bite(d,f)}}else{const f=d.spare;d.spare=null;g.bite(d,f)}
  }
  if(!d.left.length&&d.sat>=d.target&&d.phase==='in'){g.leave(d,true);if(g.level.duration){g.seats[d.seat]=null;g.refillAt[d.seat]=g.t}else g.advance(2.1)}
 };
 g.home();g.wallet.unlocked=14;g.wallet.best.fill(3);
 for(let i=5;i<15;i++){
  clock.clear();check(g.start(i),'start '+(i+1));g.cfg.levels=[...g.cfg.levels];g.cfg.levels[i]={...g.cfg.levels[i],comboTime:0};g.gear={};frame();hidden();
  check(g.seats.length===g.level.seats&&P.seats.length===g.level.seats,'座位'+(i+1));
  if(i===13){
   check(g.level.duration===30,'烤肉节倒计时');frame(30.4);check(g.screen==='result','限时结算');check(g.wallet.coins>=0,'限时钱包');continue
  }
  g.advance(1.2);
  for(const [j,[dog,order]] of g.level.queue.entries()){
   let d;for(let x=0;x<80&&!d;x++){g.advance(.25);d=g.seats.find(s=>s?.id===j+1&&s.phase==='in')}
   check(d,'第'+(i+1)+'关第'+(j+1)+'位');
   const cast=g.cfg.cast[dog],extra=cast.refill?Math.ceil((g.r.satiety-order.length*50)/50):0;
   for(const k of [...order,...Array(extra).fill(cast.likes?.[0])]){
    g.breakChain();const f={id:++g.serial,kind:k};check(g.plate(f,1110),'出餐');g.selected=g.slots.indexOf(f);
    check(g.deliver(d.seat),'第'+(i+1)+'关送'+k);consume(d)
   }
  }
  g.advance(6);if(g.active)g.settle();frame();
  check(g.stars===3&&g.tips===0,'第'+(i+1)+'关三星');check(v.hits.some(h=>h.id==='store'),'结算商城入口');
 }
 report('PASS: 15 levels, hidden locks, shop, saved progress, timed rush, trial');
}
if(typeof module!=='undefined')module.exports=acceptance;
