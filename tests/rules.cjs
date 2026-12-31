// 无 UI 回归，独立存档，使用游戏原时钟。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 if(!file.endsWith('main.js'))vm.runInThisContext(fs.readFileSync(file,'utf8'))
}
const make=i=>{const w=new HK.Wallet(null);w.unlocked=i;const g=new HK.Game(w);assert(g.start(i));g.advance(1);return g};
const meal=(g,k)=>{const f={id:++g.serial,kind:k};g.plate(f,1110);g.selected=g.slots.indexOf(f);return f};
// 测试内立即消化一餐以腾出桌边备用位，不改写营业时钟和收款规则。
const consume=(g,d)=>{
 let n=0;
 while((d.eating||d.spare)&&n++<8){
  if(d.eating){
   const {food,ordered}=d.eating;if(ordered)d.left.splice(d.left.indexOf(food.kind),1);
   d.sat=Math.min(d.target,d.sat+g.cfg.recipes[food.kind].value);d.eating=null;
   if(d.spare){const f=d.spare;d.spare=null;g.bite(d,f)}
  }else{const f=d.spare;d.spare=null;g.bite(d,f)}
 }
 if(!d.left.length&&d.sat>=d.target&&d.phase==='in'){
  g.leave(d,true);
  if(g.level.duration){g.seats[d.seat]=null;g.refillAt[d.seat]=g.t}else g.advance(2.1)
 }
};
// 十五关、完全断连也能三星，钱包和首通不会重复入账。
for(let i=0;i<15;i++){
 const g=make(i);g.cfg.levels=[...g.cfg.levels];g.cfg.levels[i]={...g.cfg.levels[i],comboTime:0}; // 仅测试：关闭连送窗口，验证零小费路线
 assert.equal(g.seats.length,g.level.seats);
 for(const [j,[dog,order]] of g.level.queue.entries()){
  let d;for(let x=0;x<60&&!d;x++){g.advance(.25);d=g.seats.find(s=>s?.id===j+1&&s.phase==='in')}
  assert(d,'第'+(i+1)+'关第'+(j+1)+'位入座');
  const cast=g.cfg.cast[dog],extra=cast.refill?Math.ceil((g.r.satiety-order.length*50)/50):0;
  for(const k of [...order,...Array(extra).fill(cast.likes?.[0])]){
   g.breakChain();meal(g,k);assert(g.deliver(d.seat),'第'+(i+1)+'关送'+k);consume(g,d)
  }
 }
 g.advance(6);if(g.active)g.settle();assert.equal(g.stars,3,'第'+(i+1)+'关三星');assert.equal(g.tips,0);
 const paid=g.wallet.coins;assert.equal(paid,g.level.goals[2]+10);
 g.settle();g.cashOut(true);assert.equal(g.wallet.coins,paid);
 g.start(i);g.advance(300);assert.equal(g.wallet.coins,paid);
}
// 桌边尚未开吃的第二份不可预收，超时不追回第一份。
{
 const g=make(3);meal(g,'beef');g.deliver(0);meal(g,'kiwi');g.deliver(0);assert.equal(g.sales,10);g.advance(3);assert.equal(g.sales,14);assert.equal(g.tips,1);
 const b=make(3);meal(b,'beef');b.deliver(0);b.advance(300);assert.equal(b.wallet.coins,10);assert.equal(b.rating,50);
}
for(let i=0;i<15;i++){
 const g=make(i);g.prep('beef');g.cut();g.cut();g.cook();g.advance(7.95);assert(!g.burnt());g.advance(.1);assert.equal(g.burnt(),i>=2);
 g.advance(4);assert.equal(g.heat(),i>=4?'fire':i>=2?'trash':'');
 g.cashOut(false);g.cashOut(true);assert.equal(g.waste,i>=2?3:0)
}
// 保底升级路线、罐头和餐盘的一次性退款。
{
 const w=new HK.Wallet(null);
 for(const [i,key]of [0,1,-1,2,3].entries()){
  w.record(i,1);w.credit(HK.config.levels[i].goals[0]+10);if(key>=0)assert(w.buy(key));
  assert.equal(w.coins,[10,8,36,16,16][i])
 }
 w.credit(100);assert(w.buy(4)&&w.buy(4)&&w.buy(4)&&!w.buy(4));assert(w.buy(5)&&w.buy(5)&&w.buy(5)&&!w.buy(5));
 const g=new HK.Game(w);g.start(0);g.advance(23);const d=g.seats[0],before=d.patience;g.chooseCan();g.giveCan(0);assert.equal(d.patience-before,18);assert.equal(w.cans,2);assert.equal(g.sales,0);
}
// 关卡与试算表逐项一致；星线不超过零小费全送收入，升级资金按关卡逐段开放。
const plan=require('../规划/15关试算数据.json');
assert.equal(HK.config.levels.length,15);
for(const [i,l] of HK.config.levels.entries()){
 const a=plan.out[i].a;
 assert.equal(l.name,a[0]);assert.equal(l.seats,a[1]);assert.equal(l.patience,a[2]);assert.equal(l.comboTime,a[7]);assert.deepEqual(l.goals,[a[5],a[6],plan.out[i].base]);
 let servings=0,base=0;
 for(const [dog,order] of l.queue){
  servings+=order.length;base+=order.reduce((s,k)=>s+HK.config.prices[k],0);
  if(HK.config.cast[dog].refill){const need=Math.ceil((HK.config.rules.satiety-order.length*50)/50);servings+=need;base+=need*HK.config.prices[HK.config.cast[dog].likes[0]]}
 }
 assert.equal(l.goals[2],base,'零小费三星可达');assert.equal(l.goal,l.queue.length);
 assert(l.queue.every(([,o])=>HK.checkOrder(l.menu,o)));
 l._demand=servings+2*l.menu.length+3*(l.seats-1);
}
for(let k=1;k<4;k++){const a=[0,5,10,14][k-1],b=[0,5,10,14][k];assert(HK.config.levels[b]._demand>HK.config.levels[a]._demand,'阶段难度递增')}
assert.equal(HK.config.levels[13].duration,30);assert(HK.config.levels[14].theft);
// 每一件已购买装备都改变引擎状态；不是只改商城文案。
const equipped=(keys,i=14)=>{const w=new HK.Wallet(null);w.unlocked=14;w.best.fill(3);for(const k of keys)w.gear[k]=true;const g=new HK.Game(w);assert(g.start(i));g.advance(1);return g};
{
 const g=equipped(['knife','auto','double','plate','autoPlate','nonstick']);
 assert.equal(g.slots.length,5);g.prep('beef');assert(g.board.cutAt!=null);g.advance(.7);assert(!g.board&&g.pan?.sliced,'切完自动进第一口锅');
 g.prep('chicken');g.advance(.7);assert(!g.board&&g.pan2?.sliced,'切完自动进第二口锅');g.advance(3.2);
 assert(!g.pan&&!g.pan2);assert(g.slots.filter(Boolean).length>=2,'自动装盘');assert.equal(g.burnAfter(),8);
}
{
 const g=equipped(['nonstick','plate',],0);g.prep('beef');g.cut();g.cut();g.cook();g.advance(6.2);
 assert(g.slots[4]?.kind==='beef','保温位');assert.equal(g.burnAfter(),8);
}
{
 const g=equipped(['mixer','stockpot']);assert.equal(g.startTimer('mixer',{id:1,kind:'soup'}),true);assert.equal(g.mixer.time,1);assert.equal(g.startTimer('simmer',{id:2,kind:'soup'}),true);assert.equal(g.simmer.time,2);
}
{
 const g=equipped(['waiter','skilled','senior'],0);assert.equal(g.deliverTime(),.58);assert.equal(g.returnTime(),.34);
 meal(g,'beef');g.autoServe();assert(g.job,'高级服务员自动认单');
}
// 只用零小费保底收入与首通奖励，也能在开放当关买齐效率升级，不靠连送或罐头收入。
{
 const w=new HK.Wallet(null);
 for(let i=0;i<15;i++){
  w.unlocked=i;w.best[i]=3;w.credit(plan.out[i].base+10);
  HK.items.forEach(([key,,level],n)=>{if(level===i+1&&!['plate','can'].includes(key))assert(w.buy(n),'第'+(i+1)+'关购买'+key);});
  assert(w.coins>=0,'第'+(i+1)+'关资金缺口');
 }
 for(const [key]of HK.items)if(!['plate','can'].includes(key))assert(w.gear[key],'已买齐'+key);
}
console.log('PASS 15 levels, zero tips, timed rush, upgrades, shop, cans, funding curve');
// 货架第一碗并不一定是急单。各档小火车均全架选单，手动选罐头也不中断派送。
for(const extra of [[],['skilled'],['skilled','senior']]){
 const g=equipped(['waiter',...extra],1);g.advance(9);
 const [a,b]=g.seats;b.patience=3;g.canMode=true;
 meal(g,'chicken');meal(g,'beef');g.advance(.05);
 assert.equal(g.job.dog,b);assert.equal(g.job.food.kind,'beef');assert(g.canMode);
 if(extra.length){
  assert.equal(g.job.second.dog,a);assert.equal(g.job.second.food.kind,'chicken');
  assert.equal(g.freeSlot(),2);assert.equal(g.pending(a).length,1);
  g.advance(g.deliverTime());assert.equal(g.sales,10);assert(!a.eating);assert(b.eating);
  g.advance(.6);assert(a.eating);assert.equal(g.events.filter(e=>e.type==='dispatch').length,1)
 }else{
  assert(!g.job.second);g.advance(g.deliverTime()+g.returnTime());assert.equal(g.job.dog,a);assert.equal(g.job.food.kind,'chicken');
 }
 g.advance(3);assert.equal(g.sales,18);assert.equal(g.paidIds.size,2)
}
console.log('PASS train ranks across slots and tiers');
const old=new HK.Wallet({getItem:()=>JSON.stringify({coins:33,unlocked:4,best:[3,3,1,2,1],gear:{waiter:true}})});
assert.equal(old.unlocked,5);assert.equal(old.coins,33);assert(old.gear.waiter);

