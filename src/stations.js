// 独立工位共用一套固定步长时钟。切换视野只改 page，不会暂停制作或重置原料。
Object.assign(HK.Game.prototype,{
 initStations(){
  this.clearCounters();this.page=this.trial?([3,2,1,0].find(p=>this.available(p))??0):0;this.slide=null;
  this.cans=this.trial?1:this.canUnlocked()?this.wallet.cans:0;this.canMode=false;this.awarded=0;this.used=0;this.bonus=null;
 },
 canUnlocked(){return !!this.wallet.best[3]},
 clearCounters(){
  this.produce=this.patty=this.stock=this.mixer=this.simmer=null;
  this.mix=[];this.layers=[];this.layerAt=-10;this.diceAt=-10;this.mixAt=-10;
 },
 available(p){return this.level.menu.some(k=>this.cfg.recipes[k].page===p)},
 go(p,swipe=false){
  if(!this.active||!this.available(p))return this.notice('下个工位还没解锁');
  if(p===this.page)return false;
  this.slide=swipe?{from:this.page,at:this.t}:null;this.page=p;this.msg=null;this.emit('switch');return true;
 },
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
  if(this.slide&&this.t-this.slide.at>.21)this.slide=null;
 },
 hasScent(d){
  const needs=this.needs(d);
  return this.panList().some(p=>needs.includes(p.kind))||(this.patty&&needs.includes('burger'))||(this.simmer&&needs.includes('soup'));
 },
 // 扣除正在做的餐，避免重复引导；不把同一份肉饼和半成品汉堡算两次。
 inProgress(meals){
  const work=[this.simmer,this.mixer,this.stock].filter(Boolean);
  if(this.patty||this.layers.length)work.push({kind:'burger'});
  if(this.produce?.fruit)work.push(this.produce);
  if(this.mixReady())work.push({kind:this.mixKind()});
  else if(this.mix.length||this.produce&&!this.produce.fruit)work.push({kind:this.mix.includes('carrot')||this.produce?.kind==='carrot'?'salad':meals.find(k=>k==='salad'||k==='green')||'salad'});
  return work;
 },
 plate(f,origin,prefer){
  if(!this.active)return false;
  const i=this.freeSlot(prefer);if(i<0)return this.notice('出餐台已满，先送一碗');
  this.slots[i]=f;this.plating={at:this.t,slot:i,food:f,origin};this.msg=null;
  this.emit('take',{slot:i});return true;
 },
 pickProduce(kind){
  const item=this.cfg.produce[kind];
  if(!this.active||!item)return false;
  if(!this.unlockedFood(item.fruit?kind:kind==='carrot'?'salad':'green'))return this.notice('这关不用'+item.name);
  if(this.produce?.cuts)return this.notice('先把砧板上的食材装碗');
  if(this.mix.includes(kind))return this.notice('碗里已经有'+item.name+'了');
  this.produce={kind,id:++this.serial,fruit:!!item.fruit,cuts:0,placed:this.t};
  this.msg=null;this.emit('prep');return true;
 },
 dice(){
  if(!this.active)return false;
  const f=this.produce;if(!f)return this.notice('先点左侧的食材');
  if(f.cuts>=2)return this.notice('已切好，点右边的碗');
  f.cuts=this.gear.prep?2:f.cuts+1;this.diceAt=this.t;this.msg=null;this.emit('cut',{n:f.cuts});return true;
 },
 addProduce(){
  if(!this.active)return false;
  const f=this.produce;
  if(this.mixReady()&&(!f||f.cuts<2))return this.finishMix();
  if(!f)return this.mix.length?this.finishMix():this.notice('选果蔬，再切两刀');
  if(f.cuts<2)return this.notice('还要切 '+(2-f.cuts)+' 刀');
  if(f.fruit){if(!this.plate(f,1190))return false}
  else{this.mix.push(f.kind);this.mixAt=this.t;this.emit('ceramic');this.msg=null}
  this.produce=null;return true;
 },
 mixKind(){return this.mix.includes('carrot')?'salad':'green'},
 // 出餐只读取碗内配方。砧板上切好的原料可以留给下一碗。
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
  if(this.patty||this.layers.length>=4)return this.notice('先完成手上的汉堡');
  return this.startTimer('patty',{kind:'burger',id:++this.serial});
 },
 layer(k){
  if(!this.active||!this.unlockedFood('burger'))return false;
  const next=this.cfg.layers[this.layers.length];
  if(!next)return this.notice('汉堡完成，点餐盘出餐');
  if(!this.patty&&this.layers.length<4)return this.notice('先点生肉饼下锅');
  if(next[0]!==k)return this.notice('下一层放'+next[1]);
  if(k==='grilled'){
   if(!this.patty.ready)return this.notice('肉饼还没熟');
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
 boil(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(this.stock)return this.notice(this.stock.ready?'点砧板撕鸡丝':'鸡肉正在水煮');
  return this.startTimer('stock',{kind:'soup',id:++this.serial,tears:0});
 },
 tear(){
  if(!this.active)return false;
  if(!this.stock?.ready)return this.notice('先把鸡胸肉煮熟');
  if(this.stock.tears===2)return this.notice('撕好了，点搅拌机');
  this.stock.tears++;this.stock.tearAt=this.t;this.msg=null;this.emit('tear');return true;
 },
 puree(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(this.mixer)return this.notice(this.mixer.ready?'点右边的锅熬汤':'正在搅拌鸡丝');
  if(this.stock?.tears!==2)return this.notice('先把熟鸡肉撕成丝');
  this.startTimer('mixer',this.stock,'blend');this.stock=null;return true;
 },
 stew(){
  if(!this.active||!this.unlockedFood('soup'))return false;
  if(this.simmer)return this.notice(this.simmer.ready?'点右侧餐碗盛汤':'鸡肉汤慢熬中');
  if(!this.mixer?.ready)return this.notice('搅拌完成才能熬汤');
  this.startTimer('simmer',this.mixer);this.mixer=null;return true;
 },
 ladle(){
  if(!this.active||!this.simmer?.ready)return this.notice('先把鸡汤熬好');
  if(!this.plate(this.simmer,1290))return false;
  this.simmer=null;return true;
 },
 undoStation(){
  if(this.page===1){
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
