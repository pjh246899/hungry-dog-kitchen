// 根据玩家手里的东西和锅内状态提供下一步提示，食材与顾客的热区保持不变。
Object.assign(HK.View.prototype,{
 hud(){
  const {g,t}=this,alert=g.theft?.phase==='warn';
  this.panel(17,14,183,61,true,27);this.paw(49,45,17,'#ffe186');
  this.text(g.trial?'试做':'第 '+(g.index+1)+' 关',124,45,25,'#fffbe4',900);
  this.panel(18,91,179,50,false,25);this.text(g.trial?'完成 '+g.done+'/'+g.level.goal:'净收 '+g.earned+' / '+(g.level.goals.find(x=>x>g.earned)||g.level.goals[2]),105,118,24,'#573924',800,165);
  // 餐厅评分独立于三星目标，扣分后在原位强调，避免挡住后方的顾客。
  const hit=t-g.lossAt<1.65;
  this.rect(18,154,179,52,23,hit?'#ab321b':'#344c38','#ffe2a1',3);
  this.text(g.trial?'练习保护':'评分',g.trial?107:64,180,24,'#ffe9b3',850,142);
  if(!g.trial)this.text(String(g.rating),147,180,hit?33:29,'#fffdeb',900,76);
  this.panel(1216,16,210,52,false,26);this.text('钱包',1261,43,22);this.coin(1311,42,20);
  this.text(g.wallet.coins,1381,43,26,'#70401b',800,76);
  this.small('sound',1323,125,()=>this.audio.toggle());this.small('pause',1397,125,()=>g.pause());
  if(g.level.duration){this.panel(540,126,360,52,true,24);this.text('烤肉节 · 剩余 '+Math.max(0,Math.ceil(g.level.duration-g.t))+' 秒',720,153,23,'#fffbe4',900,330)}
  this.shade(()=>this.rect(14,364,489,63,28,alert?'#b73928':'#224e3e','#ffedac',3));
  this.paw(47,395,17,'#ffdd90');this.text(this.tip(),274,396,26,'#fffbea',800,413);
  const glow=g.chain>1&&t-g.flash?.at<.62;
  this.rect(942,356,206,81,24,glow?'#99441a':'#60371f','#ffe19f',3);
  this.coin(969,383,16);
  this.text(g.chain?'连送 × '+g.chain:'连送加小费',1057,382,25,'#fff1a5',900,143);
  this.text(g.chain?Math.max(0,g.chainEnd-t).toFixed(1)+'s':'奖励',1110,413,19,'#fffce6',800,59);
  this.bar(957,407,115,11,g.chain?(g.chainEnd-t)/g.level.comboTime:0,'#ffd032');
  if(g.flash&&g.flash.n>1&&t-g.flash.at<1){
   const u=t-g.flash.at;
   this.alpha((1-u)*3,()=>this.text('连送 × '+g.flash.n,1105,320-53*u,41+Math.sin(Math.PI*u)*6,'#fff4a1',900,226,'#9d3b16'));
  }
 },
 modal(){
  if(this.g.screen==='result'&&this.g.stars>0&&!this.g.trial)return this.victory();
  this.hits=[];const {g}=this,paused=g.paused,pass=g.stars>0,forward=!g.trial&&pass&&g.index<g.cfg.levels.length-1;
  this.rect(0,0,W,H,0,'#1d1b14a1');
  this.panel(389,139,662,547,false,52);
  this.panel(535,105,370,83,true,42);
  this.text(paused?'营业暂停':pass?'营业成功':'未达目标',720,148,39,'#fffae4',900);
  this.text(g.trial?'新品试做 · 不计入存档':'第 '+(g.index+1)+' 关  ·  '+g.level.name,720,239,29);
  if(paused)this.text(g.level.intro,720,315,26,'#23553b');
  else for(let n=0;n<3;n++)this.star(611+n*109,n===1?300:318,n===1?51:41,n<g.stars);
  if(!g.trial)this.text('菜款 '+g.sales+'  +  小费 '+g.tips+'  −  丢弃 '+g.waste+'     '+(paused?'每份开吃时计入':g.bonusCoins?'首通另奖 10 币':'入钱包 '+g.earned+' 币'),720,371,24,'#287052');else if(!paused)this.text('最高连送 × '+g.bestChain+'       '+(g.perfects?'完美出锅 '+g.perfects+' 次':'送餐失误 '+g.mistakes+' 次'),720,371,23,'#287052');
  this.text('完成 '+g.done+' / '+g.level.queue.length+' 单    超时 '+g.lost+' 单',g.trial?720:608,414,25,'#604222',800,327);
  if(!g.trial){
   this.rect(795,391,206,45,19,g.lost?'#a63b1e':'#21593f');
   this.text('餐厅评分  '+g.rating,898,414,24,'#fff6db',900,186);
  }
  this.coin(497,476,22);this.text((g.trial?'试做积分 ':'本局净收 ')+g.earned,618,477,26,'#894314');this.img('tin',787,474,52);this.text('获得 '+g.awarded+'   使用 '+g.used,911,477,23,'#245640');
  this.text(g.trial?'试做不会消耗正式库存或写入成绩':paused?'收摊保留净收入，未清糊锅仍扣款':g.stars===3?'已达三星 · 共入钱包 '+(g.earned+g.bonusCoins)+' 币':(g.stars?'距下一星':'距过关')+'还差 '+(g.level.goals[g.stars]-g.earned)+' 币 · 共入钱包 '+(g.earned+g.bonusCoins)+' 币',720,534,23,'#805436');
  if(!paused&&!g.trial)this.button('store',1165,603,190,65,'设备商城',()=>{g.home();g.shop=true;this.clock.clear();this.waiter.reset()},'gold',26);
  const three=paused||forward;
  const reset=(index)=>{this.waiter.reset();this.clock.clear();g.start(index,g.trial)};
  this.button('home',three?520:592,613,three?161:198,69,'回餐厅',()=>{g.home();this.waiter.reset();this.clock.clear()},'white',26);
  this.button('restart',three?718:854,613,three?180:215,69,pass||paused?'重新开始':'再试一次',()=>reset(g.index),three?'white':'sage',25);
  if(paused)this.button('resume',924,613,177,69,'继续营业',()=>g.pause(false),'sage',26);
  else if(forward)this.button('forward',924,613,177,69,'下一关',()=>reset(g.index+1),'sage',27);
 }
});