// 仅有旧高级标记时也恢复低级能力，不回扣金币。
const legacy=new HK.Wallet({getItem:()=>JSON.stringify({coins:28,gear:{senior:true}})});
assert(legacy.gear.waiter&&legacy.gear.skilled&&legacy.gear.senior);
assert.equal(legacy.coins,28);

// 每关只显示当关和续餐真正需要的食材。
for(const level of HK.config.levels){
 assert.deepEqual(new Set(level.menu),new Set(level.queue.flatMap(([d,a])=>a.concat(HK.config.cast[d].likes||[]))));
}
{
 const g=equipped([],9);
 g.tear();assert(!g.puree());g.tear();assert(g.puree());g.advance(2);assert(g.stew());g.advance(3.3);
 assert.equal(g.simmer.left,2);g.ladle();g.ladle();assert(!g.simmer);
 assert.notEqual(g.slots[0].id,g.slots[1].id);assert.equal(g.slots[0].batch,g.slots[1].batch);
}
{
 const g=equipped(['mixer','stockpot','autoPlate'],9);
 g.tear();g.advance(3.3);assert.equal(g.simmer.left,3);
 assert.equal(g.slots.filter(Boolean).length,1);
 meal(g,'chicken');meal(g,'chicken');assert(!g.ladle());assert.equal(g.simmer.left,3);
}
{
 const g=equipped(['prep','double','autoPlate']);
 g.pickProduce('kiwi');assert(!g.prep('beef'));g.advance(.65);
 assert.equal(g.bins.kiwi,3);g.pickProduce('kiwi');g.pickProduce('kiwi');g.pickProduce('kiwi');
 g.pickProduce('guava');g.advance(.65);assert(!g.pickProduce('guava'));assert.equal(g.bins.guava,3);
 g.prep('beef');const id=g.board.id;g.startPatty();assert.equal(g.board.id,id);
 g.cut();g.cut();g.advance(.05);g.pickProduce('cubes');g.cut();g.cut();g.advance(3.3);
 assert.equal(g.patty.id,id);assert.equal(g.bins.cubes,2);assert(!g.pan&&!g.pan2);
 assert(g.slots.every(f=>f.kind==='kiwi'));assert.equal(new Set(g.slots.map(f=>f.id)).size,3);
}
for(const seat of [0,1]){
 const g=equipped(['skilled'],1);g.advance(9);meal(g,'chicken');meal(g,'beef');g.advance(.05);
 const d=g.seats[seat],j=g.pending(d)[0],f=j.food;g.leave(d,false);
 assert.equal(g.slots[j.source],f);g.advance(2);assert.equal(g.paidIds.size,1);
 assert.equal(g.slots[j.source],f);assert(!g.paidIds.has(f.id));
}
console.log('PASS menu, stock, soup batches, beef routing, cancelled deliveries');

