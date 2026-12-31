// 永久升级与耗材。价格和开放关卡保持与平衡表一致。
HK.items=[
 ['knife','一键切肉刀',1,20,'点一次砧板，自动切三段'],
 ['pan','快热煎锅',2,30,'牛肉 2.4 秒 · 鸡肉 2.1 秒'],
 ['waiter','送餐小火车',4,60,'自动装车 · 优先送给最急的一桌'],
 ['prep','蔬果切配器',5,40,'水果、沙拉配料只需切一次'],
 ['plate','青瓷餐盘',3,25,'出餐位 +1 · 仅可原价退一次'],
 ['can','耐心罐头',4,15,'补充 40% 耐心 · 上限 3 罐'],
 ['auto','自动切肉机',6,50,'选肉后自动切三段 · 仍由玩家点锅','knife'],
 ['nonstick','不粘锅底',7,50,'安全时间 +3 秒 · 三秒后移入保温位'],
 ['double','双灶煎锅',8,75,'煎肉台同时煎两份肉'],
 ['mixer','高速搅拌机',10,65,'鸡丝搅打 1.8 → 1 秒'],
 ['skilled','快速小火车',11,85,'取送及返回 1.5 → 1.15 秒','waiter'],
 ['stockpot','高效汤锅',11,75,'慢熬 3.2 → 2 秒'],
 ['autoPlate','自动装盘机',12,120,'熟肉自动入碗 · 架满用保温位'],
 ['senior','特快小火车',13,140,'取送及返回 1.15 → 0.92 秒','skilled']
];
Object.assign(HK.Wallet.prototype,{
 buy(i){
  const [key,,level,cost,,requires]=HK.items[i];
  if(!this.best[level-1]||requires&&!this.gear[requires])return false;
  if(key==='plate'&&this.gear.plate&&!this.gear.returned){
   delete this.gear.plate;this.gear.returned=true;this.coins+=cost;this.logEntry('退回'+HK.items[i][1],cost);
  }else{
   if(this.coins<cost||this.gear[key]||key==='can'&&this.cans>=3)return false;
   this.coins-=cost;this.logEntry(HK.items[i][1],-cost);if(key==='can')this.cans++;else this.gear[key]=true;
  }
  this.save();return true;
 }
});
Object.assign(HK.Game.prototype,{
 // 派送尚未到桌时保留原位，超时退回的餐不会覆盖新成品。
 freeSlot(prefer){
  const free=i=>!this.slots[i]&&![this.job,...this.jobs].some(j=>j?.type==='serve'&&!j.delivered&&j.source===i);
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
  this.wallet.logEntry('第 '+(this.index+1)+' 关结算',this.earned+this.bonusCoins);
  if(this.stars)this.wallet.record(this.index,this.stars);else this.wallet.save();
 }
});
// 使用原版画布、按钮和绘图方法。厨房热区保持在原来的坐标。
Object.assign(HK.View.prototype,{
 heatHud(){
  const {g,t}=this;
  if(g.trial)return;
  this.panel(18,218,179,113,true,21);
  this.text('损耗 '+g.waste+' · 小费 '+g.tips,107,241,20,'#fff4cc',800,162);
  for(let k=0;k<3;k++){
   this.star(56+k*51,275,16,g.earned>=g.level.goals[k]);
   this.text(g.level.goals[k],56+k*51,308,22,'#fff9cf');
  }
  if(g.lossText&&t-g.lossText.at<1.45)this.text('丢弃 −'+g.lossText.cost+' 币',1324,306,28,'#ad2915',850,210,'#fff6dd');
 }
});
