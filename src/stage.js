// 厨师站在案台内侧，远处的服务员和宠物共享脚底坐标。操作台单独截断远景。
Object.assign(HK.View.prototype,{
 stage(){
  const {g,c,clock,t}=this,people=[],wait=this.waiter.sample(g),n=g.level.seats,w=P.cardWidth;
  this.backdrop('room'+g.index+'-'+n,()=>{
   this.img('dining',720,-106,1440,.5,0);
   for(let i=0;i<n;i++){
    const x=P.seats[i],bay=n<=3?329:Math.min(329,w+8);
    this.shadow(x,294,bay*.55,55,.48);this.img('bay',x,258,bay);
   }
   if(n===2){
    // 第三席先收起，入口与走道留空。
    this.img('hedge',1444,361,253,0,1);
    this.at(1440,358,0,()=>this.img('hedge',-8,10,258,0,1),-1,1);
   }
  });
  const next=g.level.queue[g.next];
  if(next&&!g.seats.some(d=>d?.phase==='enter'&&t-d.since<.46)){
   const k=g.cfg.cast[next[0]].breed;
   people.push({y:259,paint:()=>this.dog.draw(k,111,259,HK.dogData[k].scale*.54,1,t+1.2)});
  }
  const item=g.slots[g.selected<0?g.single():g.selected];
  for(const d of g.seats){
   if(!d||d.phase==='leave')continue;
   const i=d.seat,x=P.seats[i],p=clock.pose(d),match=this.drag?.food.kind==='tin'?g.canFeed(d):g.accepts(d,item);
   if(d.phase==='in'){
    const hot=this.hit('dog'+i,x-w/2,8,w,332,()=>g.deliver(i));
    if(match||hot){this.oval(x,294,Math.min(147,w*.42),37,null,match?'#fff799':'#fffbe0',7);this.oval(x,294,Math.min(153,w*.44),43,null,'#ed9833',3)}
    const [bx,by]=P.bowl(i);
    if(t-d.tinAt<1.1){
     this.img('tin',bx,by,61,.5,1);
    }else if(d.eating){
     this.shadow(bx,by-1,46,12);this.img(d.eating.food.kind,bx,by,72,.5,1);
     this.bar(x-70,324,140,10,(t-d.eating.start)/d.eat,'#ffc843');
    }else if(!(g.job?.dog===d&&wait.drop>.3)){
     this.shadow(bx,by,42,10);this.img('bowl',bx,by,61,.5,1);
    }
    if(d.spare){const sx=P.spare(i)[0];this.img(d.spare.kind,sx,318,54,.5,1);this.text('备',sx,262,20,'#fff',800,33,'#583210')}
   }
   people.push({y:p.y,paint:()=>{
    this.dogLayer(p);
    if(d.eating){
     const [bx,by]=P.bowl(i);c.save();c.beginPath();c.rect(bx-42,by-26,84,27);c.clip();
     this.img(d.eating.food.kind,bx,by,72,.5,1);c.restore();
    }
   }});
  }
  for(const {d} of clock.ghosts){const p=clock.pose(d);people.push({y:p.y,paint:()=>this.dogLayer(p)})}
  if(g.gear.waiter)people.push({y:wait.y,paint:()=>this.waiter.draw(wait)});
  people.sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
  g.seats.forEach((d,i)=>{
   if(d?.phase!=='in')return;
   this.order(d,P.seats[i],this.drag?.food.kind==='tin'?g.canFeed(d):g.accepts(d,item));
   if(t-d.pleased<1.5)for(let j=0;j<3;j++){
    const u=(t-d.pleased-j*.18)/1.08;
    if(u<0||u>1)continue;
    this.alpha(Math.min(1,(1-u)*3),()=>this.at(P.seats[i]+82+26*j,236-95*u,Math.sin(u*6)*.23,()=>{
     c.beginPath();c.moveTo(0,12);c.bezierCurveTo(-32,-7,-11,-23,0,-10);c.bezierCurveTo(14,-24,30,-5,0,12);this.fill('#fa594d','#fff5c1',2.5);
    },.6+Math.sin(u*Math.PI)*.52));
   }
  });
  for(const fx of g.fx){let u=t-fx.start;this.alpha((1.1-u)*3,()=>this.text(fx.text,P.seats[fx.i],192-65*u,Math.min(35,24+P.cardWidth/25),fx.color,900,P.cardWidth*.85,'#fff8dc'))}
  this.kitchen(wait);
  if(wait.scoop>.005){c.save();c.beginPath();c.rect(0,P.counter,W,121);c.clip();this.waiter.draw(wait,true);c.restore()}
 },
 order(d,x,match){
  const {g,c,t}=this,mood=g.mood(d),low=mood>=2,red=mood===3,ref=d.refill;
  const alarm=red?'#c92e21':'#d86715',pulse=.5+.5*Math.sin(t*8),w=P.cardWidth,left=x-w/2,small=w<300;
  const pending=g.pending(d),needs=g.needs(d);
  const alert=g.theft?.actor===d&&g.theft.phase==='warn';
  const menu=[...new Set([...d.order,...(ref?d.likes:[])])],n=menu.length;
  const y=5,h=ref?127:106,nameX=left+Math.max(12,41*w/330),barX=left+w*.255,barW=w*.427,stateX=left+w*.697,stateW=w*.285;
  this.shade(()=>this.rect(left,y,w,h,22,match?'#fff7ce':red?'#ffebe2':'#fffaf0',low?alarm:match?'#ffb01f':'#945326',red?4+5*pulse:match?5:3));
  c.beginPath();c.moveTo(x-10,y+h-1);c.lineTo(x,y+h+8);c.lineTo(x+10,y+h-1);this.fill(match?'#fff7ce':'#fffaf0');
  const state=(g.canMode||this.drag?.food.kind==='tin')&&match?'喂罐头':match?'送这里':pending.length?'配送中':d.spare?'待开吃':d.eating?'进食中':ref&&!d.left.length?'续餐':g.trial?'练习保护':Math.ceil(d.patience)+' 秒';
  this.text(d.name,nameX,y+22,small?20:23,'#674229',900,small?60:69);
  this.bar(barX,y+13,barW,16,d.patience/d.max,low?alarm:mood===1?'#cba832':'#4ea772');
  this.rect(stateX,y+5,stateW,33,16,match?'#166045':low?alarm:'#e2eed8');
  this.text(state,stateX+stateW/2,y+22,small?17:20,match||low?'#fffde7':'#28593e',800,stateW-8);
  for(let i=0;i<n;i++){
   const k=menu[i],iw=(w-20)/n,px=left+10+iw*(i+.5),count=needs.filter(a=>a===k).length;
   const no=k==='green',name=g.cfg.recipes[k].name,fee=g.trial||small?'':' · '+g.cfg.prices[k]+'币';
   if(i)this.line([[px-iw/2,y+46],[px-iw/2,y+95]],'#e6c99e',2);
   this.alpha(count?1:.56,()=>{
    this.fit(k,px-(n===1?iw*.28:0),y+57,Math.min(58,iw*.58),39);
    this.text((small?(no?'去胡萝卜':name.length>4?name.slice(0,3):name):(no?'无胡萝卜沙拉':name))+fee,n===1?px+Math.min(20,iw*.2):px,y+(n===1?69:89),small?15:n===1?26:22,g.cfg.recipes[k].color,900,n===1?w*.44:iw-4);
   });
   const dx=n===1?left+w*.78:px+iw*.26,dy=y+(n===1?68:57);
   if(count)this.text('×'+count,dx,dy,small?18:22,'#5c301b',900,43);
   else{this.oval(dx,dy,13,13,'#267653');this.line([[dx-7,dy-1],[dx-2,dy+5],[dx+7,dy-6]],'#fff',3)}
  }
  if(ref){
   const value=Math.min(d.target,d.sat+(d.eating?g.cfg.recipes[d.eating.food.kind].value*sat((t-d.eating.start)/d.eat):0));
   this.text('饱腹',left+44,y+112,18);this.bar(left+78,y+106,w*.49,12,value/d.target,'#ec9329');this.text(Math.floor(value)+'/100',left+w-66,y+112,17);
  }
  if(alert){
   this.hit('stop'+d.seat,left+20,151,w-40,96,()=>g.intervene(d.seat));
   this.rect(left+28,161,w-56,76,24,'#b5351d','#fff4be',4);
   this.text('要抢食！点我制止',x,187,small?23:27,'#fffde8',900,w-70);this.bar(x-(w-70)/2,211,w-140,12,(g.theft.until-t)/g.r.alert,'#ffd340');
  }else if(g.theft?.target===d)this.text('当心！',x+w*.3,169,23,'#be3f1e',900,89,'#ffefcc');
  else if(!d.eating&&!pending.length&&t-(d.tinAt??-9)>1.1){
   const asking=mood===1&&(t-d.moodAt)%6.8<1.55;
   const caption=red?'要走啦':low?(t-d.barked<.68?'汪！':'等急了'):asking?'好了没？':g.hasScent(d)&&Math.sin(t*6+d.id)>.38?'好香':'';
   if(caption){
    const timed=low&&match,cw=timed?Math.min(149,w-30):Math.min(107,w-30);
    const label=timed?caption+' '+Math.ceil(d.patience)+'秒':caption;
    const yy=(ref?162:141)+(red?pulse*4:0);
    this.rect(left+10,yy-19,cw,38,18,low?alarm:'#fffbe4','#fff6e6',3);
    this.text(label,left+10+cw/2,yy,small?19:22,low?'#ffffff':'#713d23',900,cw-10);
   }
  }
 }
});
