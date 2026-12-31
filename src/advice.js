// 操作建议只读游戏状态。做法、送餐目标和手势最终都调用同一组游戏命令。
Object.assign(HK.Game.prototype,{
 recipeName(k){const r=this.cfg.recipes[k];return r.long||r.name},
 nextGarden(){
  if(this.mix.includes('carrot')||!this.unlockedFood('green'))return 'salad';
  const orders=this.seats.filter(d=>d&&d.phase!=='leave').sort((a,b)=>this.level.safe?a.id-b.id:a.patience-b.patience).flatMap(d=>this.needs(d));
  for(const f of this.slots)if(f&&orders.includes(f.kind))orders.splice(orders.indexOf(f.kind),1);
  const future=this.level.queue.slice(this.next).flatMap(([,order])=>order);
  return orders.concat(future).find(k=>k==='salad'||k==='green')||'green';
 },
 // 食物高亮按实际可收餐数计算，吃饭加备用位时不再显示可送。
 canFeed(d){return d?.phase==='in'&&!d.eating&&!this.pending(d).length&&d.patience<d.max-.001},
 accepts(d,item){
  if(!d||d.phase!=='in')return false;
  if(this.canMode)return this.canFeed(d);
  return item&&this.promised(d).length<2&&this.needs(d).includes(item.kind);
 },
 // 只提示有库存且尚未在吃、没有餐在路上的客人。绝不替玩家消耗道具。
 urgentGuest(){
  if(this.trial||!this.cans||this.canMode)return null;
  return this.seats.filter(d=>d?.phase==='in'&&d.warn&&!d.eating&&!this.pending(d).length)
   .sort((a,b)=>a.patience-b.patience)[0]||null;
 },
 suggestion(){
  const pick=(page,key,msg)=>({page,key,msg}),here=(key,msg)=>pick(this.focus,key,msg);
  if(this.theft?.phase==='warn')return here('stop','快点红色提示，制止抢食！');

  const burnt=this.panList().find(p=>this.burnt(p));
  const danger=this.panList().find(p=>this.heat(p)==='fire');
  if(danger)return pick(0,danger===burnt?'heat':'heat2','先灭火，再丢弃');
  if(burnt&&!this.readyMeat())return pick(0,'heat',this.heat(burnt)==='spray'?'正在灭火':'点煎锅丢弃糊掉的肉');
  if(this.canMode)return here('can','点狗狗或拖罐头，恢复 40% 耐心');
  const ready=this.readyMeat();
  if(ready&&this.freeSlot()>=0)return pick(0,'bowl',this.readyFor(ready)<=this.r.perfect?'火候正好，点装盘碗！':'已煎好，点装盘碗装盘');
  if(this.slots.some(Boolean)){
   const i=this.selected<0?this.single():this.selected;
   // 客人离场可能留下多余餐。优先尊重手选，再按剩余耐心推荐另一碗。
   const diners=this.seats.filter(d=>d?.phase==='in').sort((a,b)=>this.level.safe?a.id-b.id:a.patience-b.patience);
   const f=this.slots[i],dog=diners.find(d=>this.accepts(d,f));
   if(dog&&!this.gear.waiter)return here('serve',this.selected<0?'拖碗给'+dog.name+'，或直接点它':'点'+dog.name+'，送'+this.recipeName(f.kind));
   for(const d of diners){
    const j=this.slots.findIndex(food=>this.accepts(d,food));
    if(j>=0&&!this.gear.waiter)return here('slot'+j,'选第 '+(j+1)+' 碗，送给'+d.name);
   }
   if(this.freeSlot()<0){
    // 没有空位时先看在途餐和已入座的客人。只有后续订单能用的菜也可能堵住出餐台。
    if(this.shipments().some(j=>j.food&&!j.delivered))return here('wait','小火车到站后腾出餐位');
    const live=this.seats.filter(d=>d&&d.phase!=='leave');
    const current=live.flatMap(d=>this.needs(d));
    if(this.slots.some(f=>f&&current.includes(f.kind))||live.some(d=>d.eating)||!diners.length)
     return here('wait',this.gear.waiter?'小火车正在安排下一趟':'等客人入座或吃完一碗');
    const future=this.level.queue.slice(this.next).flatMap(([k,order])=>[...order,...(this.cfg.cast[k].likes||[])]);
    const spare=this.slots.map((f,j)=>({j,cost:this.cost(f),use:future.includes(f.kind)}))
     .sort((a,b)=>Number(a.use)-Number(b.use)||a.cost-b.cost)[0];
    if(this.selected===spare.j)return here('trash','点垃圾桶腾位，扣 '+spare.cost+' 币');
    return here('slot'+spare.j,'餐架满，选第 '+(spare.j+1)+' 碗腾位');
   }
  }
  const f=this.produce;
  if(this.board&&!this.sliced()&&this.board.cutAt==null)return pick(0,'board',this.gear.knife?'点砧板，一键切配':this.board.cuts?'再切一刀':'点砧板两次，切成三段');
  if(this.sliced()&&this.freePan()&&!this.gear.double)return pick(0,this.freePan(),'点煎锅下肉');
  if(f&&f.cuts<2&&!this.gear.prep)return pick(1,'dice','切'+this.cfg.produce[f.kind].name+'，还差 '+(2-f.cuts)+' 刀');
  if(this.simmer?.ready&&this.soupDemand()>0)return pick(3,'ladle','点汤锅盛一碗');
  if(this.mixer?.ready&&!this.simmer)return pick(3,'stew','点下层汤锅慢熬');
  if(this.stock?.tears===1)return pick(3,'tear','再撕一次熟鸡胸');
  if(this.stock?.tears===2&&!this.mixer)return pick(3,'puree','点中层搅拌机');
  if(this.layers.length>0&&this.layers.length<4&&!this.patty&&!this.processing('patty')&&!this.board&&!f)
   return pick(2,'patty','面包已保留，补煎一份肉饼');
  if(this.patty||this.layers.length||this.processing('patty')){
   const layer=this.cfg.layers[this.layers.length];
   if(!layer)return pick(2,'pack','点汉堡装盘');
   if(layer[0]!=='grilled'||this.patty)return pick(2,layer[0],'放'+layer[1]+'，叠第 '+(this.layers.length+1)+' 层');
  }
  const free=!this.board&&!f;
  const next=this.todo();
  if(this.mix.length||this.processing('cubes'))next.unshift(this.nextGarden());
  for(const k of next){
   const rec=this.cfg.recipes[k];
   if(rec.page===0&&free)return pick(0,'raw'+k,'点左边的'+rec.name);
   if(rec.ingredients){
    const missing=rec.ingredients.filter(a=>!this.mix.includes(a));
    if(!missing.length)return pick(1,'mix','点沙拉碗出餐');
    for(const a of missing){
     if(this.bins[a])return pick(1,a,'取一份'+this.cfg.produce[a].name+'入碗');
     if(free&&!this.processing(a))return pick(1,a,a==='cubes'?'点煎肉粒，共用牛肉和煎锅':'点'+this.cfg.produce[a].name+'备料')
    }
   }
   if(this.cfg.produce[k]&&(this.bins[k]||free))return pick(1,k,this.bins[k]?'点'+rec.name+'取一份装盘':'点'+rec.name+'切好存盒');
   if(k==='burger'&&free&&!this.patty&&!this.layers.length&&!this.processing('patty'))return pick(2,'patty','点煎肉饼，共用煎锅');
   if(k==='soup'&&!this.stock)return pick(3,'tear','点左上角的熟鸡胸撕丝');
  }
  if(this.board||f)return here('wait',this.sliced()?'等待空锅':'正在切配');
  if(this.panList().length)return here('wait','正在煎制，可以同时备菜');
  if(this.stock||this.mixer||this.simmer&&!this.simmer.ready)return here('wait','汤柜工作中，可以同时备菜');
  if(this.shipments().some(j=>j.food&&!j.delivered))return here('wait','配送中，开吃后入账');
  if(this.slots.some(f=>f&&this.seats.some(d=>d?.phase==='enter'&&this.needs(d).includes(f.kind))))return here('wait','新客正在入座，稍后送餐');
  if(this.gear.waiter&&this.slots.some(f=>f&&this.seats.some(d=>d?.phase==='in'&&this.needs(d).includes(f.kind))))return here('wait','小火车自动送餐中');
  if(this.slots.some(Boolean))return here('end','暂时没人要这份，可选中丢弃');
  if(this.seats.some(d=>d?.spare))return here('wait','备用餐开吃后入账');
  if(!this.unlockedFood('chicken'))return here('end','等待下一位客人');
  return here('end','已收款，等狗狗吃完啦');
 }
});
Object.assign(HK.View.prototype,{
 nextStep(){const s=this.g.suggestion();return s.key},
 tip(){
  const g=this.g,s=g.suggestion();
  if(!['stop','bowl','heat','heat2','trash'].includes(s.key)&&g.msg)return g.msg.text;
  return s.msg;
 }
});
