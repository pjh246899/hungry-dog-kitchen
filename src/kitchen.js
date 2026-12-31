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
 kitchen(wait){
  const {g,c,t}=this,b=g.board,ready=g.panList().some(p=>p.ready),sliced=g.sliced();
  const command=this.nextStep();
  this.backdrop('counter',()=>{
   this.rect(0,345,W,465,0,'#825023');
   this.c.save();this.c.beginPath();this.c.rect(0,349,W,461);this.c.clip();this.img('worktop',720,597,1500);this.c.restore();
   // 窄出餐架与近端案台分层，杯碗不会盖住锅内肉片。
   this.rect(0,348,W,101,0,this.v(348,101,'#bf7739','#f2b567','#cc8745'));
   this.line([[0,347],[W,347]],'#ffdd96',6);
   this.line([[0,444],[W,444]],'#935423',12);
   this.line([[0,441],[W,441]],'#ffcf84',5);
   this.rect(517,352,416,92,34,'#98552d','#ffdda1',3);
 
  },'surface');
  for(let i=0;i<g.slots.length;i++){
   const x=P.rack[i],f=g.slots[i],selected=i===g.selected,held=wait.held&&wait.source===i;
   const queued=g.jobs.filter(j=>j.source===i&&j.food);
   const width=396/g.slots.length,scale=Math.min(1,width/121);
   c.save();c.translate(x,399);c.scale(scale,scale);c.translate(-x,-399);
   const hover=this.hit('slot'+i,x-width/2,347,width,100,()=>g.select(i));
   this.oval(x,399,57,39,selected?'#ffda58':'#c7864b',selected||f&&hover?'#fffbc2':'#e8ae64',4);
   if(!f&&!held&&!queued.length)this.paw(x,399,21,'#99572c');
   if(f){
    const u=ramp(t-this.clock.arrived[i],.11,.35);
    if(g.gear.plate){this.oval(x,407,54,29,'#b6e7df','#358c89',4);this.oval(x,407,45,22,'#f9fffb','#6cbeb2',2)}if(selected||g.single()===i||command==='slot'+i)this.oval(x,397,57,42,null,command==='slot'+i?'#96ffb6':'#fff8b2',4);
    if(u>=1&&this.drag?.food!==f)this.img(f.kind,x,436,86,.5,1);
    if(f.perfect&&u>=1)this.star(x+42,369,14,true);
   }
   if(held)this.img(wait.held,x,437,78,.5,1);
   queued.forEach((j,n)=>this.img(j.food.kind,x+(held||f?34:0)-n*30,432,held||f?53:76,.5,1));
   c.restore();
  }
  this.controls();
  this.drawCounter();
  if(g.plating){
   const {at,food,slot,origin}=g.plating,d=t-at,u=ramp(d,0,.35);
   if(this.drag?.food!==food&&d<.35&&g.slots[slot]===food)this.img(food.kind,mix(origin,P.rack[slot],u),mix(654,397,u)-74*Math.sin(u*Math.PI),mix(156,86,u));
   if(food.perfect&&d<1.13)this.alpha((1.13-d)*4,()=>this.text('完美出锅！',origin,607-d*49,34,'#fff6aa',900,254,'#974213'));
  }
 },
 meat(){
  const {g,c,t}=this,b=g.board,ready=g.panList().some(p=>p.ready),sliced=g.sliced(),command=this.nextStep();
  this.meatTransform=true;c.save();c.translate(144,161);c.scale(.8,.8);
   this.shade(()=>this.img('block',431,623,430),10,10);
  // 未解锁食材不占位、不显示，也不留下可点热区。
  for(let [i,k]of ['beef','chicken'].filter(k=>g.unlockedFood(k)).entries()){
   const y=527+171*i,hover=this.hit('raw'+k,4,y-72,199,163,()=>g.prep(k));
   const guide=command==='raw'+k;
   if(guide||hover)this.halo(11,y-68,184,151);
   this.shadow(107,y+37,98,30,.64);
   this.img(k==='beef'?'steak':'fillet',102,y-6,138);
   this.tag(104,y+62,122,g.cfg.recipes[k].name,guide,24);
  }
  // 近景案板。切每一刀都保留此前的切口。
  const x=431,y=609;
  const over=this.hit('board',210,455,439,349,()=>g.cut());

  if(command==='board'||over)this.halo(216,458,430,330);
  const last=t-(g.lastCut?.at??-10),stroke=sat(last/.21);
  if(b){
   const u=ramp(t-b.placed,0,.145);
   const ax=mix(127,x,u),ay=mix(b.kind==='beef'?515:685,y,u)-Math.sin(u*Math.PI)*71;
   this.shadow(ax,ay+31,180,58,.41);
   this.strips(b.kind,b.cuts,ax,ay,mix(152,306,u));
   if(!sliced)for(let j=b.cuts+1;j<=2;j++){
    const lx=x+(j-1.5)*102+6*b.cuts;
    c.save();c.setLineDash([7,6]);this.line([[lx,y-81],[lx,y+79]],j===b.cuts+1?'#fffbd7':'#fffada97',j===b.cuts+1?4:2.5);c.restore();
    if(j===b.cuts+1){this.oval(lx,y-85,9,9,'#ffb01f','#fffacc',3)}
   }
   if(last<.24){
    const lx=x+(b.cuts-1.5)*102+6*(b.cuts-1);
    this.alpha(1-stroke,()=>this.line([[lx,y-82],[lx,y+70]],'#ffefc5',6));
    for(let i=0;i<8;i++){
     const a=TAU*i/8,st=stroke*58;
     this.alpha(1-stroke,()=>this.oval(lx+st*Math.cos(a),y-14+Math.sin(a)*st,4,2,'#ffe4bf',null,1,a));
    }
   }
   // 手部与刀柄下方留白，计数固定在砧板上沿。
   this.tag(x-35,494,252,sliced?g.freePan()?'切好 · 点锅':'切好 · 待下锅':(b.cutAt==null?g.gear.knife?'点一下切三段':b.cuts?'再切一刀':'点两次切三段':'自动切肉中'),!sliced);
  }else{
   this.paw(x-36,605,46,'#a2623255');
   this.text('砧板',x-36,692,28,'#83491f');
  }
  // 单灶保持原位置；购买双灶后复用同一锅具美术，左右各有一份独立状态。
  for(const [n,key]of ['pan','pan2'].entries()){
   if(n&&!g.gear.double)continue;
   const p=g[key],px=g.gear.double?[720,940][n]:829,py=584,panReady=!!p?.ready;
   this.shade(()=>this.img('range',px+7,628,g.gear.double?220:287),9,9);
   const panHot=this.hit(key,px-150,451,300,353,()=>panReady?g.take(p):g.cook());
   if(panHot||command===key||panReady)this.halo(px-140,452,280,347);
   if(p){
    const duration=g.cfg.recipes[p.kind].time,elapsed=t-p.start,q=sat(elapsed/duration),u=ramp(elapsed,0,.23),age=g.readyFor(p);
    const perfect=panReady&&age<=g.r.perfect;
    this.oval(px,py,112,112,'#6d3c141f',panReady?perfect?'#88f798':'#ffc84a':'#ed7c28',5);
    const mx=mix(431,px,u),my=mix(609,py,u)-74*Math.sin(u*Math.PI);
    this.strips(p.kind,2,mx,my,mix(296,g.gear.double?132:169,u),ramp(q,.17,.96),true);
    for(let i=0;i<19;i++){
     const a=TAU*i/19,s=(t*1.6+i*.71)%1;
     this.alpha(1-s,()=>this.oval(px+(85+s*23)*Math.cos(a),py+(54+s*34)*Math.sin(a)-12*s,2.7,2.1,'#f8d273'));
    }
    for(let i=0;i<4;i++){
     const s=(t*1.15+i*.23)%1;
     this.alpha((1-s)*.85,()=>{
      const a=px-54+i*37+Math.sin(s*7)*7,z=py-29-s*66;c.beginPath();c.moveTo(a,z);c.bezierCurveTo(a-16,z-10,a+17,z-21,a,z-39);this.fill(null,'#fff7da',5)
     });
    }
    this.bar(px-95,687,189,15,panReady?1-age/(g.index>=2&&!g.trial?g.burnAfter():g.r.perfect):q,panReady?age>=3?'#eb5429':'#6cef94':'#ffbc39');
    this.tag(px,747,g.gear.double?205:253,panReady?g.panLabel(p):g.cfg.recipes[p.kind].name+'  '+(duration-elapsed).toFixed(1)+' 秒',true,20);
   }else this.tag(px,747,g.gear.double?205:177,sliced?'下锅':'煎锅 '+(g.gear.double?(n+1):''),sliced);
  }
  // 空碗是独立的装盘操作，提前分碗属于可选准备动作。
  const bowlHover=this.hit('bowl',1003,454,426,344,()=>g.setBowl());
  const bx=1210,by=594,laid=g.cleanBowl;
  if(ready&&!g.burnt()||bowlHover)this.halo(1030,465,360,318);
  this.shadow(bx,687,164,40,.55);
  this.img('bowl',bx+26,620,185);this.img('bowl',bx+26,598,185);
  const z=laid?ramp(t-g.bowlAt,0,.22):0;
  this.img('bowl',bx+26-93*z,576+45*z-57*Math.sin(z*Math.PI),185+22*z);
  this.tag(1210,748,242,g.burnt()?'等待清锅':ready?'点这里装盘':laid?'碗已就位':'备碗 / 装盘',!!ready);
  // 真实握刀手从玩家一侧进入画面。围绕握把下切，回弹后对准下一条切线。
  // 两次刀刃接触的峰值与逻辑时钟、声音完全共用同一组时间点。
  const elapsed=b?.cutAt==null?(last<.18?last+g.r.bladeTimes[g.lastCut.n-1]:-1):t-b.cutAt,[a,b2]=g.r.bladeTimes;
  const hit=Math.max(0,1-Math.min(Math.abs(elapsed-a),Math.abs(elapsed-b2))/.12);
  if(b){
   // 手切用已完成刀数定位，自动刀沿用原来的两个击打时刻。
   const move=b.cutAt!=null?ramp(elapsed,a+.04,b2-.075):b.cuts===1?ramp(last,.035,.18):b.cuts===2?1:0;
   const rest=sliced?ramp(last,.065,.23):0;
   this.chefHands(346-42*rest,mix(x-51,x+57,move)+65*rest,y-9+rest*32+260*(1-ramp(t-b.placed,0,.14)),hit,.57);
  }
  c.restore();this.meatTransform=false;
 }
});
