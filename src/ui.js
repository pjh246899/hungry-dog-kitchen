// 根据玩家手里的东西和锅内状态提供下一步提示，食材与顾客的热区保持不变。
Object.assign(HK.View.prototype,{
 hud(){
  const {g,t}=this,alert=g.theft?.phase==='warn';
  this.panel(17,14,183,61,true,27);this.chefBadge(49,45,25);
  this.text(g.trial?'试做':'第 '+(g.index+1)+' 关',124,45,25,'#fffbe4',900);
  this.panel(18,91,179,50,false,25);this.text(g.trial?'完成 '+g.done+'/'+g.level.goal:'净收 '+g.earned+' 币',105,118,24,'#573924',800,165);
  // 星级标记和金额都取同一组固定门槛，避免达标后分母突然变大。
  // 餐厅评分独立于三星目标，扣分后在原位强调，避免挡住后方的顾客。
  const hit=t-g.lossAt<1.65;
  this.rect(18,154,179,52,23,hit?'#ab321b':'#344c38','#ffe2a1',3);
  this.text(g.trial?'练习保护':'评分',g.trial?107:64,180,24,'#ffe9b3',800,142);
  if(!g.trial)this.text(String(g.rating),147,180,hit?33:29,'#fffdeb',900,76);
  this.panel(1216,16,210,52,false,26);this.text('钱包',1261,43,22);this.coin(1311,42,20);
  this.text(g.wallet.coins,1381,43,26,'#70401b',800,76);
  this.small('sound',1323,125,()=>this.audio.toggle());this.small('pause',1397,125,()=>g.pause());
  if(g.level.duration){this.panel(540,126,360,52,true,24);this.text('烤肉节 · 剩余 '+Math.max(0,Math.ceil(g.level.duration-g.t))+' 秒',720,153,23,'#fffbe4',900,330)}
  // 地图直达和连续闯关也能看到产能提示。只占用右侧留白。
  if(g.level.duration&&g.t<5&&(!g.lossText||g.t-g.lossText.at>=1.45)){
   const rec=HK.recommendGear(g.wallet,g.index);
   if(rec)this.text('推荐 '+rec.name,1324,311,21,'#fff2b3',800,197,'#69361e')
  }
  // 提示移到轨道右上方，避免遮住行进中的小火车。
  const tip=this.tip();
  if(g.gear.waiter){
   this.rect(1221,178,207,108,21,alert?'#b73928':'#194733ef','#ffedac',3);
   const len=tip.length>9?Math.ceil(tip.length/2):tip.length;
   this.text(tip.slice(0,len),1324,len===tip.length?233:213,22,'#fffbea',800,192);
   this.text(tip.slice(len),1324,251,22,'#fffbea',800,192)
  }else{
   this.paw(435,369,18,'#ffde92');this.text(tip,738,370,27,'#fff9dd',800,540,'#6e361d')
  }
  if(!g.trial&&(g.waste||g.tips)){
   this.text('小费 +'+g.tips+'   损耗 −'+g.waste,1324,81,17,'#fff3c8',800,207,'#67381b')
  }
  const glow=g.chain>1&&t-g.flash?.at<.62;
  this.rect(1006,505,184,65,21,glow?'#99441a':'#60371f','#ffe19f',3);
  this.text(g.chain?'连送 ×'+g.chain+'   '+Math.max(0,g.chainEnd-t).toFixed(1)+'s':'连送加小费',1098,528,22,'#ffefb5',800,166);
  this.bar(1024,550,148,9,g.chain?(g.chainEnd-t)/g.level.comboTime:0,'#ffd032');
  if(g.flash&&g.flash.n>1&&t-g.flash.at<1){
   const u=t-g.flash.at;
   this.alpha((1-u)*3,()=>this.text('连送 × '+g.flash.n,1105,320-53*u,41+Math.sin(Math.PI*u)*6,'#fff4a1',900,226,'#9d3b16'));
  }
 },
 modal(){this.summaryCard()}
});
