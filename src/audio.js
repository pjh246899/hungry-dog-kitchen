// 音乐、炉灶、犬吠与操作反馈四路混音。音量总开关也作用于已经开始的声音。
HK.Sfx=class{
 constructor(){
  this.enabled=true;this.started=false;this.last={};this.bank={};this.loops={};this.nextDog=0;
  // 分文件开发版预读音频。单文件版使用同一份内嵌 WAV，离线不发请求。
  this.raw={};
  for(const key of ['morning','service','cut1','cut2','dish','boil','sizzle','mixer','bark']){
   const b64=globalThis.PACKED_SOUND?.[key];
   this.raw[key]=b64?Promise.resolve(Uint8Array.from(atob(b64),s=>s.charCodeAt(0)).buffer):
    typeof window!=='undefined'?fetch('sound/'+key+'.wav').then(r=>r.arrayBuffer()).catch(()=>null):null;
  }
 }
 unlock(){
  if(!this.enabled)return;
  try{
   if(!this.a){
    const A=window.AudioContext||window.webkitAudioContext;
    const a=this.a=new A(),master=this.master=a.createGain();master.gain.value=.86;master.connect(a.destination);
    for(const key of ['music','kitchen','animals','ui']){
     const channel=this[key]=a.createGain();channel.connect(master);
    }
    // 只在首次手势初始化，资源解码结束后下一帧自行接入音轨。
    for(const [key,data]of Object.entries(this.raw)){
     data.then(bytes=>bytes&&a.decodeAudioData(bytes)).then(buf=>{if(buf)this.bank[key]=buf}).catch(()=>{});
    }
   }
   this.started=true;
   if(this.a.state!=='running')this.a.resume().catch(()=>{});
  }catch{this.enabled=false}
 }
 toggle(){
  this.enabled=!this.enabled;
  if(this.enabled)this.unlock();
  if(this.master)this.fade(this.master.gain,this.enabled?.86:0,.008);
 }
 fade(param,to,tau=.09){
  const t=this.a.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(to,t,tau);
 }
 // 录屏接到总线，与实际听到的开关和音量变化一致。
 set capture(dest){if(this.master&&dest)this.master.connect(dest)}
 source(id,bus,level,rate=1,loop=false,delay=0){
  const a=this.a;if(!this.bank[id]||!a)return;
  const src=a.createBufferSource(),gain=a.createGain();gain.gain.value=level;
  src.buffer=this.bank[id];src.loop=loop;src.playbackRate.value=rate;
  src.connect(gain);gain.connect(bus);src.start(a.currentTime+delay);
  return {src,gain};
 }
 bed(id,bus,volume,rate=1){
  let item=this.loops[id];
  if(!item&&volume){
   item=this.source(id,bus,0,rate,true);if(!item)return;this.loops[id]=item;
  }
  if(!item)return;
  const music=bus===this.music;
  if(!volume){
   this.fade(item.gain.gain,0,music?.11:.014);item.src.stop(this.a.currentTime+(music?.55:.09));
   delete this.loops[id];return;
  }
  if(item.target!==volume){item.target=volume;this.fade(item.gain.gain,volume,music?.14:.025)}
  if(item.rate!==rate){item.rate=rate;this.fade(item.src.playbackRate,rate,.5)}
 }
 sync(g,hidden=false){
  const a=this.a;if(!a)return;
  const on=this.enabled&&!g.paused&&!hidden;
  if(this.on!==on){this.on=on;this.fade(this.master.gain,on?.86:0,.009)}
  if(!on)return;
  const hot=f=>f&&!f.ready,playing=g.active;
  // 忙碌时小幅渐进加速，避免突然换歌打乱顾客提示。
  const busy=playing&&(g.seats.some(d=>d?.phase==='in'&&d.warn)||[...g.panList(),g.stock,g.simmer,g.mixer,g.patty].filter(hot).length>=2);
  this.bed('morning',this.music,g.screen==='home'?.36:0);
  this.bed('service',this.music,playing?.275:0,busy?1.065:1);
  this.bed('sizzle',this.kitchen,playing&&(g.panList().some(hot)||hot(g.patty))?.21:0);
  this.bed('boil',this.kitchen,playing&&(hot(g.stock)||hot(g.simmer))?.23:0);
  this.bed('mixer',this.kitchen,playing&&hot(g.mixer)?.25:0,1.13);
 }
 // 菜品就绪和急单优先。音乐和吠叫声会短暂降低，再平滑恢复。
 duck(important){
  const t=this.a.currentTime;
  for(const bus of important?[this.music,this.animals]:[this.music]){
   const p=bus.gain;p.cancelScheduledValues(t);p.setTargetAtTime(important?.34:.62,t,.015);
   p.setTargetAtTime(1,t+(important?.42:.24),.115);
  }
 }
 tone(from,to,duration,volume,delay=0,type='sine'){
  const a=this.a,t=a.currentTime+delay,osc=a.createOscillator(),gain=a.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(volume,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain);gain.connect(this.ui);osc.start(t);osc.stop(t+duration+.01);
 }
 play(key,e={}){
  const a=this.a;if(!a||!this.enabled||this.on===false)return;
  const t=a.currentTime;
  if(t-(this.last[key]??-5)<(key==='warning'?.9:key==='cut'?.012:.04))return;
  this.last[key]=t;
  // 并发时减少鸣笛，咔嗒声的间隔跟随车速。到站双铃叠加瓷碗声。
  if(key==='dispatch'){
   if(t-(this.whistleAt??-6)>3.5){
    this.whistleAt=t;
    for(const offset of [0,.145]){
     this.tone(630,830,.17,.07,offset);
     this.tone(943,1240,.16,.043,offset)
    }
   }
   for(let i=0;i<5;i++){
    const delay=(.21+i*.125)*e.duration;
    this.tone(195,70,.058,.052,delay,'triangle');
    this.tone(320,125,.042,.031,delay+.045,'triangle')
   }
   return
  }
  if(key==='arrive'){
   this.tone(1260,1256,.25,.085);this.tone(2522,2514,.13,.021);
   this.tone(1680,1675,.24,.065,.075)
  }
  if(key==='bark'){
   if(t<this.nextDog)return;this.nextDog=t+1.56;
   const rate=({corgi:1.13,golden:.99,lab:.9})[e.breed]||1;
   this.source('bark',this.animals,.27,rate);
   if(e.urgent)this.source('bark',this.animals,.21,rate*1.045,false,.31);
   return;
  }
  if(key==='cut'){
   this.duck(false);this.source(e.n===1?'cut1':'cut2',this.ui,.72,e.meat?.96:1.1);return;
  }
  if(key==='ceramic'||key==='take'||key==='arrive'){
   this.source('dish',this.ui,key==='arrive'?.24:.52,key==='arrive'?.88:1);return;
  }
  if(key==='paid'){
   // 收银铃与细小硬币碰撞声分层，听感和出锅提示分开。
   this.duck(false);this.tone(1160,1140,.23,.093);this.tone(1700,1660,.46,.084,.084);
   this.tone(2830,2150,.075,.035,.12,'triangle');return;
  }
  if(key==='ready'||key==='alert'||key==='warning')this.duck(true);
  const spec={tin:[690,1320,.31],bonus:[890,1960,.46],switch:[376,563,.07],layer:[343,195,.12],tear:[230,113,.13],prep:[298,125,.14],perfect:[1020,1880,.21],combo:[843,1786,.29],open:[1150,1310,.23],ready:[1550,1550,.29],dispatch:[510,710,.07],eat:[260,142,.12],warning:[460,385,.14],alert:[680,260,.29],refuse:[255,155,.13],stop:[790,1030,.09],result:[880,1240,.35],cook:[219,96,.14],select:[500,850,.08],timeout:[394,158,.43]}[key];
  if(spec)this.tone(...spec,key==='ready'?.14:key==='timeout'?.105:.065);
 }
};
