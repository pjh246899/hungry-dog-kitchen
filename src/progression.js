// 永久升级与耗材。价格和开放关卡保持与平衡表一致。
HK.items=[
 ['knife','一键切肉刀',1,20,'点一次砧板，自动切三段'],
 ['pan','快热煎锅',2,30,'牛肉 2.4 秒 · 鸡肉 2.1 秒'],
 ['waiter','送餐小火车',4,60,'自动装车 · 优先送给最急的一桌'],
 ['prep','自动备料板',5,40,'蔬果自动切 · 每盒存 3 份'],
 ['plate','青瓷餐盘',3,25,'出餐位 +1 · 仅可原价退一次'],
 ['can','耐心罐头',4,15,'补充 40% 耐心 · 上限 3 罐'],
 ['auto','自动切肉机',6,50,'取肉即切 · 含肉饼和牛肉粒','knife'],
 ['nonstick','不粘锅底',7,50,'安全时间 +3 秒 · 三秒后移入保温位'],
 ['double','双灶煎锅',8,75,'切好自动下锅 · 双灶并行'],
 ['mixer','联动搅拌机',10,65,'撕一次 · 自动搅打入锅'],
 ['skilled','双盘小火车',11,85,'每趟最多两盘 · 分送两桌','waiter'],
 ['stockpot','大容量汤锅',11,75,'每锅 2 → 4 碗 · 慢熬 2 秒'],
 ['autoPlate','自动装盘机',12,120,'煎肉、汉堡自动装盘 · 按单盛汤'],
 ['senior','特快小火车',13,140,'双盘快线 · 首站只需 0.58 秒','skilled']
];
Object.assign(HK.Wallet.prototype,{
 buy(i){
  const [key,,level,cost,,requires]=HK.items[i];
  if(!this.best[level-1]||requires&&!this.gear[requires])return false;
  if(key==='plate'&&this.gear.plate&&!this.gear.returned){
   delete this.gear.plate;this.gear.returned=true;this.coins+=cost;
  }else{
   if(this.coins<cost||this.gear[key]||key==='can'&&this.cans>=3)return false;
   this.coins-=cost;if(key==='can')this.cans++;else this.gear[key]=true;
  }
  this.save();return true;
 }
});
Object.assign(HK.Game.prototype,{
 // 派送尚未到桌时保留原位，超时退回的餐不会覆盖新成品。
 freeSlot(prefer){
  const free=i=>!this.slots[i]&&!this.shipments().some(j=>j?.type==='serve'&&!j.delivered&&j.source===i);
  if(Number.isInteger(prefer))return free(prefer)?prefer:-1;
  return this.slots.findIndex((f,i)=>free(i))
 },
 recount(){this.earned=Math.max(0,this.sales+this.tips-this.waste)},
 cost(f){return Math.ceil((this.cfg.prices[f?.kind]||10)/4)},
 charge(f){
  if(!f||f.charged)return;
  f.charged=true;const cost=this.cost(f);
  this.waste+=cost;this.recount();this.breakChain();this.lossText={at:this.t,cost};
 },
 burnAfter(){return 5+(this.gear.nonstick?3:0)},
 fireAfter(){return 9+(this.gear.nonstick?3:0)},
 burnt(p){if(!p)return this.panList().some(p=>this.burnt(p));return !this.trial&&this.index>=2&&this.readyFor(p)>=this.burnAfter()-1e-8},
 heat(p){
  if(!p)p=this.panList().find(p=>this.heat(p));
  if(!p||!this.burnt(p))return '';
  if(p.outAt)return this.t+1e-8>=p.outAt?'trash':'spray';
  return this.index>=4&&this.readyFor(p)>=this.fireAfter()-1e-8?'fire':'trash'
 },
 panLabel(p){
  if(!p)p=this.panList().find(p=>p.ready);
  const age=this.readyFor(p),h=this.heat(p);
  if(h==='fire')return '点灭火器';
  if(h==='spray')return '灭火中…';
  if(h==='trash')return this.index>=4&&!p?.outAt?'糊了 · '+Math.ceil(this.fireAfter()-age)+'秒起火':'点锅丢弃';
  if(age>=3&&this.index>=2&&!this.trial)return Math.max(.1,this.burnAfter()-age).toFixed(1)+' 秒后糊';
  return age<=this.r.perfect?'完美火候！':'已熟 · 快装盘';
 },
 clearPan(p){
  if(!p)p=this.panList().find(p=>this.burnt(p));
  if(!this.active||!p||!this.burnt(p))return false;
  if(this.heat(p)==='fire'){p.outAt=this.t+1;this.emit('stop');return true}
  if(this.heat(p)==='spray')return false;
  this.charge(p);if(this.pan===p)this.pan=null;else this.pan2=null;this.say('已清锅，可以重新煎肉');return true
 },
 // 重开、正常结束和提前收摊共用一次性结算，首通奖励只进钱包。
 cashOut(completed){
  if(this.closed)return;
  this.closed=true;
  if(this.trial){this.stars=completed?3:0;return}
  for(const p of this.panList())if(this.burnt(p))this.charge(p);
  this.stars=completed?this.level.goals.filter(x=>this.earned>=x).length:0;
  this.bonusCoins=this.stars&&!this.wallet.best[this.index]?10:0;
  this.wallet.coins+=this.earned+this.bonusCoins;
  if(this.stars)this.wallet.record(this.index,this.stars);else this.wallet.save();
 }
});
// 使用原版画布、按钮和绘图方法。厨房热区保持在原来的坐标。
Object.assign(HK.View.prototype,{
 heatHud(){
  const {g,t}=this;
  if(g.trial)return;
  this.panel(18,218,179,113,true,21);
  const tier=g.level.goals.filter(goal=>g.earned>=goal).length;
  const goal=tier===3?'三星已达成':(tier?['','二星','三星'][tier]:'过关')+'还差 '+(g.level.goals[tier]-g.earned)+' 币';
  this.text(goal,107,241,20,'#fff4cc',800,162);
  for(let k=0;k<3;k++){
   this.star(56+k*51,275,16,g.earned>=g.level.goals[k]);
   this.text(g.level.goals[k],56+k*51,308,22,'#fff9cf');
  }
  if(g.lossText&&t-g.lossText.at<1.45)this.text('丢弃 −'+g.lossText.cost+' 币',1324,306,28,'#ad2915',800,210,'#fff6dd');
 }
});

