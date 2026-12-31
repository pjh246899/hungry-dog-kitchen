// 料理台属于玩家。取肉 → 切两刀成三段 → 煎锅 → 空碗 → 顾客。
// 只显示当前工序的下一次点击建议，不锁住其它工位。
Object.assign(HK.View.prototype,{
 tag(x,y,width,str,on=false,size=25){
  this.rect(x-width/2,y-21,width,44,21,on?'#16422d':'#74421f','#643614',2);
  this.rect(x-width/2,y-25,width,44,21,on?this.v(y-25,44,'#4c9563','#176047'):this.v(y-25,44,'#fffdf3','#ffe6b5'),on?'#fff6ae':'#fff5ce',2);
  this.text(str,x,y-2,size,on?'#fffce2':'#593116',800,width-12);
 },
 // 将同一块原料沿实际刀口拆开。切口左右的肉片发生不同的位移，未切侧仍连续。
 strips(kind,n,x,y,w,done=0,heat=false){
  const c=this.c,t=this.t;
  const beef=kind==='beef',raw=beef?'red':'white',hot=beef?'seared':'roast';
  const split=i=>i<=n?i:n;
  for(let i=0;i<3;i++){
   const delta=(split(i)-n/2)*(heat?5.2:12);
   const rise=heat?Math.sin(t*15+i*13)*(done>.999?.3:1.2):0;
   const a=heat?(i-1)*.08:0;
   const xi=x+delta+(i-1)*w/3,yi=y+rise+(heat?(i%2?6:-6):0);
   this.at(xi,yi,a,()=>{
    const draw=key=>{
     const pic=this.art[key],h=pic.height/pic.width*w;
     c.drawImage(pic,i*pic.width/3,0,pic.width/3,pic.height,-w/6,-h/2,w/3+.55,h);
    };
    if(done<1)draw(raw);
    if(done>0)this.alpha(done,()=>draw(hot));
   });
  }
 },
 kitchen(){
  const {g,t}=this,p=HK.islandPlan(g);
  this.guide=this.nextStep();
  this.backdrop('counter'+p.phase,()=>{
   const c=this.c;
   c.save();c.beginPath();c.rect(0,341,W,469);c.clip();this.img('worktop',720,586,1510);c.restore();
   this.rect(0,341,W,60,0,this.v(341,60,'#915a2d','#bf7d45','#884620'));
   this.rect(0,401,W,177,0,this.v(401,177,'#6d2e0e45','#ffda9059','#aa571529'));
   for(const y of [397,577])this.rect(0,y,W,10,0,this.v(y,10,'#ffe2a6','#a55728','#633415'))
  },'surface');
  this.rail();
  const raw=['beef','chicken'].filter(k=>g.unlockedFood(k));
  this.cabinet(p.start,p.meat,588,807);
  raw.forEach((k,i)=>{
   const y=588+i*220/raw.length;
   this.drawer('raw'+k,k==='beef'?'steak':'fillet',g.cfg.recipes[k].name,p.start,p.meat,y,y+220/raw.length,0,()=>g.prep(k))
  });
  this.boardZone(!!g.produce,p.meat,p.board);
  if(p.meatOnly){
   // 前两关与肉类专场：空余板面显示当前步骤，不增加新按钮。
   const z=g.board?g.sliced()?2:1:g.panList().length?3:0;
   ['取肉','切配','下锅','装盘'].forEach((word,i)=>{
    const x=1028+i*112;
    this.oval(x,674,38,38,i===z?'#276044':'#ffe5af','#fff4cd',3);
    this.text(i+1,x,675,30,i===z?'#fff8d4':'#85421d',900);
    this.text([false,g.gear.auto,g.gear.double,g.gear.autoPlate][i]?'自动'+word:word,x,741,24,'#633216',800,95,'#fff3c6')
   })
  }

  if(!p.meatOnly)this.garden(p);
  if(p.burger)this.burger(p);
  if(p.soup)this.soup();
  const first=p.panStart,count=g.gear.double?2:1,pw=(p.panEnd-first)/count;
  for(let i=0;i<count;i++)this.fryZone(i?'pan2':'pan',first+pw*i,first+pw*(i+1));
  const ready=!!g.readyMeat();
  const bowl=this.zone('bowl',p.panEnd,p.bowlEnd,401,575,0,()=>g.setBowl(),ready);
  this.fit('bowl',bowl.x,bowl.y+6,Math.min(172,bowl.w-9),107);
  if(!g.cleanBowl)this.fit('bowl',bowl.x,bowl.y-9,Math.min(172,bowl.w-9),107);
  this.caption(bowl,ready?'装盘':g.gear.autoPlate?'自动装盘':g.cleanBowl?'碗已就位':'备碗');
  this.rack();this.railDish()
 },
 fryZone(key,l,r){
  const {g,t}=this,a=g[key],h=a&&g.heat(a),done=a?.ready;
  const z=this.zone(h?(g.panList().find(q=>g.heat(q))===a?'heat':'heat2'):key,l,r,401,575,0,
   ()=>h?g.clearPan(a):done?g.take(a):a?g.notice('正在煎制'):g.cook(key),done&&!h);
  const {x,y,w}=z,width=Math.min(235,w-8);
  this.fit('range',x,y,width,143);
  if(a){
   const time=g.cfg.recipes[a.kind].time,q=sat((t-a.start)/time),age=g.readyFor(a);
   if(a.use==='patty'){
    this.fit('patty',x,y-16,width*.51,78);
    this.alpha(q,()=>this.fit('grilled',x,y-16,width*.51,78))
   }else this.strips(a.kind,2,x,y-18,Math.min(width*.49,95),ramp(q,.15,.95),true);
   this.timer(z,{...a,time});
   if(done&&!h&&g.index>=2&&!g.trial)this.bar(x-w*.36,526,w*.72,10,1-age/g.burnAfter(),age>3?'#fa5023':'#73e887');
   if(h)this.oval(x,y-13,width*.29,26,'#271709b0');
   if(h==='fire')for(let j=-2;j<=2;j++){
    const size=24+14*Math.cos(j)+7*Math.sin(10*t+j);
    for(const [v,col]of [[1,'#fa5015'],[.7,'#ffa122'],[.4,'#fff6b6']])this.oval(x+j*15,y+5-size*v,17*v,size*v,col,null,1,.17*Math.cos(j+t*8))
   }
   if(h==='spray')for(let i=0;i<9;i++)this.oval(x+36*Math.sin(i*6+t),y+23*Math.cos(i+t*6),17,15,'#ffffffe0');
   const name=h==='trash'?'丢弃 −'+g.cost(a):done?g.panLabel(a):(a.use==='patty'?'肉饼':a.use?'肉粒':g.cfg.recipes[a.kind].name)+' '+(time*(1-q)).toFixed(1)+'s';
   this.caption(z,name,h||age>3)
  }else this.caption(z,g.sliced()&&!g.gear.double?'点锅下肉':(g.gear.pan?'快热煎锅':'煎锅')+(g.gear.double?key==='pan'?' ①':' ②':''))
 },
 rack(){
  const {g,t}=this,w=430/g.slots.length;
  this.rect(1000,405,430,92,23,this.v(405,92,'#834426','#bc783f'),'#ffe2a7',3);
  g.slots.forEach((f,i)=>{
   const x=P.rack[i],pending=g.jobs.find(j=>j.source===i&&j.food),on=g.selected===i||f&&g.single()===i;
   const reserved=[g.job,g.job?.second].some(j=>j?.food&&j.source===i);
   const hot=this.hit('slot'+i,x-w/2,405,w,92,()=>g.select(i));
   this.oval(x,452,Math.min(w*.44,61),36,on?'#ffdc7e':g.gear.plate?'#a5d5c5':'#e4b274',on||hot?'#fffad3':'#955123',3);
   if(f&&this.drag?.food!==f){
    const u=ramp(t-this.clock.arrived[i],0,.18);
    this.fit(f.kind,x,448-10*Math.sin(u*Math.PI),Math.min(w-4,98),79);
    if(f.perfect)this.star(x+31,424,11,true)
   }else if(pending)this.fit(pending.food.kind,x,449,w*.65,70);
   else if(reserved)this.text('在途',x,452,20,'#694324',800,w-8);
   else this.paw(x,451,17,'#925832a3');
   if(this.guide==='slot'+i)this.oval(x,452,Math.min(w*.45,64),39,null,'#fff5a9',5)
  });
  if(g.plating?.food.perfect&&t-g.plating.at<.8)this.alpha(1-(t-g.plating.at)/.8,()=>this.text('完美出锅！',901,438-40*(t-g.plating.at),24,'#fff6cc',900,159,'#86401e'));
  if(g.canUnlocked()){
   this.zone('can',1195,1320,499,575,4,()=>g.chooseCan(),g.canMode||!!g.urgentGuest());
   this.fit('tin',1223,537,54,58);this.text('×'+g.cans,1282,539,25,'#60321b',900,58,'#fff7d4');
   if(g.urgentGuest())this.text('!',1245,514,27,'#be2817',900,25,'#fff6ba');
   if(g.bonus&&t-g.bonus.at<1.4)this.text(g.bonus.full?'已满':'罐头 +1',1255,502,22,'#fff4bc',900,120,'#60301a')
  }
  if(this.guide==='trash')this.oval(1377,538,45,37,'#ffdf7466','#fff5a9',4);
  this.hit('trash',1321,499,114,78,()=>g.discard());
  this.at(1377,539,this.hover==='trash'?-.1:0,()=>{
   this.rect(-26,-21,52,51,10,this.v(-21,51,'#fff5ce','#cba472'),'#74462e',3);
   this.rect(-30,-29,60,15,6,'#4c8c66','#53301f',3);this.rect(-11,-36,22,7,3,'#32674c');
   this.paw(0,6,15,'#986536')
  })
 }
});
