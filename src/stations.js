// 独立工位共用一套固定步长时钟。focus 只用于决定提示顺序和撤回目标。
Object.assign(HK.Game.prototype,{
 initStations(){
  this.clearCounters();this.focus=0;this.lastBoard=0;
  this.cans=this.trial?1:this.canUnlocked()?this.wallet.cans:0;this.canMode=false;this.awarded=0;this.used=0;this.bonus=null;
 },
 canUnlocked(){return !!this.wallet.best[3]},
 clearCounters(){
  this.produce=this.patty=this.stock=this.mixer=this.simmer=null;
  this.bins=Object.fromEntries(Object.keys(this.cfg.produce).map(k=>[k,0]));
  this.mix=[];this.layers=[];this.layerAt=-10;this.diceAt=-10;this.mixAt=-10;
 },
 available(p){return this.level.menu.some(k=>this.cfg.recipes[k].page===p)},
 notice(text){if(this.active)this.say(text,1.1);return false},
 // 每台设备单独占有一份食物。同时搅拌第二份和慢熬第一份不会串单。
 startTimer(name,f,sound='cook'){
  const time=name==='mixer'&&this.gear.mixer?1:name==='simmer'&&this.gear.stockpot?2:this.r.times[name];
  const task={...f,start:this.t,time,ready:false};
  this[name]=task;this.msg=null;this.emit(sound);return true;
 },
 updateStations(){
  for(const k of Object.keys(this.r.times)){
   const a=this[k];if(!a||a.ready||this.t-a.start+1e-8<a.time)continue;
   a.ready=true;this.emit('ready',{machine:k});
  }
  const f=this.produce;
  if(f&&this.gear.prep&&f.cuts<2&&this.t-f.placed>=this.r.bladeTimes[f.cuts])this.dice(true);
  if(f?.cuts===2&&this.t-this.diceAt>=.17)this.storeCuts();
  if(this.gear.mixer){
   if(this.stock?.tears===2&&!this.mixer)this.puree();
   if(this.mixer?.ready&&!this.simmer)this.stew();
  }
  if(this.gear.autoPlate&&this.freeSlot()>=0){
   if(this.layers.length===5)this.packBurger();
   else if(this.simmer?.ready&&this.soupDemand()>0)this.ladle();
  }
 },
 processing(use){return [this.board,...this.panList()].some(f=>f?.use===use)},
 soupDemand(){
  // 只盛当前订单需要的碗数，预留、在途和架上的汤都扣除。
  return this.seats.filter(d=>d&&d.phase!=='leave').flatMap(d=>this.needs(d)).filter(k=>k==='soup').length-this.slots.filter(f=>f?.kind==='soup').length
 },
 hasScent(d){
  const needs=this.needs(d);
  return this.panList().some(p=>needs.includes(p.kind))||(this.patty&&needs.includes('burger'))||(this.simmer&&needs.includes('soup'));
 },
 // 扣除正在做的餐，避免重复引导；不把同一份肉饼和半成品汉堡算两次。
 inProgress(){
  const work=[];
  for(const a of [this.simmer,this.mixer,this.stock])if(a)
   for(let i=0;i<(a.left??this.capacity());i++)work.push({kind:'soup'});
  if(this.patty||this.layers.length||this.processing('patty'))work.push({kind:'burger'});
  if(this.produce?.fruit)work.push(this.produce);
  if(this.mix.length||this.processing('cubes'))work.push({kind:this.nextGarden()});
  return work;
 },
 plate(f,origin,prefer){
  if(!this.active)return false;
  const i=this.freeSlot(prefer);if(i<0)return this.notice('出餐台已满，先送一碗');
  this.slots[i]=f;this.plating={at:this.t,slot:i,food:f,origin};this.msg=null;
  this.emit('take',{slot:i});return true;
 },
 uses(k){return this.level.menu.some(d=>d===k||this.cfg.recipes[d].ingredients?.includes(k))},
 storeCuts(){
  const f=this.produce;if(!f||f.cuts!==2)return false;
  this.bins[f.kind]+=this.gear.prep?3:2;this.produce=null;return true;
 },
 pickProduce(kind){
  const item=this.cfg.produce[kind];
  if(!this.active||!item||!this.uses(kind))return false;
  this.storeCuts();
  if(this.mix.includes(kind)){
   // 同一份配料再次点选可退回原盒，不移动已出餐的成品。
   this.mix.splice(this.mix.indexOf(kind),1);this.bins[kind]++;
   this.say(item.name+'已放回备料盒',.8);this.emit('ceramic');return true;
  }
  if(this.bins[kind]){
   // 先装盘成功再扣份数。同一盒库存分出来的碗各有独立收款编号。
   if(item.fruit){
    if(!this.plate({kind,id:++this.serial},910))return false;
   }else{this.mix.push(kind);this.mixAt=this.t;this.emit('ceramic');this.msg=null;
    if(kind==='carrot'&&this.unlockedFood('green'))this.say('再点胡萝卜可退回',.85)}
   this.bins[kind]--;return true;
  }
  if(kind==='cubes'){
   if(this.processing(kind))return this.notice('这份牛肉正在切煎');
   return this.prep('beef','cubes')
  }
  if(this.produce||this.board)return this.notice('先完成砧板上的切配');
  this.produce={kind,id:++this.serial,fruit:!!item.fruit,cuts:0,placed:this.t};
  this.msg=null;this.emit('prep');return true;
 },
 dice(automatic=false){
  const f=this.produce;if(!this.active||!f||f.cuts>=2||this.gear.prep&&!automatic)return false;
  f.cuts++;this.diceAt=this.t;this.msg=null;this.emit('cut',{n:f.cuts});return true;
 },
 mixKind(){return this.mix.includes('carrot')||!this.unlockedFood('green')?'salad':'green'},
 mixReady(){return this.cfg.recipes[this.mixKind()].ingredients.every(k=>this.mix.includes(k))},
 finishMix(){
  if(!this.active)return false;
  const kind=this.mixKind(),missing=this.cfg.recipes[kind].ingredients.filter(k=>!this.mix.includes(k));
  if(missing.length)return this.notice('沙拉还缺'+missing.map(k=>this.cfg.produce[k].name).join('和'));
  if(!this.plate({id:++this.serial,kind,ingredients:[...this.mix]},1190))return false;
  this.mix=[];return true;
 },
 startPatty(){
  if(!this.active||!this.unlockedFood('burger'))return false;
  if(this.patty||this.layers.length>=4||this.processing('patty'))return this.notice('先完成手上的汉堡');
  return this.prep('beef','patty');
 },
 layer(k){
  if(!this.active||!this.unlockedFood('burger'))return false;
  const next=this.cfg.layers[this.layers.length];
  if(!next)return this.notice('汉堡完成，点餐盘出餐');
  if(!this.patty&&!this.processing('patty')&&this.layers.length<4)return this.notice('先点肉饼备料');
  if(next[0]!==k)return this.notice('下一层放'+next[1]);
  if(k==='grilled'){
   if(!this.patty?.ready)return this.notice('肉饼还没熟');
   this.burgerId=this.patty.id;this.patty=null;
  }
  this.layers.push(k);this.layerAt=this.t;this.msg=null;this.emit('layer');return true;
 },
 packBurger(){
  if(!this.active||!this.unlockedFood('burger'))return false;
  if(this.layers.length!==5)return this.notice('请按顺序叠满五层');
  if(!this.plate({id:this.burgerId,kind:'burger',layers:[...this.layers]},1185))return false;
  this.layers=[];return true;
 },
 // 从熟鸡胸开始，同一锅可以跨桌分装。
 capacity(){return this.gear.stockpot?4:2},
 tear(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(!this.stock)this.stock={kind:'soup',id:++this.serial,tears:0};
  if(this.stock.tears===2)return this.notice('鸡丝备好，等待搅拌');
  this.stock.tears+=this.gear.mixer?2:1;this.stock.tearAt=this.t;this.msg=null;this.emit('tear');return true;
 },
 puree(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(this.mixer)return this.notice(this.mixer.ready?'点下方汤锅慢熬':'正在搅拌鸡丝');
  if(this.stock?.tears!==2)return this.notice('先把熟鸡肉撕成丝');
  this.startTimer('mixer',this.stock,'blend');this.stock=null;return true;
 },
 stew(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(this.simmer)return this.notice(this.simmer.ready?'点汤锅盛汤':'鸡肉汤慢熬中');
  if(!this.mixer?.ready)return this.notice('搅拌完成才能熬汤');
  this.startTimer('simmer',{...this.mixer,left:this.capacity()});this.mixer=null;return true;
 },
 ladle(){
  if(!this.active||!this.simmer?.ready)return this.notice('先把鸡汤熬好');
  if(!this.plate({kind:'soup',id:++this.serial,batch:this.simmer.id},180))return false;
  if(--this.simmer.left===0)this.simmer=null;
  return true;
 },
 undoStation(){
  if(this.produce||this.mix.length){
   if(this.produce){if(this.produce.cuts)this.charge(this.produce);this.produce=null;}
   else if(this.mix.length){this.charge({kind:this.mixKind()});this.mix=[]}
   else return this.notice('先选中要丢弃的餐碗');
   this.say('已撤回最近的食材',.7);return true;
  }
  return this.notice('点选出餐架的碗，再丢弃');
 },
 saveCans(){if(!this.trial){this.wallet.cans=this.cans;this.wallet.save()}},
 earnCan(){
  const full=this.cans>=this.r.canLimit;
  if(!full){this.cans++;this.awarded++;this.saveCans()}
  this.bonus={at:this.t,full};this.emit('bonus');
 },
 chooseCan(){
  if(!this.active||!this.canUnlocked())return false;
  if(!this.cans)return this.notice('每 5 连送奖励 1 个罐头');
  this.canMode=!this.canMode;this.selected=-1;this.msg=null;this.emit('select');return true;
 },
 giveCan(i){
  const d=this.seats[i];
  if(!this.active||!this.canUnlocked()||!this.canMode||!this.cans||d?.phase!=='in')return false;
  if(d.eating||this.pending(d).length)return this.notice('它已有餐，选正在等待的客人');
  if(d.patience>=d.max-.001)return this.notice('耐心已满，罐头已保留');
  const gain=Math.min(d.max-d.patience,d.max*this.r.canRestore);
  d.patience+=gain;this.syncMood(d);
  d.tinAt=d.pleased=this.t;this.cans--;this.used++;this.canMode=false;this.saveCans();
  this.emit('tin');this.float(d,'耐心 +'+gain.toFixed(1)+'秒');this.msg=null;return true;
 }
});