// 高峰期回归。模拟把后续三桌的菜提前做满，不能让所有客人一起空等。
{
 const g=equipped([],8);g.advance(7);
 for(const k of ['salad','chicken','guava'])meal(g,k);
 g.selected=-1;
 assert.equal(g.suggestion().key,'slot2');
 assert.equal(g.waste,0);g.select(2);assert.equal(g.suggestion().key,'trash');
 g.discard();assert.equal(g.waste,1);assert.equal(g.freeSlot(),2);
}
{
 const g=equipped([],5);
 g.bins={...g.bins,cubes:1,carrot:1,broccoli:1};
 for(const k of ['cubes','carrot','broccoli','carrot'])assert(g.pickProduce(k));
 assert.equal(g.bins.carrot,1);assert.equal(g.waste,0);g.finishMix();
 assert.equal(g.slots[0].kind,'green');
}
{
 const g=equipped(['double'],8);
 g.prep('beef');g.cut();g.cut();g.advance(5.6);
 g.prep('chicken');g.cut();g.cut();g.advance(2.9);
 assert(g.burnt(g.pan));assert(g.setBowl());assert.equal(g.slots[0].kind,'chicken');
 assert(g.pan&&g.burnt(g.pan));assert.equal(g.waste,0);
}
{
 const g=equipped([],6);
 g.startPatty();g.layer('bun');g.discard();
 assert.equal(g.suggestion().key,'patty');assert(g.startPatty());
 assert.deepEqual(g.layers,['bun']);
}
{
 const g=equipped([],13);
 const r=HK.recommendGear(g.wallet,13);
 assert.equal(r.key,'double');g.wallet.gear.double=true;
 assert.equal(HK.recommendGear(g.wallet,13).key,'waiter');
 for(const n of [4,5,6]){
  P.forSeats(n);
  const bowls=P.seats.flatMap((_,i)=>[P.bowl(i)[0],P.spare(i)[0]]).sort((a,b)=>a-b);
  assert(bowls.slice(1).every((x,i)=>x-bowls[i]>=64),'主餐与备用位互不重叠');
 }
}
console.log('PASS full rack, reversible salad, independent pans, burger recovery, equipment and seats');

// 各档订单卡均落在左侧净收与右侧钱包之间。
for(let n=1;n<=6;n++){
 P.forSeats(n);
 assert(P.seats.every(x=>x-P.cardWidth/2>=200&&x+P.cardWidth/2<=1216));
}
