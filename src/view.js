// 通用手绘界面与按钮。点击命中与视觉共用同一逻辑坐标。
class View extends HK.Paint{
 constructor(ctx,art,g,clock,audio){
  super(ctx,art);this.g=g;this.clock=clock;this.audio=audio;
  this.hits=[];this.hover='';this.pressed='';this.dog=new HK.Dog(this);
 }
 get t(){return this.clock.time}
 hit(id,x,y,w,h,action){
  if(this.hideInput)return false;
  this.hits.push({id,x,y,w,h,action});return this.hover===id||this.pressed===id}
 locate(x,y){return this.hits.findLast(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)}
 panel(x,y,w,h,green=false,r=24){
  this.shade(()=>this.rect(x,y+4,w,h,r,green?'#124732':'#af6936','#633815',2),4,9);
  this.rect(x,y,w,h,r,green?this.v(y,h,'#468964','#21553e'):this.v(y,h,'#fffef4','#ffefcd'),green?'#fce2a2':'#fff6e0',3);
 }
 button(id,x,y,w,h,label,fn,tone='sage',size=28){
  const active=this.hit(id,x-w/2,y-h/2,w,h,fn),gold=tone==='gold',white=tone==='white';
  const top=y-h/2+(this.pressed===id?4:active?-3:0),r=h*.47;
  this.shade(()=>this.rect(x-w/2,top+7,w,h,r,gold?'#a14814':white?'#a27040':'#15422e','#532916',3),7,12);
  this.rect(x-w/2,top,w,h,r,this.v(top,h,...(gold?['#fff4a2','#ffcb36','#ff981b']:white?['#fffdf3','#ffeab9']:['#6eb787','#338154','#206444'])),'#fff6ce',4);
  this.rect(x-w/2+6,top+6,w-12,h-12,r-5,null,active?'#fffeec':'#fff7ca73',2.5);
  if(label==='开门营业')this.paw(x-124,top+h/2,22,'#7a4319');
  if(id==='chooseChef')this.chefBadge(x-101,top+h/2,24);
  this.text(label,x+(label==='开门营业'||id==='chooseChef'?23:0),top+h/2,size,gold||white?'#602f12':'#fff9dc',900,w-26);
 }
 small(id,x,y,fn){
  const hot=this.hit(id,x-39,y-39,78,78,fn);y-=hot?2:0;
  this.panel(x-31,y-31,62,62,true,31);const f='#fff8db';
  if(id==='pause')for(let d of [-11,3])this.rect(x+d,y-13,8,26,3,f);
  else if(id==='sound'){
   this.rect(x-16,y-6,9,13,3,f);
   for(let i=0;i<8;i++)this.rect(x-9+i,y-6-i,2,12+i*2,1,f);
   if(this.audio.enabled){
    for(let r of [8,15]){this.c.beginPath();this.c.arc(x,y,r,-.82,.82);this.fill(null,f,3.5)}
   }else{this.line([[x+5,y-5],[x+15,y+5]],f,4);this.line([[x+5,y+5],[x+15,y-5]],f,4)}
  }else{
   let s=id==='prev'?-1:1;this.line([[x-5*s,y-10],[x+5*s,y],[x-5*s,y+10]],f,5);
  }
 }
 coin(x,y,r){
  this.oval(x,y+3,r,r,'#ad5112','#8a4814');this.oval(x,y,r,r,this.v(y-r,2*r,'#fff794','#ffbd25','#ff990f'),'#fff0a2',3);
  this.oval(x,y,r*.81,r*.81,'#ffc43d','#d9851b',2);this.paw(x,y,r*.72,'#ae5911');
 }
 purse(x,y){this.panel(x,y,158,52,false,26);this.coin(x+26,y+26,23);this.text(this.g.wallet.coins,x+99,y+27,28,'#70401b',800,92)}
 star(x,y,r,on){
  const c=this.c;c.beginPath();
  for(let i=0;i<10;i++){const a=Math.PI*i/5-Math.PI/2,l=r*(i%2?.53:1);c.lineTo(x+l*Math.cos(a),y+l*Math.sin(a))}
  c.closePath();c.lineJoin='round';this.fill(on?this.v(y-r,2*r,'#fffa9c','#ffcb36','#fa8b13'):'#dfcdb0',on?'#b86314':'#ac8c5a',3);
 }
 dogLayer(p){this.alpha(p.alpha,()=>this.dog.draw(p.k,p.x,p.y,p.sc,p.dir,p.t,p.o))}
 halo(x,y,w,h){
  this.shade(()=>this.rect(x,y,w,h,28,null,'#fffbe1',5+Math.sin(this.t*6)),0,14,'#ffb500');this.rect(x+5,y+5,w-10,h-10,23,null,'#ffbe38',3);
 }
 title(){
  const {g,clock:a,t,c}=this,age=a.age,opening=a.opening,door=ramp(age,.04,.93);
  this.backdrop('outside',()=>this.img('outside',720,405,1441));
  // 左右门叶各自绕外边缘转动，门洞是真正独立的背景。
  const leaf=this.art.doors;
  for(const side of [-1,1]){
   const w=142*(1-.93*door),height=405,y=562;
   const x=720+side*141;
   c.save();c.translate(x,y);c.transform(-side,-.13*door,0,1,0,0);
   c.drawImage(leaf,0,0,370,leaf.height,0,-height,w,height);c.restore();
  }
  for(let x of [443,997])this.line([[x,-9],[x,79]],'#80411b',9);
  this.at(720,132,Math.sin(t*1.24)*.004,()=>this.img('title',0,0,754));
  this.clock.outside().forEach(p=>this.dogLayer(p));
  // 前景花丛、空中的微尘和花瓣运动彼此独立。
  this.at(0,815,Math.sin(t*1.3)*.018,()=>this.img('hedge',-32,24,360,0,1));
  this.at(1440,828,-Math.sin(t*1.4)*.02,()=>this.img('hedge',-32,34,380,0,1),-1,1);
  for(let i=0;i<28;i++){
   const x=(147*i+20*Math.sin(i+t*.6))%1450,y=(i*103+t*(11+i%6))%840;
   this.alpha(.33+Math.sin(t*1.8+i)*.27,()=>this.oval(x,y,2+i%4,2,'#fffbd4',null,0,t+i));
  }
  if(opening){
   this.hits=[];this.alpha(ramp(age,3.78,4.25),()=>this.rect(0,0,W,H,0,'#fff1ca'));return;
  }
  if(!this.audio.started&&this.audio.enabled){
   this.button('listen',132,127,204,58,'开启音乐',()=>this.audio.unlock(),'sage',24);
  }
  const rec=HK.recommendGear(g.wallet,g.index);
  this.button('shop',450,57,200,64,'设备商城',()=>this.openShopFor(null),'gold',28);this.purse(31,29);if(g.wallet.cans){this.panel(204,29,121,52,false,26);this.img('tin',234,54,50);this.text('× '+g.wallet.cans,288,55,24)}this.small('sound',1370,57,()=>this.audio.toggle());
  this.button('chooseChef',1167,237,275,66,'选择你的角色',()=>this.openChefs(),'sage',29);
  this.button('map',1167,150,275,66,'关卡地图',()=>this.showMap(),'gold',31);
  this.paw(1063,150,19,'#7c4319');
  this.button('trial',1167,61,281,72,'菜品练习',()=>{this.audio.play('open');a.open(Math.min(g.wallet.unlocked,g.index),true)},'sage',31);
  if(g.level.menu.includes('burger'))this.img('burger',1066,60,63);
  this.panel(514,305,412,60,false,30);this.text(g.index===9&&g.wallet.gear.stockpot?'熟鸡胸撕丝 · 一锅四碗':g.level.line,720,336,28,'#703f1f',800,395);
  const i=g.index,locked=i>g.wallet.unlocked;
  this.panel(571,497,298,59,true,28);this.text('第 '+(i+1)+' 关  ·  '+g.level.name,720,527,26,'#fffae2',800,267);
  if(i>0)this.small('prev',520,527,()=>g.index--);
  if(i<g.wallet.unlocked)this.small('next',920,527,()=>g.index++);
  if(rec&&g.index>=8){
   this.button('recommended',1167,328,303,63,'推荐 · '+rec.name,()=>this.openShopFor(rec),'gold',25)
  }
  this.button('start',720,648,369,100,locked?'先玩第 '+(g.wallet.unlocked+1)+' 关':'开门营业',()=>{this.audio.play('open');a.open(locked?g.wallet.unlocked:i)},locked?'white':'gold',locked?32:43);
  this.text(g.level.intro,720,748,26,'#fff9e4',800,498,'#633b1e');
  if(g.wallet.best[i])for(let k=0;k<3;k++)this.star(679+k*41,454,20,k<g.wallet.best[i]);
  if(g.wallet.volatile)this.text('仅本次保存',110,179,19,'#fffce5',700,166,'#5e321d');
 }
 draw(){
  const {g,c}=this;this.hits=[];c.save();c.imageSmoothingEnabled=true;
  if(g.screen==='home'){if(this.choosing)this.chefPage();else if(this.mapOpen)this.levelMap();else this.title()}else{
   this.stage();this.hud();if(g.active)this.heatHud();
   if(g.paused||g.screen==='result')this.modal();
   else if(g.t<.25)this.alpha(1-g.t/.25,()=>this.rect(0,0,W,H,0,'#fff1ca'));
  }
  if(g.screen==='home'&&g.shop)this.storefront();
  if(this.drag&&g.active)this.img(this.drag.food.kind,this.drag.x,this.drag.y,107);
  for(const r of this.clock.ripples){
   const p=sat((this.t-r.t)/.41);this.alpha((1-p)*.92,()=>this.oval(r.x,r.y,13+p*34,13+p*34,null,'#fff4af',5));
  }
  c.restore();
 }
}
HK.View=View;
