// V0.6 单局引擎。表现层不能写订单，角色动画只读同一个固定步长时钟。
HK.Game=class{
 constructor(wallet,config=HK.config){
  this.trialBase=config.trial;this.wallet=wallet;this.cfg=config;this.r=config.rules;this.screen='home';this.index=wallet.unlocked;
  this.t=0;this.events=[];this.msg=null;this.paused=false;
 }
 get level(){return this.trial?this.cfg.trial:this.cfg.levels[this.index]}
 get active(){return this.screen==='play'&&!this.paused}
 emit(type,info={}){this.events.push({type,time:this.t,...info});if(this.events.length>64)this.events.shift()}
 say(text,seconds=1.9){this.msg={text,until:this.t+seconds}}
 start(index=this.index,trial=false){
  if(!Number.isInteger(index)||index<0||index>this.wallet.unlocked||!this.cfg.levels[index])return false;
  if(this.screen==='play')this.cashOut(false);
 this.sales=this.tips=this.waste=this.bonusCoins=0;this.lossText=null;this.closed=false;this.paidIds=new Set();this.refillAt=Array(trial?this.cfg.trial.seats:this.cfg.levels[index].seats).fill(0);this.gear={...this.wallet.gear};
 // 试做桌也只展示已解锁内容，不再免费提供未购买的设备。
 const menu=[...new Set(this.cfg.levels.slice(0,this.wallet.unlocked+1).flatMap(l=>l.menu))];
 const trialQueue=this.trialBase.queue.map(([dog,order,at])=>{
  const left=order.filter(k=>menu.includes(k));return [dog,left.length?left:[menu[menu.length-1]],at]
 });
 HK.layout.forSeats(trial?this.cfg.trial.seats:this.cfg.levels[index].seats);
 // 浏览器入口按路线长度设定出入场时间；默认配置仍用原有固定值。
 const layoutTimes=this.cfg.rules.entryTimes?{exitTimes:P.exitTimes,entryTimes:P.enter.map(r=>.34+r.length/414)}:{};
 this.cfg={...this.cfg,rules:{...this.cfg.rules,...layoutTimes},recipes:{...this.cfg.recipes},trial:{...this.cfg.trial,menu,queue:trialQueue}};
 this.r=this.cfg.rules;
 for(const k of ['beef','chicken'])this.cfg.recipes[k]={...this.cfg.recipes[k],time:this.gear.pan?(k==='beef'?2.4:2.1):HK.config.recipes[k].time};
 Object.assign(this,{screen:'play',paused:false,trial,index,t:0,acc:0,done:0,lost:0,rating:this.r.rating,lossAt:-10,barkAt:-10,mistakes:0,earned:0,stars:0,next:0,serial:0,selected:-1,pan:null,pan2:null,board:null,cleanBowl:false,perfects:0,bestChain:0,chain:0,chainEnd:0,flash:null,plating:null,lastCut:null,
  seats:Array(trial?this.cfg.trial.seats:this.cfg.levels[index].seats).fill(null),slots:Array(this.r.slots+(this.gear.plate?1:0)+(this.gear.nonstick?1:0)).fill(null),jobs:[],job:null,events:[],msg:null,fx:[],theft:null,stops:0,thefts:0});
  // 承接旧存档三个配送等级。轨道和餐架使用相同的取餐坐标。
  if(this.gear.senior||this.gear.skilled)this.gear.waiter=true;
  P.rack=Array.from(this.slots,(_,i)=>1000+(i+.5)*430/this.slots.length);
  this.initStations();this.emit('open');this.admit();return true;
 }
 home(){if(this.screen==='play')this.cashOut(false);
  const index=this.index;
  for(const k of Object.keys(this))if(!['cfg','r','wallet','trialBase'].includes(k))delete this[k];
  Object.assign(this,{index,screen:'home',paused:false,t:0,events:[],msg:null});
 }
 pause(on=true){if(this.screen==='play')this.paused=on}
 admit(){
  const {queue,seats}=this.level;
  for(let i=0;i<seats&&this.next<queue.length;i++){
   if(this.seats[i]||this.t<this.refillAt[i])continue;
   const [key,order,at]=queue[this.next];if(this.t<at)break;
   const card=this.cfg.cast[key];
   const max=this.level.patience||Math.round(card.patience*this.level.pace);
   this.seats[i]={...card,eat:this.trial?card.eat:3,patience:max,key,id:++this.next,seat:i,phase:'enter',entry:this.r.entryTimes?.[i]??this.r.enter,since:this.t,max,order:order.slice(),left:order.slice(),sat:0,target:card.refill?this.r.satiety:0,eating:null,spare:null,attempts:0,paid:false,warn:false,guard:0};
  }
 }
 shipments(){return [this.job,this.job?.second,...this.jobs].filter(Boolean)}
 canPair(){
  const j=this.job;
  return (this.gear.skilled||this.gear.senior)&&j?.type==='serve'&&!j.second&&!j.delivered&&this.t-j.start<=.1;
 }
 pending(d){return this.shipments().filter(j=>j?.type==='serve'&&!j.delivered&&j.dog===d)}
 // 推演已锁定餐食的占位。只有吃完才能真正核销原单。
 forecast(d,foods=[]){
  const left=d.left.slice();let sat=d.sat,ok=false;
  for(const f of foods){
   const at=left.indexOf(f.kind);ok=at>=0||!!(d.refill&&d.likes.includes(f.kind)&&sat<d.target);
   if(!ok)continue;
   if(at>=0)left.splice(at,1);sat=Math.min(d.target,sat+this.cfg.recipes[f.kind].value);
  }
  return {left,sat,ok,full:!left.length&&sat>=d.target};
 }
 promised(d){return [d.eating?.food,d.spare,...this.pending(d).map(j=>j.food)].filter(Boolean)}
 serve(i){
  if(!this.active)return false;
  const d=this.seats[i],f=this.slots[this.selected];
  if(!d||d.phase!=='in')return false;
  if(!f){this.say(d.refill?'原单送齐，饱腹达到 100':'先选出餐台上的成品');return false}
  if(this.theft?.actor===d&&this.theft.phase==='move'){this.say('等它回来再送');return false}
  const held=this.promised(d);
  if(held.length>=2){this.say('备用位满了，等它吃完一碗');return false}
  if(this.forecast(d,held).full){this.say('这一单够了，看看其他客人');return false}
  const valid=this.forecast(d,[...held,f]).ok,source=this.selected;
  if(!valid){this.mistakes++;this.breakChain();this.say('送错了，餐碗保留，连送中断');return false}
  this.slots[source]=null;this.selected=-1;this.msg=null;
  if(!this.gear.waiter){
   if(d.eating){d.spare=f;this.say('已放桌边，开吃后到账')}else this.bite(d,f);
   return true
  }
  this.jobs.push({type:'serve',dog:d,food:f,valid,source});
  if(valid){d.guard=this.t+this.r.grace;if(this.theft?.actor===d)this.theft=null}
  this.schedule();return true;
 }
 schedule(){
  // 只在站内装车窗口合并另一桌，避免途中凭空加餐。
  if(this.canPair()){
   const i=this.jobs.findIndex(x=>x.type==='serve'&&x.dog!==this.job.dog);
   if(i>=0){
    const [v]=this.jobs.splice(i,1),j=this.job;
    const duration=j.duration+(this.gear.senior?.44:.56);
    v.dog.guard=Math.max(v.dog.guard,j.start+duration);
    j.second={...v,start:j.start,duration,delivered:false,dropSpare:!!v.dog.eating&&v.dog.eating.start+v.dog.eat>j.start+duration};
   }
  }
  if(this.job||!this.jobs.length)return;
  const j=this.jobs.shift();
  this.job={...j,start:this.t,duration:j.type==='serve'?this.deliverTime():this.r.stop,delivered:false};
  this.job.dropSpare=!!j.dog.eating&&j.dog.eating.start+j.dog.eat>this.t+this.job.duration;
  // 发车才鸣笛，队列中的碗仍在架上。
  if(j.type==='serve')this.emit('dispatch',{id:j.dog.id,food:j.food.id,duration:this.job.duration});
  if(this.jobs.length&&this.canPair())this.schedule();
 }
 deliverTime(){return this.gear.senior?.58:this.gear.skilled?.73:this.r.deliver}
 returnTime(){return this.gear.senior?.34:this.gear.skilled?.42:this.r.returnTime}
 // 小火车空闲时检查所有碗，先照顾正在等餐的客人，再补桌边备用餐。
 autoServe(){
  if(!this.active||!this.gear.waiter||this.job&&!this.canPair()||this.jobs.length)return;
  const guests=this.seats.filter(d=>d?.phase==='in'&&this.promised(d).length<2&&
   !(this.theft?.actor===d&&this.theft.phase==='move'))
   .sort((a,b)=>Number(!!a.eating)-Number(!!b.eating)||a.patience-b.patience||a.id-b.id);
  for(const d of guests){
   if(this.job?.dog===d)continue;
   const needs=this.needs(d),i=this.slots.findIndex(f=>f&&needs.includes(f.kind));
   if(i<0)continue;
   const old=this.selected;this.selected=i;
   const sent=this.serve(d.seat);
   this.selected=this.slots[old]?old:-1;
   if(sent&&!this.canPair())return;
  }
 }
 updateTrain(){
  this.schedule();const trip=this.job;if(!trip)return;
  const age=this.t-trip.start;
  for(const j of [trip,trip.second].filter(Boolean)){
  if(!j.delivered&&age+1e-8>=j.duration){
   j.delivered=true;const d=j.dog;
   if(j.type==='serve'&&d.phase==='in'&&this.seats[d.seat]===d){
    const food=j.food;j.food=null;
    this.emit('arrive',{id:d.id,food:food.id});
    if(d.eating)d.spare=food;else this.bite(d,food);
    if(!this.pending(d).some(p=>p.valid))d.guard=0;
   }else if(j.type==='stop')this.float(d,'别急哦','#326753');
  }
  }
  if(age>=(trip.second||trip).duration+this.returnTime()){this.job=null;this.schedule()}
 }
 float(d,text,color='#306946'){this.fx.push({i:d.seat,text,color,start:this.t})}
 bite(d,food){
  const ordered=!food.stolen&&d.left.includes(food.kind);
  const extra=d.refill&&d.likes.includes(food.kind)&&d.sat<d.target;
  if(!ordered&&!extra){
   this.breakChain();this.mistakes++;this.float(d,'不合口味','#b43d27');this.say('退餐了，按气泡重新做一碗');
   this.emit('refuse',{id:d.id});return;
  }
  d.patience=Math.min(d.max,d.patience+d.max*this.r.recovery);
  d.eating={food,ordered,start:this.t};
  // 以实际开吃为准，备用餐只有接上时才算。偷来的餐不算配送。
  if(!food.stolen)this.recordServe(d,food);
  if(this.theft?.actor===d)this.theft=null;
  this.emit('eat',{id:d.id,food:food.id});this.syncMood(d);
 }
 finishBite(d){
  const {food,ordered}=d.eating;
  if(ordered)d.left.splice(d.left.indexOf(food.kind),1);
  d.sat=Math.min(d.target,d.sat+this.cfg.recipes[food.kind].value);
  d.eating=null;this.emit('ate',{id:d.id,food:food.id});
  if(!d.left.length&&d.sat>=d.target){this.leave(d,true);return}
  if(d.spare){const f=d.spare;d.spare=null;this.bite(d,f)}
 }
 leave(d,success){
  if(d.phase!=='in')return;
  d.phase='leave';d.since=this.t;d.spare=null;d.eating=null;
  this.refillAt[d.seat]=this.t+1.6;
  for(const j of this.pending(d))if(j.food)this.slots[j.source]=j.food;
  this.jobs=this.jobs.filter(j=>j.dog!==d);
  // 取消一站只退对应的那一盘，另一盘仍随原车到站。
  for(const j of [this.job,this.job?.second])if(j?.dog===d&&!j.delivered){
   j.food=null;j.delivered=true;
  }
  if(this.theft&&[this.theft.actor,this.theft.target].includes(d))this.theft=null;
  if(success&&!d.paid){
   d.paid=true;this.done++;
   
  }else if(!success){
   // phase 在方法入口处锁定。同一位客人即使有多份未送餐，也只扣一次。
   this.breakChain();this.lost++;d.cancelled=true;d.left.length=0;d.patience=0;
   this.rating=Math.max(0,this.rating-this.r.walkoutCost);this.lossAt=this.t;
   this.float(d,d.name+'离开  −'+this.r.walkoutCost+' 分','#c02c1c');
   this.emit('timeout',{id:d.id,rating:this.rating});
   if(this.canMode&&!this.seats.some(o=>o?.phase==='in'&&!o.eating&&!this.pending(o).length))this.canMode=false;
  }
 }
 // 按引用锁定要抢的那一碗，目标已吃完就取消，不能转抢新客人的餐。
 findTarget(a){
  const candidates=this.seats.filter(d=>d&&d!==a&&d.phase==='in'&&!d.refill);
  candidates.sort((b,c)=>Math.abs(b.seat-a.seat)-Math.abs(c.seat-a.seat));
  for(const target of candidates){const f=target.spare||target.eating?.food;if(f&&a.likes.includes(f.kind))return {target,food:f}}
  return null;
 }
 watchTheft(){
  if(!this.level.theft)return;
  const ev=this.theft;
  if(ev){
   const {actor:a,target:b,food:f}=ev;
   const spare=b.spare===f,eating=b.eating?.food===f;
   if(a.phase!=='in'||b.phase!=='in'||a.eating||(!spare&&!eating)){this.theft=null;return}
   if(this.t<ev.until)return;
   if(ev.phase==='warn'){ev.phase='move';ev.until=this.t+this.r.chase;return}
   if(spare)b.spare=null;
   else{b.eating=null;if(b.spare){const next=b.spare;b.spare=null;this.bite(b,next)}}
   this.theft=null;this.thefts++;this.breakChain();this.mistakes++;f.stolen=true;
   this.float(b,'被抢啦','#be3e25');this.say(b.name+'的餐被抢了，记得补一份');
   this.emit('stolen',{id:a.id});this.bite(a,f);return;
  }
  for(const a of this.seats){
   if(!a?.steals||a.phase!=='in'||a.eating||a.sat<=0||a.sat>=a.target||a.attempts>=this.r.eventLimit||this.pending(a).some(j=>j.valid))continue;
   const match=this.findTarget(a);if(!match)continue;
   a.attempts++;this.theft={actor:a,...match,phase:'warn',until:this.t+this.r.alert};this.emit('alert',{id:a.id});break;
  }
 }
 intervene(i){
  const ev=this.theft;if(!this.active||!ev||ev.phase!=='warn'||ev.actor.seat!==i)return false;
  this.theft=null;this.stops++;this.jobs.unshift({type:'stop',dog:ev.actor});this.schedule();
  this.emit('stop',{id:ev.actor.id});this.say('拦住啦，给'+ev.actor.name+'再做一碗');return true;
 }
 // 按各犬自己的耐心总量分段，续餐、抢食个性不改变情绪规则。
 mood(d){
  if(d.cancelled)return 4;
  if(d.eating||d.phase!=='in'||this.trial)return 0;
  const p=d.patience/d.max;
  return p<=this.r.critical+1e-8?3:p<=this.r.agitated+1e-8?2:p<=this.r.attention+1e-8?1:0;
 }
 syncMood(d){
  const next=this.mood(d);
  if(next!==(d.mood||0)){
   d.moodAt=this.t;
   if(next>=2)d.callAt=this.t;
   if(next===3)this.emit('warning',{id:d.id});
  }
  d.mood=next;d.warn=next>=2;
 }
 // 全场共用一个叫声间隔。先照顾红色预警，等餐与进食时不催。
 callGuests(){
  if(this.trial||this.t-this.barkAt<this.r.barkGap)return;
  const waiting=this.seats.filter(d=>d?.phase==='in'&&d.warn&&!d.eating&&
   this.t>=d.callAt&&this.t>d.guard&&!this.pending(d).length&&this.t-(d.tinAt??-10)>1.1);
  const d=waiting.sort((a,b)=>b.mood-a.mood||a.callAt-b.callAt||a.patience-b.patience)[0];
  if(!d)return;
  const urgent=d.mood===3;d.barked=this.barkAt=this.t;d.callAt=this.t+(urgent?2.35:4.8);
  this.emit('bark',{breed:d.breed,urgent,seat:d.seat,id:d.id});
 }
 advance(seconds){
  if(!this.active||!Number.isFinite(seconds)||seconds<=0)return;
  this.acc+=seconds;
  while(this.active&&this.acc+1e-9>=this.r.step){this.acc-=this.r.step;this.t+=this.r.step;this.tick()}
 }
 tick(){
  // 第 14 关截止即结算，最后一刻已开吃的餐正常入账，不把未完成的桌算作超时。
  if(this.level.duration&&this.t+1e-8>=this.level.duration){this.settle();return}
  if(this.chain&&this.t>this.chainEnd+1e-8)this.breakChain();
  this.fx=this.fx.filter(a=>this.t-a.start<1.1);
  if(this.msg&&this.msg.until<=this.t)this.msg=null;
  this.updatePans();
  this.updateBlade();
  if(this.gear.double&&this.sliced()&&this.freePan())this.cook();
  this.updateStations();this.updateTrain();this.autoServe();
  for(const d of this.seats){
   if(!d)continue;
   if(d.phase==='enter'){
    if(this.t-d.since>=d.entry){d.phase='in';d.since=this.t;this.emit('order',{id:d.id})}
   }else if(d.phase==='leave'){
    if(this.t-d.since>=(d.cancelled?(this.r.exitTimes?.[d.seat]??this.r.exit):this.r.exit))this.seats[d.seat]=null;
   }else if(d.eating){
    if(this.t-d.eating.start+1e-8>=d.eat)this.finishBite(d);
   }else if(this.t>d.guard&&!(this.theft?.actor===d&&this.theft.phase==='move')){
    d.patience=Math.max(this.trial?1:0,d.patience-this.r.step);
    if(d.patience<=1e-8)this.leave(d,false);else this.syncMood(d);
   }
  }
  this.watchTheft();this.callGuests();this.admit();
  if(this.next===this.level.queue.length&&this.seats.every(d=>!d))this.settle();
 }
 settle(){
  if(!this.active)return;
  this.cashOut(true);
  this.screen='result';
  this.selected=-1;this.slots.fill(null);this.pan=this.pan2=this.board=this.plating=this.job=this.theft=this.msg=null;
  this.jobs=[];this.fx=[];this.canMode=false;this.clearCounters();this.emit('result',{stars:this.stars});
 }
};
