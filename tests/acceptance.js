// 同一套验收场景可以在测试画布和浏览器运行。操作经过原版 input.js 的指针事件。
async function acceptance(v,canvas,dispatch,report){
 const {g,clock}=v;
 const check=(ok,step)=>{if(!ok)throw Error('L'+(g.index+1)+' '+step+' t='+g.t+' '+g.msg?.text+' '+v.hits.map(h=>h.id).join())};
 const frame=(t=0)=>{while(t>1e-6){const dt=Math.min(.2,t);clock.step(dt);t-=dt}v.draw();g.events.length=0};
 const hidden=()=>{const ids=v.hits.map(h=>h.id);
  check(!g.level.menu.includes('chicken')===!ids.includes('rawchicken'),'未解锁鸡肉隐藏');
  check(!ids.some(id=>id.startsWith('nav')),'全程免切页');
  for(const [page,key] of [[2,'pack'],[3,'puree']])check(ids.includes(key)===g.available(page),'工位 '+key);
  for(const k of Object.keys(g.cfg.produce))check(ids.includes(k)===g.uses(k),'按单显示 '+k);
  check(!ids.includes('boil'),'熟鸡胸起步');
  check(g.canUnlocked()===ids.includes('can'),'罐头显示规则');
  check(ids.includes('carrot')===!!(g.level.menu.includes('salad')),'胡萝卜显示规则');
 };
 const point=key=>{const h=v.hits.find(h=>h.id===key);check(h,key);return [h.x+h.w/2,h.y+h.h/2]};
 const tap=(...keys)=>{for(const key of keys){const xy=point(key);dispatch('pointerdown',xy);dispatch('pointerup',xy);frame(.13)}};
 const drag=(a,b)=>{const dest=point(b);dispatch('pointerdown',point(a));dispatch('pointermove',dest);frame(.1);dispatch('pointerup',dest);frame(.15)};
 function fry(k){
  tap('raw'+k,'board');
  if(!g.gear.knife)tap('board');else frame(.6);
  tap('pan');check(g.pan?.kind===k,'pan '+k);
 }
 function prepare(k){
  if(['beef','chicken'].includes(k)){fry(k);frame(3.1);tap('bowl')}
  else{

   for(const a of k==='green'?['cubes','broccoli']:[k]){
    if(!g.bins[a]){
     tap(a);
     if(a==='cubes'){tap('board');frame(.6);tap('pan');frame(3.1)}
     else if(!g.gear.prep){tap('dice','dice');frame(.2)}else frame(.6)
    }
    tap(a)
   }
   if(k==='green')tap('mix')
  }
  frame(.4);check(g.slots[0]?.kind===k||g.job?.food?.kind===k,'plate '+k)
 }
 frame();
 // 角色选择不会解锁关卡、消耗金币或提前开始订单时钟。
 check(g.wallet.chef==='sun','初始黄衣');
 tap('chooseChef','chef1');check(v.choosing&&g.wallet.chef==='sun','粉衣锁定');
 dispatch('pointermove',point('chef2'));
 check(canvas.style.cursor.includes('svg+xml'),'专属光标');
 tap('chef2','chefBack');
 check(!v.choosing&&g.wallet.chef==='mint'&&new HK.Wallet(g.wallet.storage).chef==='mint','切换并读档');
 tap('chooseChef','chef1','chef0','chefBack');
 check(g.wallet.chef==='sun'&&g.wallet.coins===0&&!clock.opening&&!g.active,'换回黄衣');
 report('角色选择、锁定、光标及读档通过');
 // 新档首关可玩，锁定节点只提示，不允许点击穿透。
 tap('map');check(v.mapOpen&&v.hits.filter(h=>h.id.startsWith('level')).length===15,'全图');
 tap('level14');check(v.mapOpen&&!clock.opening&&g.index===0,'锁关');
 tap('mapBack');check(!v.mapOpen,'返回餐厅');
 for(let i=0;i<5;i++){
  tap('start');frame(3.5);check(g.screen==='home','opening');frame(2.9);
  check(g.index===i&&g.active,'start');hidden();
  if(i===4){
   fry('beef');frame(8);check(g.heat()==='trash','burn');
   tap('pause');frame(8);check(g.heat()==='trash','pause');
   tap('resume');frame(4);check(g.heat()==='fire','fire');
   tap('heat');check(g.heat()==='spray','spray');frame(1.05);tap('heat');
   check(g.waste===3&&!g.pan,'clear');tap('pause','restart');frame(2)
  }
  for(const [j,[dog,order]] of g.level.queue.entries()){
   let d;
   for(let t=0;t<40;t++){d=g.seats.find(d=>d?.id===j+1&&d.phase==='in');if(d)break;frame(.5)}
   check(d,'seat '+j);
   for(const k of order){
    prepare(k);
    if(i===4){check(g.job,'自动派送');frame(.2);check(g.job&&!g.job.delivered,'in transit');frame(1.1)}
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
   tap('store','detail'+buy,'buy'+buy);check(g.wallet.gear[HK.items[buy][0]],'upgrade '+buy);tap('back')
  }else tap('home','next');
 }
 const restored=new HK.Wallet(g.wallet.storage);
 check(restored.coins===g.wallet.coins&&restored.best.slice(0,5).every(s=>s===3),'save');
 tap('prev','start');frame(7);prepare('green');frame(1.6);check(g.sales===10,'salad replay');frame(55);check(g.rating<100,'timeout');
 tap('pause','home','trial');frame(9);check(!v.hits.some(h=>h.id==='nav2'||h.id==='nav3'),'练习隐藏工位');frame(55);check(g.lost===0,'trial');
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
 // 回归拖动取消、点选、两种沙拉，以及拖动商城货架防止误购。
 g.home();clock.clear();g.wallet.gear={};g.wallet.cans=3;g.start(5);frame(12);
 const d=g.seats[0],before=d.patience;
 drag('can','board');check(g.cans===3&&!g.canMode,'取消喂食');
 drag('can','dog0');check(g.cans===2&&d.patience>before,'拖拽喂食');
 tap('can','dog1');check(g.cans===1&&g.used===2,'点选喂食');

 const salad=()=>{
  if(!g.bins.cubes){tap('cubes','board','board','pan');frame(3.1)}
  if(!g.bins.broccoli){tap('broccoli','dice','dice');frame(.2)}
  tap('cubes','broccoli')
 };
 salad();tap('carrot','mix');check(g.slots[0]?.kind==='green'&&g.produce.kind==='carrot','未切胡萝卜不挡出餐');
 tap('dice','dice');frame(.2);salad();tap('mix');check(g.slots[1]?.kind==='green'&&g.bins.carrot===2,'备料不串单');
 tap('carrot');salad();tap('mix');check(g.slots[2]?.kind==='salad'&&g.bins.carrot===1,'保留的胡萝卜可做全料');
 tap('pause','home','shop');const money=g.wallet.coins;
 drag('detail5','detail2');check(v.shopY>0&&money===g.wallet.coins,'滚动不购买');
 for(let i=0;i<4;i++){dispatch('pointerdown',[350,650]);dispatch('pointermove',[350,190]);dispatch('pointerup',[350,190]);frame()}
 tap('detail13');check(v.hits.some(h=>h.id==='buy13')&&money===g.wallet.coins,'查看末件不扣款');
 // 任意一关重玩仍沿用开场保护和原存档，不再领取首通。
 tap('back','map');const history=g.wallet.best.join(),cash=g.wallet.coins;
 tap('level2');frame(3);check(clock.opening&&g.screen==='home'&&!v.mapOpen,'地图开场');
 frame(1.5);check(g.active&&g.index===2&&!g.trial,'重玩第三关');
 g.sales=g.level.goals[0];g.recount();g.settle();frame();
 check(g.wallet.best.join()===history&&g.wallet.unlocked===14&&g.wallet.coins===cash+g.earned&&!g.bonusCoins,'重玩保护');
 tap('home','map','level14');frame(5);check(g.active&&g.index===14,'末关');
 // 同一屏用实际点击交错完成鸡汤、手叠汉堡、第二口煎锅和水果。
 g.home();clock.clear();g.wallet.gear={double:true,plate:true};g.start(14);frame(7);
 check(v.hits.every(h=>v.locate(h.x+h.w/2,h.y+h.h/2)?.id===h.id),'控制中心命中');
 tap('tear','tear','puree','patty','board','board','bun','leaf','tomato','rawbeef','board','board');
 check(g.pan2&&!g.board&&g.mixer&&g.pan.use==='patty','同板切肉与双灶');
 tap('kiwi','dice','dice');frame(.2);tap('kiwi');frame(2);
 tap('stew','grilled','cap','pack','bowl');frame(3.4);tap('ladle');
 check(g.simmer.left===1&&g.bins.kiwi===1,'批量切配和多份汤');
 check(g.slots.map(f=>f?.kind).join()==='kiwi,burger,beef,soup','四菜同屏出餐');
 // 烤肉节缺少双灶时，推荐直达详情，不自动扣款。
 g.home();clock.clear();g.wallet.gear={};g.index=13;frame();
 const balance=g.wallet.coins;
 tap('recommended');check(g.shop&&v.hits.some(h=>h.id==='buy8')&&balance===g.wallet.coins,'双灶推荐不扣款');
 tap('back');
 // 手指按住时原碗已经发车，松开不可误选刚到的下一碗。
 g.start(8);frame(7);g.plate({kind:'beef',id:++g.serial},1110);frame();
 const pos=point('slot0');dispatch('pointerdown',pos);
 g.slots[0]={kind:'salad',id:++g.serial};dispatch('pointerup',pos);frame();
 check(g.selected===-1&&g.slots[0]?.kind==='salad','异步换碗防误触');
 report('PASS 交错操作四种菜品、双灶选锅和同屏命中');
 report('PASS 15 map nodes, lock, back, replay, opening, best stars, bonus and final level');
 report('PASS drag and tap cans, salad separation, shop scroll');
 report('PASS: 15 levels, hidden locks, shop, saved progress, timed rush, trial');
}
if(typeof module!=='undefined')module.exports=acceptance;
