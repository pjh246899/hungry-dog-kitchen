// 永久升级与耗材。价格和开放关卡保持与平衡表一致。
HK.items=[
 ['knife','一键切肉刀',1,20,'点一次砧板，自动切三段'],
 ['pan','快热煎锅',2,30,'牛肉 2.4 秒 · 鸡肉 2.1 秒'],
 ['waiter','初级服务员',4,60,'轻点成品，优先送给最急的一桌'],
 ['prep','蔬果切配器',5,40,'水果、沙拉配料只需切一次'],
 ['plate','青瓷餐盘',3,25,'出餐架装饰 · 仅可原价退一次'],
 ['can','耐心罐头',4,15,'补充 40% 耐心 · 上限 3 罐']
];
Object.assign(HK.Wallet.prototype,{
 buy(i){
  const [key,,level,cost]=HK.items[i];
  if(!this.best[level-1])return false;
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
 freeSlot(){return this.slots.findIndex((f,i)=>!f&&![this.job,...this.jobs].some(j=>j?.type==='serve'&&!j.delivered&&j.source===i))},
 recount(){this.earned=Math.max(0,this.sales+this.tips-this.waste)},
 cost(f){return Math.ceil((this.cfg.prices[f?.kind]||10)/4)},
 charge(f){
  if(!f||f.charged)return;
  f.charged=true;const cost=this.cost(f);
  this.waste+=cost;this.recount();this.breakChain();this.lossText={at:this.t,cost};
 },
 burnt(){return !this.trial&&this.index>=2&&this.readyFor()>=5-1e-8},
 heat(){
  if(!this.burnt())return '';
  if(this.pan.outAt)return this.t+1e-8>=this.pan.outAt?'trash':'spray';
  return this.index===4&&this.readyFor()>=9-1e-8?'fire':'trash'
 },
 panLabel(){
  const age=this.readyFor(),h=this.heat();
  if(h==='fire')return '点灭火器';
  if(h==='spray')return '灭火中…';
  if(h==='trash')return this.index===4&&!this.pan.outAt?'糊了 · '+Math.ceil(9-age)+'秒起火':'点锅丢弃';
  if(age>=3&&this.index>=2&&!this.trial)return Math.max(.1,5-age).toFixed(1)+' 秒后糊';
  return age<=this.r.perfect?'完美火候！':'已熟 · 快装盘';
 },
 clearPan(){
  if(!this.active||!this.burnt())return false;
  if(this.heat()==='fire'){this.pan.outAt=this.t+1;this.emit('stop');return true}
  if(this.heat()==='spray')return false;
  this.charge(this.pan);this.pan=null;this.say('已清锅，可以重新煎肉');return true
 },
 // 重开、正常结束和提前收摊共用一次性结算，首通奖励只进钱包。
 cashOut(completed){
  if(this.closed)return;
  this.closed=true;
  if(this.trial){this.stars=completed?3:0;return}
  if(this.burnt())this.charge(this.pan);
  this.stars=completed?this.level.goals.filter(x=>this.earned>=x).length:0;
  this.bonusCoins=this.stars&&!this.wallet.best[this.index]?10:0;
  this.wallet.coins+=this.earned+this.bonusCoins;
  if(this.stars)this.wallet.record(this.index,this.stars);else this.wallet.save();
 }
});
// 使用原版画布、按钮和绘图方法。厨房热区保持在原来的坐标。
Object.assign(HK.View.prototype,{
 storefront(){
  const {g}=this,w=g.wallet,e=w.gear;
  this.hits=[];this.rect(0,0,W,H,0,'#20170499');this.panel(185,41,1070,730,false,45);
  this.text('设备商城',377,109,40);this.purse(690,80);
  this.button('back',1110,106,170,60,'回餐厅',()=>{g.shop=false;g.index=w.unlocked},'sage');
  const next=HK.items.slice(0,4).find(([k])=>!e[k]);
  HK.items.forEach(([k,name,level,cost,desc],i)=>{
   const y=209+85*i,refund=k==='plate'&&e.plate&&!e.returned;
   const locked=!w.best[level-1],full=k==='can'&&w.cans>=3;
   const ok=refund||!locked&&!full&&!e[k]&&w.coins>=cost;
   this.rect(221,y-36,997,72,21,i%2?'#ffedcd':'#fffaf0');
   this.text(name+(k==='can'?' ×'+w.cans:''),350,y,27,'#573a23',850,218);
   const show=i>3&&next&&ok&&!refund;
   this.text(k==='plate'&&e.returned?'青瓷装饰 · 已用过退回机会':desc,687,y-(show?10:0),23,'#315e45',700,420);
   if(show)this.text('购买后距'+next[1]+'还差 '+Math.max(0,next[3]+cost-w.coins)+' 币',687,y+19,17);
   const label=refund?'退回 +25':locked?cost+' 币 · 过第 '+level+' 关开放':full?'已满':e[k]?'已装备':cost+' 币'+(ok?' 购买':' · 余额不足');
   this.button('buy'+i,1054,y,262,56,label,()=>w.buy(i),ok?'gold':'white',23);
  });
  this.text(next?'推荐预留 '+next[3]+' 币购买'+next[1]+' · 设备永久生效':'前五关效率设备已购齐',720,714,25,'#265a40')
 },
 heatHud(){
  const {g,t,c}=this,age=g.readyFor(),h=g.heat();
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
   this.button('heat',1110,295,323,62,'回煎锅 · '+g.panLabel(),()=>g.go(0),'gold',25);return
  }
  if(!h)return;
  // 局部遮罩焦糊，明火只出现在煎锅上。灭火过程中其他工位仍可用。
  this.oval(807,629,80,50,'#271709c9');
  if(h==='fire'){
   for(let j=-2;j<=2;j++){
    const x=807+j*27,y=654,z=90-12*Math.abs(j)+12*Math.sin(t*11+j);
    for(const [scale,col]of [[1,'#f25421'],[.64,'#ffbd24'],[.36,'#fff19a']]){
     const a=scale*z;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-53*scale,y-12,x-4,y-a*.6,x+8*Math.sin(t*7+j),y-a);
     c.bezierCurveTo(x+14,y-a*.46,x+36*scale,y-7,x,y);this.fill(col)
    }
   }
  }
  if(h==='spray')for(let i=0;i<12;i++)this.oval(807+59*Math.sin(i*3+t),630+30*Math.cos(i+t*6),23,17,'#ffffffe0');
  this.button('heat',805,692,233,53,h==='fire'?'使用灭火器':h==='spray'?'正在灭火':'丢弃 −'+Math.ceil(g.cfg.prices[g.pan.kind]/4)+' 币',()=>g.clearPan(),'gold',24);
 }
});
