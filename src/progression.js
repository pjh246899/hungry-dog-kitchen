// 永久升级与耗材。价格和开放关卡保持与平衡表一致。
HK.items=[
 ['knife','一键切肉刀',1,20,'点一次砧板，自动切三段'],
 ['pan','快热煎锅',2,30,'牛肉 2.4 秒 · 鸡肉 2.1 秒'],
 ['waiter','初级服务员',4,60,'轻点成品，优先送给最急的一桌'],
 ['prep','蔬果切配器',5,40,'水果、沙拉配料只需切一次'],
 ['plate','青瓷餐盘',3,25,'出餐位 +1 · 仅可原价退一次'],
 ['can','耐心罐头',4,15,'补充 40% 耐心 · 上限 3 罐'],
 ['auto','自动切肉机',6,50,'选肉后自动切三段 · 仍由玩家点锅','knife'],
 ['nonstick','不粘锅底',7,50,'安全时间 +3 秒 · 三秒后移入保温位'],
 ['double','双灶煎锅',8,75,'煎肉台同时煎两份肉'],
 ['mixer','高速搅拌机',10,65,'鸡丝搅打 1.8 → 1 秒'],
 ['skilled','熟练服务员',11,85,'取送及返回 1.5 → 1.15 秒','waiter'],
 ['stockpot','高效汤锅',11,75,'慢熬 3.2 → 2 秒'],
 ['autoPlate','自动装盘机',12,120,'熟肉自动入碗 · 架满用保温位'],
 ['senior','高级服务员',13,140,'自动认单取餐 · 优先最急顾客','skilled']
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
  if(this.stars)this.wallet.record(this.index,this.stars);else this.wallet.save();
 }
});
// 使用原版画布、按钮和绘图方法。厨房热区保持在原来的坐标。
Object.assign(HK.View.prototype,{
 storefront(){
  const {g}=this,w=g.wallet,e=w.gear,page=this.shopPage||0;
  this.hits=[];this.rect(0,0,W,H,0,'#20170499');this.panel(185,41,1070,730,false,45);
  this.text('设备商城',377,99,38);this.purse(690,70);
  this.button('back',1110,99,170,57,'回餐厅',()=>{g.shop=false;g.index=w.unlocked},'sage');
  const next=HK.items.filter(([k])=>!['plate','can'].includes(k)).find(([k])=>!e[k]);
  HK.items.slice(page*7,page*7+7).forEach(([k,name,level,cost,desc,requires],n)=>{
   const i=page*7+n,y=174+72*n,refund=k==='plate'&&e.plate&&!e.returned;
   const locked=!w.best[level-1],full=k==='can'&&w.cans>=3,missing=requires&&!e[requires];
   const ok=refund||!locked&&!full&&!e[k]&&!missing&&w.coins>=cost;
   this.rect(221,y-30,997,63,18,n%2?'#ffedcd':'#fffaf0');
   this.text(name+(k==='can'?' ×'+w.cans:''),350,y,24,'#573a23',850,218);
   this.text(k==='plate'&&e.returned?'出餐位升级 · 已用过退回机会':desc,687,y,20,'#315e45',700,420);
   const label=refund?'退回 +25':locked?cost+' 币 · 过第 '+level+' 关开放':missing?'需先买'+HK.items.find(x=>x[0]===requires)[1]:full?'已满':e[k]?'已装备':cost+' 币'+(ok?' 购买':' · 余额不足');
   this.button('buy'+i,1054,y,262,51,label,()=>w.buy(i),ok?'gold':'white',20);
  });
  for(let p=0;p<2;p++)this.button('shop'+p,626+p*150,682,128,47,'第 '+(p+1)+' 页',()=>{this.shopPage=p},p===page?'gold':'white',21);
  this.text(next?'推荐预留 '+next[3]+' 币购买'+next[1]+' · 设备永久生效':'全部效率设备已购齐',720,741,22,'#265a40')
 },
 heatHud(){
  const {g,t,c}=this,p=g.panList().find(p=>g.heat(p))||g.panList().find(p=>p.ready),age=g.readyFor(p),h=g.heat(p);
  if(g.trial)return;
  this.panel(18,218,179,113,true,21);
  this.text('损耗 '+g.waste+' · 小费 '+g.tips,107,241,20,'#fff4cc',800,162);
  for(let k=0;k<3;k++){
   this.star(56+k*51,275,16,g.earned>=g.level.goals[k]);
   this.text(g.level.goals[k],56+k*51,308,22,'#fff9cf');
  }
  if(g.lossText&&t-g.lossText.at<1.45)this.text('丢弃 −'+g.lossText.cost+' 币',1324,306,28,'#ad2915',850,210,'#fff6dd');
  if(age<3)return;
  if(g.page!==0){
   this.button('heat',1110,295,323,62,'回煎锅 · '+g.panLabel(p),()=>g.go(0),'gold',25);return
  }
  if(!h)return;
  // 双灶各自显示焦糊与火焰；灭火时另一个锅仍按原时钟工作。
  const px=g.gear.double?(p===g.pan?720:940):807;
  this.oval(px,629,80,50,'#271709c9');
  if(h==='fire'){
   for(let j=-2;j<=2;j++){
    const x=px+j*27,y=654,z=90-12*Math.abs(j)+12*Math.sin(t*11+j);
    for(const [scale,col]of [[1,'#f25421'],[.64,'#ffbd24'],[.36,'#fff19a']]){
     const a=scale*z;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-53*scale,y-12,x-4,y-a*.6,x+8*Math.sin(t*7+j),y-a);
     c.bezierCurveTo(x+14,y-a*.46,x+36*scale,y-7,x,y);this.fill(col)
    }
   }
  }
  if(h==='spray')for(let i=0;i<12;i++)this.oval(px+59*Math.sin(i*3+t),630+30*Math.cos(i+t*6),23,17,'#ffffffe0');
  this.button('heat',805,692,233,53,h==='fire'?'使用灭火器':h==='spray'?'正在灭火':'丢弃 −'+Math.ceil(g.cfg.prices[p.kind]/4)+' 币',()=>g.clearPan(p),'gold',24);
 }
});