// 只推荐已开放且缺少的设备。开局、结算与商城使用同一条建议，不改通关条件。
HK.recommendGear=(w,index)=>{
 const level=HK.config.levels[index],keys=[];
 if(!level)return null;
 if(level.duration)keys.push('double','waiter','auto','pan','autoPlate','skilled','senior');
 if(index>=8)keys.push('double');
 if(index>=4)keys.push('waiter');
 if(index>=12)keys.push('autoPlate');
 if(level.menu.includes('soup')){
  keys.push('mixer');
  if(level.queue.reduce((sum,[,order])=>sum+order.filter(k=>k==='soup').length,0)>2)keys.push('stockpot');
 }
 if(level.menu.some(k=>HK.config.recipes[k].page===1))keys.push('prep');
 if(level.seats>=4)keys.push('skilled');
 keys.push('knife','pan','auto','nonstick');
 for(const k of keys){
  let item=HK.items.find(a=>a[0]===k);
  if(w.gear[k]||!w.best[item[2]-1])continue;
  if(item[5]&&!w.gear[item[5]])item=HK.items.find(a=>a[0]===item[5]);
  if(!w.best[item[2]-1])continue;
  const [key,name,,price]=item;
  return {key,name,price,missing:Math.max(0,price-w.coins),i:HK.items.indexOf(item)}
 }
 return null;
};
