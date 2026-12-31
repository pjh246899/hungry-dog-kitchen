// 操作建议只读游戏状态。做法、送餐目标和手势最终都调用同一组游戏命令。
Object.assign(HK.Game.prototype,{
 recipeName(k){const r=this.cfg.recipes[k];return r.long||r.name},
 nextGarden(){
  if(this.mix.includes('carrot'))return 'salad';
  const orders=this.seats.filter(d=>d&&d.phase!=='leave').sort((a,b)=>this.level.safe?a.id-b.id:a.patience-b.patience).flatMap(d=>this.needs(d));
  for(const f of this.slots)if(f&&orders.includes(f.kind))orders.splice(orders.indexOf(f.kind),1);
  return orders.find(k=>k==='salad'||k==='green')||'green';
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
  const pick=(page,key,msg)=>({page,key,msg}),here=(key,msg)=>pick(this.page,key,msg);
  if(this.theft?.phase==='warn')return here('stop','快点红色提示，制止抢食！');
  if(this.canMode)return here('can','点狗狗或拖罐头，恢复 40% 耐心');
  const burnt=this.panList().find(p=>this.burnt(p));
  if(burnt)return pick(0,burnt===this.pan?'pan':'pan2',this.heat(burnt)==='fire'?'先灭火，再丢弃':this.heat(burnt)==='spray'?'正在灭火':'点煎锅丢弃糊掉的肉');
  const ready=this.panList().find(p=>p.ready);
  if(ready&&this.freeSlot()>=0)return pick(0,'bowl',this.readyFor(ready)<=this.r.perfect?'火候正好，点右侧空碗！':'已煎好，点右侧空碗装盘');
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
   if(!this.slots.includes(null)){
    // 用当前和后续订单逐份抵扣，避免把稍后有用的备餐标记为多余。
    const needed=this.seats.filter(d=>d&&d.phase!=='leave').flatMap(d=>this.needs(d));
    for(const [k,order]of this.level.queue.slice(this.next))needed.push(...order,...(this.cfg.cast[k].likes||[]));
    const spare=this.slots.findIndex(food=>{
     const n=needed.indexOf(food.kind);if(n<0)return true;
     needed.splice(n,1);return false;
    });
    if(spare<0)return here('wait','餐架已满，稍等客人空出餐位');
    if(i===spare)return here('trash','这份暂时没人要，可点右侧丢弃');
    return here('slot'+spare,'餐架已满，可选第 '+(spare+1)+' 碗丢弃');
   }
  }
  const steps=[];
  const add=(page,key,msg)=>steps.push(pick(page,key,msg));
  if(this.simmer?.ready)add(3,'ladle','点右边的空碗盛汤');
  if(this.mixer?.ready&&!this.simmer)add(3,'stew','点汤锅，开始慢熬');
  if(this.stock?.ready){
   if(this.stock.tears<2)add(3,'tear','点砧板撕鸡丝，还差 '+(2-this.stock.tears)+' 次');
   else if(!this.mixer)add(3,'puree','点搅拌机打碎鸡丝');
  }
  if(this.board&&!this.sliced()&&this.board.cutAt==null)add(0,'board',this.gear.knife?'点一次，自动切三段':this.board.cuts?'再切一刀':'点砧板两次，切成三段');
  if(this.board&&this.sliced()&&this.freePan())add(0,this.freePan()||'pan','切好了，点煎锅下肉');
  if(this.patty||this.layers.length){
   const layer=this.cfg.layers[this.layers.length];
   if(!layer)add(2,'pack','点完成的汉堡装盘');
   else if(layer[0]!=='grilled'||this.patty?.ready)add(2,layer[0],'点'+layer[1]+'，叠第 '+(this.layers.length+1)+' 层');
  }
  if(this.mixReady()&&(this.mixKind()==='salad'||this.nextGarden()==='green'))add(1,'mix','点沙拉碗出餐，砧板食材会保留');
  else if(this.mixReady()&&this.produce?.cuts===2)add(1,'addExtra',this.produce.fruit?'单独装水果':'点下方加入胡萝卜');
  else if(this.produce){
   const f=this.produce;
   if(f.cuts<2)add(1,'dice','点砧板切'+this.cfg.produce[f.kind].name+'，还差 '+(this.gear.prep?1:2-f.cuts)+' 刀');
   else add(1,'mix',f.fruit?'点右侧空碗装水果':'点右侧的碗加入配料');
  }else if(this.mix.length){
   const need=this.cfg.recipes[this.nextGarden()].ingredients.find(k=>!this.mix.includes(k));
   if(need)add(1,need,'还要加'+this.cfg.produce[need].name);
   else add(1,'mix','配齐了，点沙拉碗出餐');
  }
  const current=steps.find(x=>x.page===this.page);
  if(current)return current;
  // 短暂落刀时在当前台提示下一步，避免半秒内先引导切台又跳回煎锅。
  if(this.page===0&&this.board?.cutAt!=null&&!this.sliced()&&!this.panList().length)
   return here('wait','正在切肉 · 切好后点煎锅');
  if(steps.length)return steps[0];
  for(const k of this.todo()){
   const rec=this.cfg.recipes[k];
   if(rec.page===0&&!this.board)return pick(0,'raw'+k,(this.panList().length?'锅里在煎，先切下一份':this.serial?'下一份，点左边的':'点左边的')+rec.name);
   if(rec.page===1&&!this.produce&&!this.mix.length)return pick(1,rec.ingredients?'cubes':k,rec.ingredients?'点熟牛肉，切成牛肉粒':'点'+rec.name+'，切好装碗');
   if(k==='burger'&&!this.patty&&!this.layers.length)return pick(2,'patty','点生肉饼开始煎制');
   if(k==='soup'&&!this.stock)return pick(3,'boil','点左边锅，先煮鸡胸肉');
  }
  if(this.board&&!this.sliced())return pick(0,'wait','正在切肉 · 切好后点煎锅');
  if(this.panList().length)return pick(0,'wait',this.cleanBowl?'等火候条变绿，点碗装盘':'趁热锅，点右边提前备碗');
  if(this.patty)return pick(2,'wait','等肉饼煎熟，再点锅');
  if(this.stock||this.mixer||this.simmer)return pick(3,'wait','设备运转中，随时可以切台');
  if(this.slots.some(f=>f&&this.seats.some(d=>d?.phase==='enter'&&this.needs(d).includes(f.kind))))return here('wait','新客正在入座，稍后送餐');
  if(this.gear.waiter&&this.slots.some(f=>f&&this.seats.some(d=>d?.phase==='in'&&this.needs(d).includes(f.kind))))return here('wait','服务员自动送餐中');
  if(this.slots.some(Boolean))return here('end','暂时没人要这份，可选中丢弃');
  if(!this.unlockedFood('chicken'))return here('end','下一位进店，解锁鸡肉');
  return here('end','已收款，等狗狗吃完啦');
 }
});
Object.assign(HK.View.prototype,{
 nextStep(){const s=this.g.suggestion();return s.page===this.g.page?s.key:'nav'+s.page},
 tip(){
  const g=this.g,s=g.suggestion();
  if(s.key!=='stop'&&s.key!=='bowl'&&g.msg)return g.msg.text;
  if(s.page!==g.page)return '切到'+g.cfg.counters[s.page]+' · '+s.msg.split('，')[0];
  return s.msg;
 }
});
