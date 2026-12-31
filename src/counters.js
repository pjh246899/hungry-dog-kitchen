// 各区间以逻辑像素标记。后两阶段为汤锅、双灶和连续出餐留位。
HK.islands=[
 {end:3,meat:185,board:550,veg:940,dice:1240},
 {end:8,meat:154,board:460,veg:830,dice:1100},
 {end:11,meat:140,board:409,veg:751,dice:996},
 {end:15,meat:135,board:387,veg:719,dice:974}
];
HK.islandPlan=g=>{
 const level=(g.trial?g.wallet.unlocked:g.index)+1,phase=HK.islands.findIndex(r=>level<=r.end);
 const meatOnly=!g.available(1)||level===14&&!g.trial;
 const burger=!meatOnly&&g.available(2),soup=!meatOnly&&g.available(3),row=HK.islands[phase];
 // 烤肉节只铺开点单用到的肉品，不改变菜单、订单、计时和设备等级。
 const [meat,board,veg,dice]=meatOnly?[375,1190,1190,1190]:
  burger?(phase===1?[130,376,707,951]:phase===2?[124,364,694,926]:[119,350,672,906]):[row.meat,row.board,row.veg,row.dice];
 return {phase,meatOnly,burger,soup,meat,board,veg,dice,panStart:soup?559:burger?320:10,panEnd:meatOnly?780:850,mixEnd:burger?1051:1432};
};
Object.assign(HK.View.prototype,{
 fit(k,x,y,w,h){
  const a=this.art[k];this.img(k,x,y,Math.min(w,h*a.width/a.height))
 },
 // 点击、悬停、引导共用坐标。收取优先用绿色标识。
 zone(key,l,r,top,bottom,group,fn,ready=false){
  const {g}=this,w=r-l,h=bottom-top,x=(l+r)/2,y=(top+bottom)/2;
  const over=this.hit(key,l,top,w,h,()=>{
   g.focus=group;
   if(group===0||group===1)g.lastBoard=group;
   fn()
  });
  const on=ready||this.guide===key,pressed=this.pressed===key;
  if(on||over){
   this.rect(l+4,top+4,w-8,h-8,20,pressed?'#82432333':'#ffed9233',ready?'#96f5a4':on?'#fffac2':'#fff1c8',on?4:2);
   if(on)this.rect(l+8,top+8,w-16,h-16,17,null,ready?'#32965b':'#e39724',2)
  }
  return {x,y:y-14+(pressed?3:0),w,h,on,bottom}
 },
 caption(z,label,alert=false){
  const {x,w,bottom,on}=z,y=bottom-21,width=Math.min(w-8,Math.max(70,label.length*21+28));
  this.rect(x-width/2,y-16,width,33,16,alert?'#b54222':on?this.v(y-16,33,'#469765','#165236'):this.v(y-16,33,'#fffcdf','#f4d59f'),on?'#fff3b3':'#a56936',2);
  this.text(label,x,y+1,21,on||alert?'#fffce6':'#5e361f',850,width-13)
 },
 ingredient(id,k,label,l,r,top,bottom,group,fn,done=false){
  const z=this.zone(id,l,r,top,bottom,group,fn),{x,y,w,h}=z;
  const tw=Math.min(w-15,h*1.15,210),th=Math.min(h-44,tw*.71);
  this.shadow(x,y+th*.45,tw*.6,th*.32);
  this.rect(x-tw/2,y-th*.39,tw,th*.89,14,'#9d5732','#854623',2);
  this.rect(x-tw/2,y-th*.52,tw,th*.91,14,this.v(y-th*.52,th,'#f6cc86','#c58747'),'#ffe4ac',2);
  this.fit(k,x,y-6,tw*.93,Math.min(h-41,th*1.25));
  this.caption(z,done?'✓ '+label:label)
 },
 // 两份半成品互不覆盖，双手只在最近使用的砧板上出现。
 boardZone(fruit,l,r){
  const {g,t,c}=this,f=fruit?g.produce:g.board,done=fruit?f?.cuts===2:g.sliced();
  const z=this.zone(fruit?'dice':'board',l,r,587,810,fruit?1:0,()=>fruit?g.dice():g.cut());
  const {x,y,w}=z,bw=Math.min(270,w-16),size=Math.min(157,bw*.6);
  this.shadow(x,y+58,bw*.54,35);this.fit('block',x,y,bw,179);
  if(!f){this.paw(x,y,29,'#a2612e83');this.caption(z,fruit?'蔬果砧板':'切肉砧板');return}
  const a=g.cfg.produce[f.kind],n=f.cuts;
  if(!fruit)this.strips(f.kind,n,x,y,size);
  else if(done&&!f.fruit)this.fit(a.chopped,x,y,size,111);
  else{
   const pic=this.art[a.raw],s=Math.min(size/pic.width,118/pic.height),fw=s*pic.width,fh=s*pic.height;
   for(let i=0;i<3;i++)c.drawImage(pic,i*pic.width/3,0,pic.width/3,pic.height,x-fw/2+i*fw/3+(Math.min(i,n)-n/2)*7,y-fh/2,fw/3+.4,fh)
  }
  const age=t-(fruit?g.diceAt:g.lastCut?.at??-10),automatic=!fruit&&f.cutAt!=null;
  const elapsed=t-f.cutAt,[a1,a2]=g.r.bladeTimes;
  const hit=automatic?1-sat(Math.min(Math.abs(elapsed-a1),Math.abs(elapsed-a2))/.12):1-sat(age/.16);
  const shift=automatic?ramp(elapsed,a1+.04,a2-.06):n===1?ramp(age,.03,.18):n===2?1:0;
  if(!done||age<.25){
   const blade=x+(shift-.5)*size*.36;
   this.line([[blade,y-51],[blade,y+47]],'#fffbe1',3);
   if(g.lastBoard===Number(fruit)||!(fruit?g.board:g.produce)){
    c.save();c.beginPath();c.rect(l,590,w,220);c.clip();
    this.chefHands(x-size*.33,blade,y-12+165*(1-ramp(t-f.placed,0,.13)+(done?ramp(age,.07,.25):0)),hit,Math.min(.41,bw/605));
    c.restore()
   }
  }
  const one=fruit?g.gear.prep:g.gear.knife;
  this.caption(z,done?fruit?'切好 · 装碗':'切好 · 下锅':automatic?'自动切肉中':one?'一键切配':n?'再切一刀':'切两刀')
 },
 garden(p){
  const {g}=this,items=Object.entries(g.cfg.produce).filter(([k,a])=>g.unlockedFood(a.fruit?k:k==='carrot'?'salad':'green'));
  const rows=items.length>3?2:1,cols=Math.min(3,items.length),w=(p.veg-p.board)/cols,h=220/rows;
  items.forEach(([key,a],i)=>{
   const l=p.board+i%cols*w,y=588+Math.floor(i/cols)*h;
   this.ingredient(key,a.raw,a.name,l,l+w,y,y+h,1,()=>g.pickProduce(key),g.mix.includes(key))
  });
  this.boardZone(true,p.veg,p.dice);
  const f=g.produce,ready=g.mixReady(),extra=ready&&f?.cuts===2;
  const z=this.zone('mix',p.dice,p.mixEnd,588,extra?725:808,1,()=>ready?g.finishMix():g.addProduce(),ready||f?.cuts===2);
  const {x,y}=z,size=Math.min(158,z.w-16,extra?92:155);
  this.fit('bowl',x,y,size,124);
  g.mix.forEach((k,i)=>this.fit(g.cfg.produce[k].chopped,x+[-.13,.13,0][i]*size,y-(i===2?.23:.12)*size,size*.44,size*.4));
  this.caption(z,ready?g.mixKind()==='green'?'无胡萝卜出餐':'全料出餐':f?f.fruit?'装水果':'加配料':g.unlockedFood('green')?'沙拉碗':'水果碗');
  if(extra)this.button('addExtra',x,763,z.w-9,63,f.fruit?'装水果':'加胡萝卜',()=>g.addProduce(),'gold',20)
 },
 burger(p){
  const {g,t}=this,n=g.layers.length,b=g.patty;
  const key=b?'grilled':'patty',z=this.zone(key,p.soup?415:8,p.panStart,401,575,2,()=>b?g.layer('grilled'):g.startPatty(),b?.ready);
  this.fit('range',z.x,z.y,Math.min(169,z.w-8),125);
  this.fit(b?.ready?'grilled':'patty',z.x,z.y-18,Math.min(91,z.w*.57),78);
  this.timer(z,b);this.caption(z,!b?'煎生肉饼':b.ready?'放肉饼':this.seconds(b));
  ['bun','leaf','tomato','cap'].forEach((k,i)=>{
   const x=p.mixEnd+i%2*103,y=588+Math.floor(i/2)*110;
   this.ingredient(k,k,['下层面包','生菜','番茄','上层面包'][i],x,x+103,y,y+110,2,()=>g.layer(k),g.layers.includes(k))
  });
  const pack=this.zone('pack',p.mixEnd+206,1436,588,808,2,()=>g.packBurger(),n===5);
  const {x,y}=pack;this.oval(x,y+42,77,24,'#fff4da','#c39764',4);
  for(let i=0;i<n;i++){
   const u=i===n-1?ramp(t-g.layerAt,0,.18):1;
   this.fit(g.layers[i],x,y+27-[0,13,25,40,62][i]-(1-u)*35,133,70)
  }
  if(!n)this.paw(x,y+40,14,'#c0a374');
  this.caption(pack,n===5?'汉堡出餐':!b&&!n?'汉堡台':(n+1)+' · '+g.cfg.layers[n][1])
 },
 seconds(a){return Math.max(0,a.time+a.start-this.t).toFixed(1)+' 秒'},
 timer(z,a){
  if(!a)return;
  this.bar(z.x-z.w*.36,z.bottom-49,z.w*.72,10,(this.t-a.start)/a.time,a.ready?'#89f985':'#ffc447');
  if(!a.ready)for(let j=0;j<3;j++){
   const u=(this.t*1.35+j/3)%1;
   this.alpha(.67*(1-u),()=>this.oval(z.x-26+26*j+7*Math.sin(6*u),z.y-25-38*u,6+u*3,9+u*4,'#fffdfa'))
  }
 },
 soup(){
  const {g,t}=this,s=g.stock,m=g.mixer,h=g.simmer;
  // 设备就绪后原地变为下一动作，仍可让三台机器分别处理三份汤。
  const pot=this.zone(s?.ready?'tear':'boil',6,148,401,575,3,()=>s?.ready?g.tear():g.boil(),s?.ready&&s.tears<2);
  this.fit(s?.ready?'block':'stock',pot.x,pot.y,131,122);
  if(s)this.fit(s.tears?'shreds':'white',pot.x,pot.y-(s.ready?0:20),79,54);
  this.timer(pot,s);this.caption(pot,!s?'煮鸡胸肉':!s.ready?this.seconds(s):s.tears===2?'鸡丝备好':'撕丝 '+s.tears+'/2');
  const mix=this.zone('puree',148,272,401,575,3,()=>g.puree(),m?.ready);
  this.fit(m?'blend':'blender',mix.x+(m&&!m.ready?Math.sin(70*t)*2:0),mix.y,113,127);
  this.timer(mix,m);this.caption(mix,!m?'搅拌机':m.ready?'已打好':this.seconds(m));
  const stew=this.zone(h?.ready?'ladle':'stew',272,415,401,575,3,()=>h?.ready?g.ladle():g.stew(),h?.ready);
  this.fit(h?'pot':'stock',stew.x,stew.y,133,124);
  this.timer(stew,h);this.caption(stew,!h?'慢熬汤锅':h.ready?'盛汤出餐':this.seconds(h))
 }
});
