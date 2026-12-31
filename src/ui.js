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
 modal(){this.summaryCard()}
});
