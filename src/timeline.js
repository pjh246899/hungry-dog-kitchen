// 展示时钟与订单时钟隔离，门外过场不调用 start。所有营业动画只使用 g.t。
HK.Timeline=class{
 constructor(g){this.g=g;this.clear()}
 clear(){this.rewardAge=0;this.opening=false;this.age=0;this.time=0;this.pulses=[];this.ripples=[];this.arrived=Array(5).fill(-5);this.ghosts=[];this.bites=new WeakMap();this.lastSeated=[]}
 open(i,trial=false){
  if(this.opening||i>this.g.wallet.unlocked||this.g.screen!=='home')return;
  this.g.index=i;this.nextTrial=trial;this.opening=true;this.age=0;
 }
 step(dt){
  const g=this.g;
  if(g.screen==='home'){
   this.time+=dt;
   if(this.opening){
    this.age+=dt;
    if(this.age>=4.25){const trial=this.nextTrial;this.clear();g.start(g.index,trial)}
   }
  }else if(g.screen==='result'&&g.stars>0){
   this.rewardAge+=dt;
  }else if(g.active){
   g.advance(dt);this.time=g.t;
   for(let d of g.seats)if(d){
    if(d.phase==='leave'&&!this.lastSeated.includes(d)){
     this.lastSeated.push(d);this.ghosts.push({d,end:g.t+this.leaveTime(d)});
    }
    if(d.eating)this.bites.set(d,g.t);
   }
   this.ghosts=this.ghosts.filter(o=>o.end>g.t);
   for(const e of g.events){
    if(e.type==='take')this.arrived[e.slot]=e.time;
    if(e.type==='start')this.clear();
   }
  }
  this.ripples=this.ripples.filter(o=>this.time-o.t<.45&&o.t<=this.time);
 }
 leaveTime(d){return d.cancelled?P.exitTimes[d.seat]:.42+P.out[d.seat].length/430}
 // 首轮逐只走过前门，末段沿纵深走远，前景独立遮挡门槛。
 outside(){
  return [['golden',251,682,1.12,1,.07],['corgi',419,738,.87,1,.82],['lab',1165,702,1.07,-1,1.56]].map(([k,x,y,sc,dir,delay],i)=>{
   const a=this.opening?this.age-delay:-1;
   const rise=ramp(a,.14,.68),p=pace((a-.53)/1.48),near=ramp(p,.47,.61);
   const px=mix(x,720+(i-1)*19,1-(1-p)**1.6),py=mix(y,523,p)+Math.sin(p*Math.PI)*22;
   return {k,x:px,y:py,sc:sc*(1-.58*p),dir,t:this.time+i*1.05,alpha:1-ramp(p,.79,.99),
    o:{sit:1-rise,motion:ramp(p,0,.12)*(1-ramp(p,.87,1)),dist:Math.hypot(px-x,py-y)*(1-.31*p),bark:!this.opening&&i===1?Math.max(0,Math.sin(this.time*3))**14:0,away:near}};
  }).sort((a,b)=>a.y-b.y);
 }
 pose(d){
  const g=this.g,t=g.t,age=t-d.since,i=d.seat,k=d.breed;
  let x=P.seats[i],y=P.foot,dir=P.facing[i],sc=HK.dogData[k].scale*(P.seats.length>=6?.82:P.seats.length===5?.9:1),alpha=1,o={sit:1,bowlX:P.bowl(i)[0]};
  if(d.phase==='enter'){
   const u=age/(d.entry||g.r.enter),p=pace(u/.87),q=P.enter[i].pose(p);
   x=q.x;y=q.y;dir=u<.87?1:P.facing[i];
   alpha=ramp(u,0,.09);sc*=.71+.29*ramp(p,0,.55);
   o={sit:ramp(u,.78,1),dist:q.s,axis:Math.abs(q.dx)/Math.hypot(q.dx,q.dy),motion:ramp(u,0,.07)*(1-ramp(u,.73,.88))};
  }else if(d.phase==='leave'){
   const turn=d.cancelled?.62:.37,u=sat((age-turn)/(this.leaveTime(d)-turn)),q=P.out[i].pose(pace(u));
   x=q.x;y=q.y;dir=age<turn-.05?dir:-1;alpha=1-ramp(u,.88,1);
   sc*=1-.35*ramp(u,.76,1);
   o={eat:d.paid?1-ramp(age,0,.25):0,frustrated:d.cancelled?1:0,bark:d.cancelled?Math.sin(Math.PI*sat(age/.22)):0,sit:d.paid?0:1-ramp(age,.17,.56),dist:q.s,axis:Math.abs(q.dx)/Math.hypot(q.dx,q.dy),away:ramp(u,.64,.77),motion:ramp(u,0,.06)*(1-ramp(u,.85,1)),bowlX:P.bowl(i)[0]};
  }else if(g.theft?.actor===d&&g.theft.phase==='move'){
   const u=sat(1-(g.theft.until-t)/g.r.chase),victim=P.bowl(g.theft.target.seat);
   const delta=victim[0]-x,l=Math.abs(delta)-85;
   const s=l*pace(2*Math.min(u,1-u));dir=Math.sign(delta)*(u>.5?-1:1);
   x+=s*Math.sign(delta);y+=61*Math.sin(Math.PI*u);
   o={sit:0,dist:s,motion:1};
  }else{
   const eat=d.eating?ramp(t-d.eating.start,.01,.36):1-ramp(t-(this.bites.get(d)??-10),0,.26);
   const alert=g.theft?.actor===d;
   const mood=g.mood(d),since=t-(d.moodAt??t);
   const pulse=dt=>Math.sin(Math.PI*sat(dt/.235));
   const dt=t-(d.barked??-10);
   o.look=mood?Math.sin(t*(mood===1?2.75:5.2)+d.id)*ramp(since,0,.35):0;
   o.frustrated=mood>=2?(mood===3?1:.65):0;
   o.bark=alert?Math.max(0,Math.sin(t*7))**8:mood>=2?Math.max(pulse(dt),mood===3?pulse(dt-.31):0):0;
   o.sit=alert?1-ramp(t-g.theft.until+g.r.alert,.1,.45):1-eat;
   // 同口味的锅里开始出香时，朝料理台探头，警戒或进食优先。
   const smells=g.hasScent(d)&&!d.eating&&!alert&&mood<2;
   o.scent=smells?ramp(t-(g.panList()[0]||g.patty||g.simmer).start,.32,1.25)*(.75+.25*Math.sin(t*9+d.id)):0;
   o.happy=d.pleased!==undefined?1-ramp(t-d.pleased,.6,1.8):0;
   o.eat=Math.max(eat,Math.sin(Math.PI*sat((t-(d.tinAt??-9))/1.1)));o.sit=Math.min(o.sit,1-o.eat);
  }
  return {k,x,y,sc,dir,t:t+d.id*1.23,o,alpha};
 }
};
