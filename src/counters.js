// 上层订单、出餐台和导航固定，横滑只移动下面可以操作的厨具。
Object.assign(HK.View.prototype,{
 fit(k,x,y,w,h){
  const a=this.art[k];this.img(k,x,y,Math.min(w,h*a.width/a.height));
 },
 counterState(i){
  const g=this.g;if(!g.available(i))return '';
  const ready=g.panList().find(p=>g.readyFor(p)>=3);
  if(i===0&&ready)return g.panLabel(ready);
  const timers=i===3?[[g.simmer,'熬汤'],[g.mixer,'搅拌'],[g.stock,'煮鸡']]:i===2?[[g.patty,'肉饼']]:i===0?g.panList().map((p,n)=>[p,'煎肉'+(n?'②':'')]):[];
  for(const [p,name]of timers)if(p?.ready)return name+'好啦';
  for(const [p,name]of timers)if(p)return name+' '+Math.max(0,(p.time||g.cfg.recipes[p.kind].time)+p.start-g.t).toFixed(1)+'s';
  if(i===0&&g.board)return g.sliced()?'待下锅':g.board.cutAt!=null?'切肉中':'点砧板';
  if(i===1&&(g.produce||g.mix.length))return g.produce?g.cfg.produce[g.produce.kind].name+' '+g.produce.cuts+'/2':'已加 '+g.mix.length+' 种';
  if(i===2&&g.layers.length)return g.layers.length+' / 5 层';
  return [g.unlockedFood('chicken')?'牛肉 · 鸡肉':'牛肉',g.unlockedFood('green')?'水果 · 沙拉':'鲜切水果','手叠五层','鸡丝慢熬'][i];
 },
 controls(){
  const {g,t}=this,guide=g.suggestion(),canOn=g.canUnlocked();
  if(canOn){
   const can=this.hit('can',1150,349,145,93,()=>g.chooseCan()),urgent=g.urgentGuest();
   this.panel(1158,357,129,77,g.canMode||can,25);
   if(urgent){
    const critical=g.mood(urgent)===3;
    this.rect(1157,356,131,80,26,null,critical?'#da3128':'#ffb216',5+2*Math.sin(t*7));
    if(critical)this.oval(1169,365,12,12,'#d93320','#ffefd6',2);
    if(critical)this.text('!',1169,365,19,'white');
   }
   this.img('tin',1192,396,59);this.text('×'+g.cans,1251,384,27,g.canMode||can?'#fff7cc':'#34250f');
   this.text(urgent?'喂'+urgent.name:g.canMode?'选客人':'可拖动',1251,413,20,g.canMode||can?'#fff7cc':urgent?'#b42e12':'#66421e',900,67);
  }
  const rm=this.hit('trash',1297,350,142,91,()=>g.discard());
  const word=g.selected>=0?'丢弃 −'+g.cost(g.slots[g.selected]):g.page===1&&g.produce?(g.produce.cuts?'丢弃 −'+g.cost(g.produce):'免费退料'):g.page===1&&g.mix.length?'丢弃 −3':g.page===0&&g.burnt()?'清锅':g.page===0&&g.board?(g.board.cuts?'丢弃 −'+g.cost(g.board):'免费退料'):'丢弃';
  this.tag(1366,400,127,word,rm||guide.key==='trash',23);
  if(canOn&&g.bonus&&t-g.bonus.at<1.85){
   const d=t-g.bonus.at;
   this.alpha((1.85-d)*3,()=>{this.img('tin',1251,299-d*39,65);this.text(g.bonus.full?'罐头已满':'罐头 +1',1346,305-d*39,27,'#fff8c7',900,123,'#694119')});
  }
  this.rect(0,447,1440,75,0,'#804423');
  // 未开放工位不再占位；已开放工位按数量均分整条导航。
  const pages=[0,1,2,3].filter(p=>g.available(p)),w=1440/pages.length;
  pages.forEach((i,n)=>{
   const x=w*n,active=g.page===i,hint=guide.page===i&&!active;
   const state=this.counterState(i),hot=state.endsWith('好啦');
   this.hit('nav'+i,x+2,447,w-4,74,()=>g.go(i));
   this.rect(x+3,452,w-6,62,19,active?this.v(452,62,'#428765','#155540'):this.v(452,62,'#fff4cf','#f4ce8b'),hint||hot?'#ffce43':'#fff1c0',hint?5:2);
   this.fit(['beef','salad','burger','soup'][i],x+43,481,66,56);
   this.text(g.cfg.counters[i],x+135,483,Math.min(28,w/13),active?'#fffee0':'#583317',900,Math.min(109,w*.31));
   this.rect(x+w*.56,462,Math.min(136,w*.39),41,19,hot?'#ac4220':hint?'#f6ab27':active?'#0e4734':'#f2c27e');
   this.text(state,x+w*.74,483,Math.min(22,w/16),hot||active?'#fffbe1':'#613416',800,Math.min(124,w*.35));
  });
 },
 drawCounter(){
  const {g,c,t}=this;
  c.save();c.beginPath();c.rect(0,522,W,288);c.clip();
  const draw=(page,x,ghost)=>{
   c.save();c.translate(x,0);this.hideInput=ghost;
   [this.meat,this.garden,this.burger,this.soup][page].call(this);this.hideInput=false;c.restore();
  };
  const a=g.slide,dx=a?Math.sign(g.page-a.from)*W*(1-ramp(t-a.at,0,.21)):0;
  if(a)draw(a.from,dx-Math.sign(dx)*W,true);
  draw(g.page,dx,Math.abs(dx)>18);
  c.restore();
 },
 // 每个食材整格可点。动画、文本和触点均使用相同的位置。
 zone(id,x,y,w,h,fn){
  const over=this.hit(id,x-w/2,y-h/2,w,h,fn),next=this.guide===id;
  if(next||over)this.halo(x-w/2+3,y-h/2+3,w-6,h-6);
  return next;
 },
 foodTile(id,asset,name,x,y,w,h,fn,dim=false){
  this.rect(x-w/2+4,y-h/2+4,w-8,h-8,22,this.v(y-h/2,h,'#d6984c','#a35726'),'#ffe5a1',2);
  const on=this.zone(id,x,y,w,h,fn);
  this.alpha(dim?.38:1,()=>{
   this.shadow(x,y+21,w*.38,19);
   this.fit(asset,x,y-21,w-29,h-54);
  });
  this.tag(x,y+h/2-26,w-24,name,on,22);
 },
 garden(){
  const {g,t,c}=this,f=g.produce,fruitOnly=!g.unlockedFood('green');
  const all=Object.entries(g.cfg.produce).filter(([key,item])=>g.unlockedFood(item.fruit?key:key==='carrot'?'salad':'green'));
  this.guide=this.nextStep();
  all.forEach(([key,item],i)=>{
   const x=105+194*(i%3),y=597+139*Math.floor(i/3);
   this.foodTile(key,item.raw,item.name+(g.mix.includes(key)?' ✓':''),x,y,188,136,()=>g.pickProduce(key));
  });
  this.img('block',789,666,349);
  const cut=this.zone('dice',790,666,385,271,()=>g.dice());
  const a=f&&g.cfg.produce[f.kind],age=t-g.diceAt;
  if(f){
   const u=ramp(t-f.placed,0,.15),n=all.findIndex(k=>k[0]===f.kind);
   const x=mix(105+194*(n%3),778,u),y=mix(576+139*Math.floor(n/3),656,u)-45*Math.sin(Math.PI*u);
   if(f.cuts===2&&!f.fruit)this.fit(a.chopped,x,y,198,144);
   else{
    const pic=this.art[a.raw],s=Math.min(166/pic.width,146/pic.height),w=pic.width*s,h=pic.height*s;
    for(let i=0;i<3;i++){
     const shift=(Math.min(i,f.cuts)-f.cuts/2)*14;
     c.drawImage(pic,i*pic.width/3,0,pic.width/3,pic.height,x-w/2+i*w/3+shift,y-h/2,w/3+.6,h);
    }
   }
   this.tag(764,565,240,f.cuts===2?'切好 · 点碗':g.gear.prep?'点一下切好':a.name+'  '+f.cuts+' / 2',cut,24);
  }else{
   this.paw(765,642,43,'#96532675');this.text('切配板',763,724,26,'#854622');
  }
  if(f){
   const strike=Math.sin(sat(age/.19)*Math.PI),rest=f.cuts===2?ramp(age,.12,.26):0;
   const move=f.cuts===2&&!g.gear.prep?1:f.cuts===1?ramp(age,.09,.2):0;
   this.chefHands(731-18*rest,750+move*56+rest*54,645+rest*24+205*(1-ramp(t-f.placed,0,.14)),strike,.435);
  }
  const ready=g.mixReady(),extra=ready&&f?.cuts===2;
  const bowl=this.zone('mix',1206,666,421,269,()=>ready?g.finishMix():g.addProduce());
  const fruit=f?.fruit&&!ready,stack=fruit?[]:g.mix;
  this.shadow(1215,716,160,32,.6);this.img('bowl',1210,658,217);
  for(let j=0;j<stack.length;j++){
   const q=j===stack.length-1?ramp(t-g.mixAt,0,.21):1;
   this.fit(g.cfg.produce[stack[j]].chopped,mix(780,1210+[1,-1,0][j]*40,q),mix(661,631+(j===2?-35:6),q)-77*Math.sin(q*Math.PI),104,77);
  }
  let label=f?(fruit?'装水果':'加入沙拉'):stack.length?'完成沙拉':'装碗';
  if(stack.length&&!f&&!['broccoli','cubes'].every(k=>stack.includes(k)))label='还需添加食材';
  if(extra)this.button('addExtra',1206,755,340,54,f.fruit?'单独装水果':'加入胡萝卜',()=>g.addProduce(),'gold',23);
  if(ready)this.tag(1211,extra?696:771,310,g.mixKind()==='green'?'出餐 · 无胡萝卜':'出餐 · 全料沙拉',true,24);
  else this.tag(1211,771,281,label,bowl,25);
  const subtitle=fruit?a.name:stack.length?stack.map(k=>k==='cubes'?'牛肉':g.cfg.produce[k].name).join(' · '):fruitOnly?g.gear.prep?'每份水果点一次':'每份水果切两刀':'水果单装 · 沙拉混搭';
  this.text(subtitle,1210,551,23,'#62371a',800,375,'#fff0ce');
 },
 gauge(x,y,p){
  const q=sat((this.t-p.start)/p.time);
  this.bar(x-94,y,188,13,q,p.ready?'#78ff82':'#ffbd30');
  if(p.ready)return;
  for(let n=0;n<4;n++){
   const u=(this.t*1.1+n*.27)%1;
   this.alpha(.8*(1-u),()=>this.line([[x-42+n*25,y-124-u*49],[x-37+n*25+Math.sin(u*6)*6,y-139-u*49],[x-43+n*25,y-154-u*49]],'#ffffe0',4));
  }
 },
 seconds(p){return Math.max(0,p.time+p.start-this.t).toFixed(1)+' 秒'},
 burger(){
  const {g,t}=this,n=g.layers.length,p=g.patty;
  this.guide=this.nextStep();
  this.foodTile('patty','patty','生肉饼',110,662,191,211,()=>g.startPatty());
  const pan=this.zone('grilled',363,663,285,270,()=>g.layer('grilled'));
  this.img('range',368,646,198);
  if(p){
   this.img('patty',363,614,123);this.alpha((t-p.start)/p.time,()=>this.img('grilled',363,614,123));this.gauge(364,708,p);
  }
  this.tag(364,769,228,p?p.ready?'点煎好的肉饼':this.seconds(p):'煎肉饼',pan,23);
  [['bun','下层面包'],['leaf','生菜'],['tomato','番茄'],['cap','上层面包']].forEach(([k,label],i)=>{
   this.foodTile(k,k,label,625+i%2*208,597+139*Math.floor(i/2),201,136,()=>g.layer(k),g.layers.includes(k));
  });
  const box=this.zone('pack',1182,665,474,268,()=>g.packBurger());
  this.shadow(1182,691,211,57);this.oval(1182,685,181,60,'#c09c6b');this.oval(1182,680,181,60,'#fff8df','#e5e5c2',5);this.oval(1182,680,151,47,'#eee4cb','#fefdf2',4);
  for(let i=0;i<n;i++){
   const u=i===n-1?ramp(t-g.layerAt,0,.21):1;
   this.img(g.layers[i],1182,676-[0,21,34,55,87][i]-(1-u)*59,[193,211,187,189,202][i]);
  }
  if(!n)this.text('组装台',1182,680,28,'#965f37');
  this.tag(1182,772,322,n===5?'点汉堡出餐':'第 '+(n+1)+' 层 · '+g.cfg.layers[n][1],box,24);
 },
 soup(){
  const {g,t}=this,s=g.stock,m=g.mixer,p=g.simmer;
  this.guide=this.nextStep();
  const step=(id,x,w,action,art,caption,timer,aw)=>{
   const on=this.zone(id,x,665,w,270,action);
   this.shadow(x,721,w*.39,25,.57);
   const shake=id==='puree'&&m&&!m.ready?Math.sin(t*67)*3:0;
   this.fit(art,x+shake,629,aw,190);
   if(timer&&id!=='puree')this.gauge(x,726,timer);
   if(timer&&id==='puree')this.bar(x-95,726,190,13,(t-timer.start)/timer.time,timer.ready?'#7bfb94':'#ffb639');
   this.tag(x,771,w-27,caption,on,23);
  };
  step('boil',144,267,()=>g.boil(),'stock',s?s.ready?'鸡肉已熟':'水煮 '+this.seconds(s):'煮鸡胸肉',s,214);
  // 只画鸡胸本体。沿水面遮住边缘，煮熟时逐渐变浅，水泡在肉的前面。
  if(!s?.ready){
   const c=this.c,q=s?sat((t-s.start)/s.time):0;
   c.save();c.beginPath();c.ellipse(144,590,67,25,0,0,TAU);c.clip();
   this.fit('white',144,587+q*6,95,51);
   if(s){
    this.alpha(q*.57,()=>this.oval(144,590,70,27,'#fff7d4'));
    for(let i=0;i<13;i++){
     const a=(t*1.8+i*.39)%1,r=1+3*Math.sin(a*Math.PI);
     this.oval(144+Math.cos(2.3*i)*56,606+Math.sin(i*2)*10-a*28,r,r*.86,'#f5fcff88','#fff9',1);
    }
   }
   c.restore();
  }
  step('tear',436,301,()=>g.tear(),'block',s?.tears===2?'鸡丝就绪':'撕鸡丝  '+(s?.tears||0)+' / 2',null,269);
  if(s?.ready){
   const q=s.tears/2;
   this.alpha(1-q,()=>{this.c.filter='saturate(0.38) brightness(1.34)';this.fit('white',429-60*q,628,152,107)});
   this.alpha(q,()=>this.fit('shreds',436+(1-q)*76,626-26*Math.sin(Math.PI*sat((t-(s.tearAt||0))/.21)),166,132));
  }else this.paw(436,627,36,'#95562780');
  step('puree',722,258,()=>g.puree(),m?'blend':'blender',m?m.ready?'搅拌完成':'搅拌 '+this.seconds(m):'搅拌机',m,177);
  step('stew',996,277,()=>g.stew(),p?'pot':'stock',p?p.ready?'汤熬好啦':'慢熬 '+this.seconds(p):'倒入慢熬',p,219);
  step('ladle',1284,275,()=>g.ladle(),'bowl',p?.ready?'点碗盛汤':'盛汤',null,184);
 }
});
