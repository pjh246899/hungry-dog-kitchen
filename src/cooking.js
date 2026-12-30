// 切配、加热、装盘三处各自保留对象。每一份肉从取出到进食始终使用同一个 id。
Object.assign(HK.Game.prototype,{
 unlockedFood(k){return this.level.menu.includes(k)&&(k!=='chicken'||this.next>=(this.level.unlockChicken||0))},
 prep(k){
  if(!this.active||!['beef','chicken'].includes(k)||!this.unlockedFood(k)){if(this.active)this.say('第 2 关开放鸡肉',1.2);return false}
  if(this.board?.kind===k){this.say(this.sliced()?'点煎锅下肉':'点砧板切肉',.85);return false}
  if(this.board?.cuts||this.board?.cutAt!=null){this.say('砧板还有肉，先下锅或点右侧退料',1.25);return false}
  this.board={kind:k,id:++this.serial,cuts:0,placed:this.t};this.msg=null;this.emit('prep');return true;
 },
 sliced(){const f=this.board;return !!f?.sliced},
 cut(){
  if(!this.active)return false;
  if(!this.board){this.say('先点左边的食材',.8);return false}
  if(this.sliced()){this.say(this.pan?'已切好，这锅装盘后再下锅':'切好了，点煎锅',.85);return false}
  // 手动每次一刀，升级后由营业时钟驱动两次落刀。
  if(this.board.cutAt!=null)return false;
  if(!this.gear.knife){
   const f=this.board;f.cuts++;f.sliced=f.cuts===2;this.lastCut={at:this.t,n:f.cuts,id:f.id};this.emit('cut',{n:f.cuts,id:f.id,meat:true});this.msg=null;return true
  }
  this.board.cutAt=Math.max(this.t,this.board.placed+.1);
  this.lastCut=null;this.msg=null;return true;
 },
 updateBlade(){
  const f=this.board;if(!f||f.sliced||f.cutAt==null)return;
  const dt=this.t-f.cutAt+1e-8;
  while(f.cuts<this.cfg.recipes[f.kind].cuts&&dt>=this.r.bladeTimes[f.cuts]){
   f.cuts++;this.lastCut={at:this.t,n:f.cuts,id:f.id};
   this.emit('cut',{n:f.cuts,id:f.id,meat:true});
  }
  if(dt>=this.r.cutTime)f.sliced=true;
 },
 cook(){
  if(!this.active)return false;
  if(this.pan){this.say(this.pan.ready?'点空碗装盘':'锅还在煎，先切下一份',.85);return false}
  if(!this.sliced()){this.say(this.board?.cutAt!=null?'正在切肉，稍等一下':this.board?'点砧板切成三段':'先取肉，再点一下砧板',.85);return false}
  this.pan=Object.assign(this.board,{start:this.t,ready:false});this.board=this.lastCut=null;
  this.msg=null;this.emit('cook',{kind:this.pan.kind});return true;
 },
 readyFor(){return this.pan?.ready?Math.max(0,this.t-this.pan.start-this.cfg.recipes[this.pan.kind].time):-1},
 setBowl(){
  if(!this.active)return false;
  if(this.burnt())return this.notice('先处理煎锅，糊掉的肉不能装盘');if(this.pan?.ready)return this.take();
  if(!this.cleanBowl){this.cleanBowl=true;this.bowlAt=this.t;this.emit('ceramic')}
  this.say(this.pan?'空碗就位，煎好后再点这里':'碗已备好，随时可以装盘',.9);return true;
 },
 take(){
  if(this.burnt())return this.clearPan();if(!this.active||!this.pan?.ready)return false;
  const i=this.freeSlot();
  if(i<0){this.say('出餐台已满，先送一碗');return false}
  const f=this.pan;
  f.perfect=this.readyFor()<=this.r.perfect+.0001;
  if(f.perfect){this.perfects++;this.emit('perfect')}
  this.pan=null;this.cleanBowl=false;return this.plate(f,1110);
 },
 // 仅一碗时允许直接点顾客。多碗必须先显式选中，避免自动改变玩家的决定。
 single(){return this.slots.filter(Boolean).length===1?this.slots.findIndex(Boolean):-1},
 select(i){
  if(!this.active||!this.slots[i])return false;
  if(this.gear.waiter&&!this.trial){
   const d=this.seats.filter(d=>d?.phase==='in'&&this.needs(d).includes(this.slots[i].kind)).sort((a,b)=>a.patience-b.patience)[0];
   if(d){this.canMode=false;this.selected=i;return this.serve(d.seat)}
  }
  this.canMode=false;this.selected=this.selected===i?-1:i;this.msg=null;return true;
 },
 deliver(i){
  if(!this.active)return false;
  if(this.theft?.actor===this.seats[i]&&this.intervene(i))return true;
  if(this.canMode)return this.giveCan(i);
  const auto=this.selected<0;
  if(auto){
   const iOnly=this.single(),d=this.seats[i],meal=this.slots[iOnly];
   // 快捷手势只直送匹配的餐。先点餐碗再点顾客时，仍按原有错单规则执行。
   if(meal&&d&&!this.forecast(d,[...this.promised(d),meal]).ok){
    this.breakChain();this.say('口味不符，点绿色标记的客人',1);return false;
   }
   this.selected=iOnly;
  }
  const ok=this.serve(i);if(!ok&&auto)this.selected=-1;return ok;
 },
 discard(){
  if(!this.active)return false;
  if(this.selected>=0){this.charge(this.slots[this.selected]);this.slots[this.selected]=null;this.selected=-1;this.say('已清空选中的一碗',.8);return true}
  if(this.page!==0)return this.undoStation();
  if(this.burnt())return this.clearPan();if(this.board){if(this.board.cuts)this.charge(this.board);this.board=this.lastCut=null;this.say('砧板已清空',.7);return true}
  this.say('先选中要丢弃的餐碗',1);return false;
 },
 breakChain(){this.chainEnd=0;this.chain=0},
 recordServe(d,food){
  if(this.paidIds.has(food.id))return;this.paidIds.add(food.id);this.chain=(this.chain<5&&this.t<=this.chainEnd+1e-8?this.chain:0)+1;
  const price=this.cfg.prices[food.kind],tip=[0,1,2,3,5][this.chain-1];
  this.sales+=price;this.tips+=tip;this.recount();this.float(d,'+'+price+(tip?' 小费 +'+tip:''),'#905111');this.emit('paid',{id:d.id});
  this.chainEnd=this.t+this.level.comboTime;this.bestChain=Math.max(this.bestChain,this.chain);
  if(this.chain%this.r.canEvery===0)this.earnCan();
  d.pleased=this.t;this.flash={at:this.t,n:this.chain,id:d.id};
  if(this.chain>1)this.emit('combo',{n:this.chain});
 },
 // 已在吃、已送出、备用中的餐都不再重复推荐。按耐心排序，只给提示，不代替派单。
 needs(d){
  const result=this.forecast(d,this.promised(d)),items=result.left.slice();
  if(d.refill&&result.sat+items.length*50<d.target)items.push(d.likes[0]);
  return items;
 },
 todo(){
  const dogs=this.seats.filter(d=>d&&d.phase!=='leave').sort((a,b)=>this.level.safe?a.id-b.id:a.patience-b.patience);
  const queue=dogs.flatMap(d=>this.needs(d));
  const future=this.level.queue.slice(this.next).flatMap(([k,order])=>[...order,...(this.cfg.cast[k].likes||[])]);
  const meals=queue.concat(future);
  for(const food of [...this.slots,this.pan,this.board,...this.inProgress(meals)])if(food){
   const at=meals.indexOf(food.kind);if(at>=0)meals.splice(at,1);
  }
  // 初次解锁鸡肉前，避免越过第三位客人引导玩家占住砧板。
  return meals.length&&!this.unlockedFood(meals[0])?[]:meals.filter(k=>this.unlockedFood(k));
 }
});
