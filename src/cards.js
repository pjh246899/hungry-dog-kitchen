// 只从参考图取装饰和图标。标题、金额、目标、状态、按钮全部从当局生成。
Object.assign(HK.View.prototype,{
 summaryCard(){
  const {g,c}=this,paused=g.paused,win=!paused&&g.stars>0,final=g.index===g.cfg.levels.length-1;
  const art=this.art.pauseArt,stamp=(x,y,w,h,X,Y,W)=>c.drawImage(art,x,y,w,h,X,Y,W,h*W/w);
  const ink='#562e17',cream='#fff9e9',gold='#d7a665';
  this.hits=[];this.rect(0,0,W,H,0,'#211309a6');
  this.shade(()=>this.rect(263,123,914,657,39,cream,'#ac7140',8),9,13);
  this.rect(278,139,884,626,30,null,'#e4c99d',3);
  for(const x of [306,1134])for(const y of [173,729])this.paw(x,y,17,'#e4c99d');
  // 裁切帽子和缎带外轮廓，中心另画弧形标题。
  c.save();c.translate(720,13);c.scale(.87,.87);c.translate(-555,-26);
  c.beginPath();c.moveTo(239,133);c.lineTo(298,116);c.quadraticCurveTo(270,70,511,66);
  c.bezierCurveTo(494,35,529,35,532,36);c.quadraticCurveTo(554,12,575,36);
  c.quadraticCurveTo(607,33,594,66);c.quadraticCurveTo(832,65,816,117);
  for(const [x,y] of [[875,133],[838,179],[856,242],[752,218],[355,218],[251,242],[268,179]])c.lineTo(x,y);
  c.closePath();c.clip();stamp(236,23,642,221,236,23,642);
  c.beginPath();c.moveTo(309,101);c.quadraticCurveTo(547,44,808,98);c.lineTo(789,204);c.lineTo(321,204);c.closePath();c.clip();
  this.rect(302,77,515,138,0,this.v(77,138,'#4c9462','#16603f','#10482e'));
  stamp(511,24,86,64,511,24,86);c.restore();
  this.text(paused?'营业暂停':win?'营业成功':'未达目标',720,112,64,'#ffeb9c',900,460,'#663414');
  this.rect(525,164,390,57,27,this.v(164,57,'#d99f5d','#ffedc2'),'#92512a',3);
  this.text(g.trial?'新品试做 · 不计入存档':'第 '+(g.index+1)+' 关 · '+g.level.name,720,194,28,ink,800,361);
  if(win&&!g.trial){
   // 与游戏时钟独立的星级、开箱、爆金币动画。
   this.rewardEffects();
  }else{
   this.rect(368,247,704,66,32,'#f6e7ca');
   if(g.trial)this.text('练习保护 · 不消耗库存',720,280,29);
   else{
    this.text('目标收益',452,281,27);
    g.level.goals.forEach((goal,i)=>{
     const x=549+i*159;
     for(let n=0;n<=i;n++)this.star(x+n*29,279,16,g.earned>=goal);
     this.text(goal,x+55+i*29,282,31,ink,900,64);
    });this.text('币',1041,282,26)
   }
   stamp(323,384,211,210,456,325,212);
   this.text(paused?'当前净收入':g.trial?'试做收入':'本局入账',835,365,30);
   this.text('+'+g.earned+' 币',835,424,57,'#ffdc7e',900,297,ink);
   this.text(g.trial?'练习不入账':paused?'菜款 '+g.sales+'  + 小费 '+g.tips+'  − 损耗 '+g.waste:'距过关还差 '+(g.level.goals[0]-g.earned)+' 币',835,485,24,ink,800,338)
  }
  for(const [x,title,value,sx] of [[455,'订单完成',g.done+' / '+g.level.queue.length,318],[730,'餐厅评分',g.rating,588]]){
   this.rect(x,552,255,99,18,'#f6e9d0');stamp(sx,620,80,81,x+10,562,79);
   this.text(title,x+162,582,25);this.text(value,x+161,621,37,ink,900,139)
  }
  const rec=HK.recommendGear(g.wallet,win&&!final?g.index+1:g.index);
  if(!paused&&!win&&!g.trial){
   const hint=g.waste>=g.level.goals[0]-g.earned?'少浪费 '+g.waste+' 币就能过关，先收熟肉':
    rec&&g.index>=8?'推荐 '+rec.name+(rec.missing?' · 还差 '+rec.missing+' 币，可重玩赚取':' · '+rec.price+' 币可购买'):
    g.lost?'有 '+g.lost+' 桌超时，先给耐心最低的客人送餐':'每份开吃就收款，连送只加小费';
   this.text(hint,720,522,22,'#22634d',800,725)
  }
  const reset=()=>{this.clock.clear();this.receipt=false};
  const home=()=>{reset();g.home()},shop=()=>{home();this.openShopFor(rec)};
  this.button('home',453,710,225,69,'回餐厅',home,'white',30);
  this.button('restart',720,710,235,69,'重新开始',()=>{reset();g.start(g.index,g.trial)},'gold',30);
  if(paused)this.button('resume',987,710,247,69,'继续营业 →',()=>g.pause(false),'sage',30);
  else if(win&&!final&&!g.trial)this.button('forward',987,710,247,69,'下一关 →',()=>{reset();g.start(g.index+1)},'sage',30);
  else if(!g.trial)this.button('store',987,710,247,69,'设备商城',shop,'sage',30);
  else this.button('trialEnd',987,710,247,69,'结束试做',home,'sage',28);
  if(win&&!final&&!g.trial)this.button('store',1293,86,234,62,rec&&g.index>=7?'推荐 · '+rec.name:'设备商城',shop,'sage',24);
  if(win&&!g.trial){
   this.hit('receipt',531,359,378,184,()=>this.receipt=true);
   if(this.receipt){
    this.panel(450,369,540,164,true,22);
    this.text('菜款 '+g.sales+'  +  小费 '+g.tips+'  −  损耗 '+g.waste,720,411,25,cream);
    this.text('净收 '+g.earned+'   首通 +'+g.bonusCoins+'   入账 '+(g.earned+g.bonusCoins),720,462,26,'#ffdf91');
    this.text('点击收起',720,506,19,cream);this.hit('collapse',450,369,540,164,()=>this.receipt=false)
   }
  }
 }
});
