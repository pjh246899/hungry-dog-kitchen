// 关卡只决定本场的食材和空间。高柜与抽屉共用同一套触摸坐标。
HK.islandPlan=g=>{
 const soup=g.unlockedFood('soup'),burger=g.unlockedFood('burger'),salad=g.uses('cubes');
 const fruit=Object.keys(g.cfg.produce).filter(k=>g.cfg.produce[k].fruit&&g.uses(k));
 const start=soup?184:4,end=burger?993:1435,meatOnly=!fruit.length&&!salad&&!burger&&!soup;
 const meat=start+(meatOnly?364:burger?150:224),board=meatOnly?960:end-Math.min(burger?310:595,fruit.length*(burger?144:255));
 const bowlEnd=salad?g.uses('carrot')?554:635:996;
 return {phase:Number(soup),start,end,meat,board,meatOnly,soup,burger,fruit,salad,panStart:start,panEnd:bowlEnd-(salad?100:205),bowlEnd};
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
  this.text(label,x,y+1,21,on||alert?'#fffce6':'#5e361f',800,width-13)
 },
 // 木制柜体、釉面内盒和黄铜拉手。收纳区显示剩余份数。
 cabinet(l,r,top,bottom){
  const h=bottom-top;
  this.rect(l+2,top+3,r-l-4,h-3,17,this.v(top,h,'#b87136','#69361e','#99512a'),'#64331e',3);
  this.rect(l+7,top+8,r-l-14,h-17,12,this.v(top,h,'#58331e','#935733'),'#f8cd89',2)
 },
 drawer(key,k,label,l,r,top,bottom,group,fn,count=0,done=false){
  const z=this.zone(key,l,r,top,bottom,group,fn,count>0&&!done);
  const {w,h,x,y}=z,a=top+11,b=bottom-36;
  this.rect(l+10,a,w-20,b-a,13,this.v(a,b-a,'#bb864f','#fff2c6','#ecbf81'),'#693e25',3);
  this.rect(l+13,a+3,w-26,b-a-7,10,null,'#fff5cc',2);
  const size=Math.min(155,w-24);
  this.fit(k,x,(a+b)/2,size,Math.min(h-47,119));
  this.rect(x-20,b-5,40,7,3,'#f8ca73','#945222',2);
  this.caption(z,(done?'✓ ':'')+label+(count?' ×'+count:''));
 },
 boardZone(fruit,l,r){
  const {g,t,c}=this,f=fruit?g.produce:g.board,done=fruit?f?.cuts===2:g.sliced();
  const z=this.zone(fruit?'dice':'board',l,r,587,810,fruit?1:0,()=>fruit?g.dice():g.cut());
  const {x,y,w}=z,bw=Math.min(362,w-16),size=Math.min(157,bw*.6);
  this.shadow(x,y+58,bw*.54,35);this.fit('block',x,y,bw,184);
  if(!f){this.paw(x,y,29,'#a2612e83');this.caption(z,g.available(1)?'共用砧板':'切肉砧板');return}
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
    this.chefHands(x-size*.33,blade,y-12+165*(1-ramp(t-f.placed,0,.13)+(done?ramp(age,.07,.25):0)),hit,Math.min(.42,bw/650));
    c.restore()
   }
  }
  if(f.use)this.text(f.use==='patty'?'汉堡肉饼':'沙拉牛肉粒',x,611,19,'#fff6da',800,w-10,'#7b4623');
  const one=fruit?g.gear.prep:g.gear.knife;
  this.caption(z,done?fruit?'切好 · 入盒':'切好 · 待下锅':automatic||fruit&&g.gear.prep?'自动切配中':one?'一键切配':n?'再切一刀':'切两刀')
 },
 garden(p){
  const {g}=this;
  if(p.fruit.length){
   this.cabinet(p.board,p.end,588,807);
   const w=(p.end-p.board)/p.fruit.length;
   p.fruit.forEach((k,i)=>{
    const a=g.cfg.produce[k],l=p.board+i*w,n=g.bins[k];
    this.drawer(k,n?k:a.raw,a.name,l,l+w,590,806,1,()=>g.pickProduce(k),n)
   })
  }
  if(!p.salad)return;
  const items=['cubes','broccoli','carrot'].filter(k=>g.uses(k)),w=(877-p.bowlEnd)/items.length;
  this.cabinet(p.bowlEnd,995,401,576);
  items.forEach((k,i)=>{
   const a=g.cfg.produce[k],l=p.bowlEnd+i*w,n=g.bins[k];
   this.drawer(k,n||g.mix.includes(k)?a.chopped:k==='cubes'?'cubes':a.raw,g.mix.includes(k)?a.name:k==='cubes'&&!n?g.processing(k)?'切煎中':'煎肉粒':a.name,l,l+w,405,575,1,()=>g.pickProduce(k),n,g.mix.includes(k))
  });
  const z=this.zone('mix',877,995,405,575,1,()=>g.finishMix(),g.mixReady());
  this.fit('bowl',z.x,z.y+5,109,93);
  g.mix.forEach((k,i)=>this.fit(g.cfg.produce[k].chopped,z.x+[-16,16,0][i],z.y-(i===2?24:12),48,43));
  this.caption(z,g.mixReady()?g.mixKind()==='green'?'无胡萝卜':'全料出餐':'沙拉碗')
 },
 burger(p){
  const {g,t}=this,n=g.layers.length,b=g.patty,l=p.end;
  this.cabinet(l,1435,588,808);
  // 上下层面包从同一个保温格取，叠到肉饼时切换成面包顶。
  const k=n>=4?'cap':'bun',z=this.zone(k,l,l+128,589,808,2,()=>g.layer(k));
  this.rect(l+11,601,106,164,14,this.v(601,164,'#86b695','#276049'),'#efca81',3);
  for(let i=0;i<2;i++){
   const y=614+69*i;
   this.rect(l+18,y,92,61,9,this.v(y,61,'#4e281c','#c27633'),'#ffdfa0',2);
   this.fit(i?'bun':'cap',l+64,y+31,82,45);
   this.rect(l+36,y+1,56,6,3,'#ffd28a','#7d4925',1)
  }
  this.caption(z,n>=4?'盖面包':'面包底');
  this.drawer('leaf','leaf','生菜',l+128,l+236,589,698,2,()=>g.layer('leaf'),0,n>1);
  this.drawer('tomato','tomato','番茄',l+128,l+236,698,808,2,()=>g.layer('tomato'),0,n>2);
  this.drawer(b?'grilled':'patty',b?'grilled':'patty',b?'放肉饼':g.processing('patty')?'切煎中':'煎肉饼',l+236,1435,589,698,2,()=>b?g.layer('grilled'):g.startPatty(),0,n>3);
  const pack=this.zone('pack',l+236,1435,698,808,2,()=>g.packBurger(),n===5);
  const {x,y}=pack;this.oval(x,y+18,60,15,'#fff4da','#c39764',3);
  for(let i=0;i<n;i++){
   const u=i===n-1?ramp(t-g.layerAt,0,.18):1;
   this.fit(g.layers[i],x,y+13-[0,8,14,20,33][i]-(1-u)*17,93,39)
  }
  if(!n)this.paw(x,y+17,12,'#c0a374');
  this.caption(pack,n===5?'汉堡出餐':!b&&!n&&!g.processing('patty')?'汉堡台':(n+1)+' · '+g.cfg.layers[n][1])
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
  // 纵向汤柜，从熟鸡胸到搅打，最下层分碗。
  this.cabinet(3,183,402,808);
  this.rect(12,411,162,389,14,this.v(411,389,'#95b89b','#295a47','#133e34'),'#e0b86f',3);
  for(const y of [525,655])this.rect(11,y,165,7,3,'#ebc181','#633820',2);
  const top=this.zone('tear',5,182,404,527,3,()=>g.tear());
  this.oval(top.x,top.y+9,61,22,'#f9edce','#e4b270',3);
  if(s)this.fit('shreds',top.x,top.y,97,60);
  else{
   // 熟鸡胸用浅色肉纤维，与下方生鸡排区分。
   this.at(top.x,top.y,-.18,()=>{
    this.oval(0,1,43,21,this.v(-20,41,'#fffbe3','#f6d7aa','#ce8d58'),'#955c37',2);
    for(let i=-2;i<=2;i++)this.line([[12*i-8,-11],[12*i,0],[12*i+11,8]],'#ffecc9',3)
   })
  }
  this.caption(top,!s?'熟鸡胸 · 撕丝':s.tears===2?'鸡丝备好':'再撕一次');
  const mix=this.zone('puree',5,182,528,657,3,()=>g.puree(),s?.tears===2&&!m);
  this.fit(m?'blend':'blender',mix.x+(m&&!m.ready?Math.sin(70*t)*2:0),mix.y-4,114,83);
  this.timer(mix,m);this.caption(mix,!m?g.gear.mixer?'自动搅打':'搅打鸡丝':m.ready?'已打好':this.seconds(m));
  const pot=this.zone(h?.ready?'ladle':'stew',5,182,658,808,3,()=>h?.ready?g.ladle():g.stew(),h?.ready||m?.ready&&!h);
  this.fit(h?'pot':'stock',pot.x,pot.y-4,g.gear.stockpot?145:115,101);
  this.timer(pot,h);this.caption(pot,!h?'熬汤 · '+g.capacity()+' 碗':h.ready?'盛汤 · 余 '+h.left+' 碗':this.seconds(h))
 }
});
