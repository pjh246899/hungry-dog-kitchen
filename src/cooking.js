// 切配、加热、装盘三处各自保留对象。每一份肉从取出到进食始终使用同一个 id。
Object.assign(HK.Game.prototype,{
 unlockedFood(k){return this.level.menu.includes(k)&&(k!=='chicken'||this.next>=(this.level.unlockChicken||0))},
 // 三种牛肉做法锁定同一份原料，切配与加热都在共用工位完成。
 prep(k,use=null){
  if(!this.active||!['beef','chicken'].includes(k)||!this.unlockedFood(k))return false;
  if(this.produce?.cuts===2)this.storeCuts();
  if(use&&(k!=='beef'||!['cubes','patty'].includes(use)||!this.uses(use==='cubes'?use:'burger')||this.processing(use)))return false;
  // 刚拿起的普通牛肉也能改做肉饼或沙拉粒，不另取一份。
  if(use&&this.board?.kind==='beef'&&!this.board.use){
   this.board.use=use;this.emit('prep');return true;
  }
  if(this.produce||this.board)return this.notice(this.sliced()&&this.gear.double?'双灶忙，空锅后自动下肉':this.sliced()?'先让砧板上的肉下锅':'先切完砧板上的食材');
  this.board={kind:k,use,id:++this.serial,cuts:0,placed:this.t};
  // 自动切肉机省去点砧板，双灶有空位就接料。
  if(this.gear.auto)this.board.cutAt=Math.max(this.t,this.board.placed+.1);
  this.msg=null;this.emit('prep');return true;
 },
 sliced(){const f=this.board;return !!f?.sliced},
 cut(){
  if(!this.active)return false;
  if(!this.board){this.say('先点左边的食材',.8);return false}
  if(this.sliced()){this.say(this.freePan()?'切好了，点煎锅':'两个锅都在用，先装盘',.85);return false}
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
 panList(){return [this.pan,this.pan2].filter(Boolean)},
 freePan(){return !this.pan?'pan':this.gear.double&&!this.pan2?'pan2':null},
 cook(preferred){
  if(!this.active)return false;
  const key=preferred&&!this[preferred]&&(preferred==='pan'||preferred==='pan2'&&this.gear.double)?preferred:this.freePan();
  if(!key){this.say(this.panList().some(p=>p.ready)?'点熟肉或空碗装盘':'锅都在煎，先切下一份',.85);return false}
  if(!this.sliced()){this.say(this.board?.cutAt!=null?'正在切肉，稍等一下':this.board?'点砧板切成三段':'先取肉，再点一下砧板',.85);return false}
  this[key]=Object.assign(this.board,{start:this.t,ready:false});this.board=this.lastCut=null;
  this.msg=null;this.emit('cook',{kind:this[key].kind});return true;
 },
 readyFor(p){
  if(!p)p=this.panList().filter(p=>p.ready).sort((a,b)=>this.readyFor(b)-this.readyFor(a))[0];
  return p?.ready?Math.max(0,this.t-p.start-this.cfg.recipes[p.kind].time):-1
 },
 updatePans(){
  for(const p of this.panList())if(!p.ready&&this.t-p.start+1e-8>=this.cfg.recipes[p.kind].time){p.ready=true;this.emit('ready')}
  for(const p of this.panList()){
   if(!p.ready||this.burnt(p))continue;
   // 配方原料有独立的去处，永远不按普通牛排入碗。
   if(p.use){
    if(p.use==='cubes')this.bins.cubes+=2;
    else this.patty=p;
    this[p===this.pan?'pan':'pan2']=null;continue;
   }
   // 自动装盘机立即入碗；不粘锅在三秒后把尚未取走的熟肉移入保温位。
   if(this.gear.autoPlate){if(this.freeSlot()>=0)this.take(p)}
   else if(this.gear.nonstick&&this.readyFor(p)>=3&&this.slots.length>this.r.slots){
    const warm=this.slots.length-1;
    if(!this.slots[warm]&&!this.shipments().some(j=>j?.type==='serve'&&!j.delivered&&j.source===warm))this.take(p,warm)
   }
  }
 },
 // 双灶优先收离烧糊最近的一份，另一锅的焦肉单独处理。
 readyMeat(){
  return this.panList().filter(p=>p.ready&&!p.use&&!this.burnt(p)).sort((a,b)=>this.readyFor(b)-this.readyFor(a))[0]
 },
 setBowl(){
  if(!this.active)return false;
  const p=this.readyMeat();if(p)return this.take(p);
  if(this.burnt())return this.notice('焦肉不能装盘，点焦锅处理');
  if(!this.cleanBowl){this.cleanBowl=true;this.bowlAt=this.t;this.emit('ceramic')}
  this.say(this.panList().length?'空碗就位，煎好后再点这里':'碗已备好，随时可以装盘',.9);return true;
 },
 take(p,destination){
  if(!p)p=this.panList().filter(p=>p.ready).sort((a,b)=>this.readyFor(b)-this.readyFor(a))[0];
  if(p&&this.burnt(p))return this.clearPan(p);if(!this.active||!p?.ready||p.use||!this.panList().includes(p))return false;
  const i=this.freeSlot(destination);
  if(i<0){this.say('出餐台已满，先送一碗');return false}
  const f=p;f.perfect=this.readyFor(p)<=this.r.perfect+.0001;
  if(f.perfect){this.perfects++;this.emit('perfect')}
  if(this.pan===p)this.pan=null;else this.pan2=null;
  this.cleanBowl=false;return this.plate(f,destination!=null?P.rack[destination]:1110,destination);
 },
 // 仅一碗时允许直接点顾客。多碗必须先显式选中，避免自动改变玩家的决定。
 single(){return this.slots.filter(Boolean).length===1?this.slots.findIndex(Boolean):-1},
 select(i){
  if(!this.active||!this.slots[i])return false;
  if(this.gear.waiter&&!this.trial&&!this.job){
   const d=this.seats.filter(d=>d?.phase==='in'&&this.promised(d).length<2&&this.needs(d).includes(this.slots[i].kind)).sort((a,b)=>Number(!!a.eating)-Number(!!b.eating)||a.patience-b.patience)[0];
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
  const burnt=this.panList().find(p=>this.burnt(p));if(burnt)return this.clearPan(burnt);
  if((this.lastBoard===1||!this.board)&&(this.produce||this.mix.length))return this.undoStation();
  if(this.board){
   // 取消未上锅的肉饼时，已垫好的面包和配菜保留，允许重取。
   if(this.board.cuts)this.charge(this.board);
   this.board=this.lastCut=null;this.say('砧板已清空',.7);return true
  }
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
  for(const food of [...this.slots,...this.panList(),this.board,...this.inProgress(meals)])if(food&&!food.use){
   const at=meals.indexOf(food.kind);if(at>=0)meals.splice(at,1);
  }
  return meals.length&&!this.unlockedFood(meals[0])?[]:meals.filter(k=>this.unlockedFood(k));
 }
});
