// 入口只做资源加载、定时与窗口管理，打包文件可脱机启动。
(async()=>{
 const canvas=document.querySelector('canvas'),loading=document.querySelector('#loading'),c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 const art={},paths=globalThis.PACKED_ART||Object.fromEntries(HK.assets.map(k=>[k,HK.assetPath(k)]));
 try{await Promise.all(Object.entries(paths).map(([k,url])=>new Promise((ok,fail)=>{
  const a=new Image();a.onload=()=>{art[k]=a;ok()};a.onerror=()=>fail(k);a.src=url;
 })))}catch(k){loading.textContent='缺少素材 '+k+'，请用完整解压的目录或单文件版打开';return}
 let storage;try{storage=localStorage}catch{}
 const cfg={...HK.config,rules:{...HK.config.rules,exitTimes:P.exitTimes,entryTimes:P.enter.map(r=>.34+r.length/414)}};
 const g=new HK.Game(new HK.Wallet(globalThis.qaWallet??storage),cfg),tm=new HK.Timeline(g),sound=new HK.Sfx();
 if(globalThis.connectRecorder)globalThis.connectRecorder(sound);
 const v=new HK.View(c,art,g,tm,sound);let last=performance.now();
 function draw(){
  tm.step(0);v.draw();sound.sync(g,document.hidden);
  for(const e of g.events.splice(0))sound.play(e.type,e);
  globalThis.onKitchenPaint?.(canvas);
  if(!v.choosing&&canvas.style.cursor.includes('svg+xml'))canvas.style.cursor='default';
  const label=v.overlay==='wallet'?'资产与收益':g.shop&&!v.choosing?'商城 · 道具':v.choosing?'选择你的角色 · 已选择'+HK.chefs[HK.chefIndex(g.wallet.chef)].name:v.mapOpen?'关卡地图 · 已解锁至第 '+(g.wallet.unlocked+1)+' 关 · '+g.wallet.best.reduce((s,n)=>s+n,0)+' 星':tm.opening?'开门中':g.screen==='home'?'开门营业':g.paused?'营业暂停':g.screen==='result'?(g.stars?'营业成功 · '+g.stars+'星 · '+(g.trial?'练习':('入账 '+(g.earned+g.bonusCoins)+' 币 · 点宝箱查看明细')):'未达目标'):v.tip();
  const state=label+(g.trial?' · 新品试做':' · 第'+(g.index+1)+'关')+' · 完成'+(g.done||0)+'单 · 本局净收'+(g.earned||0)+' · 钱包'+g.wallet.coins+'狗狗币'+
   (g.screen==='home'?(sound.started&&sound.enabled?' · 音乐已开启':''):g.trial?' · 练习保护':' · 评分'+g.rating+' · 超时'+g.lost+'单');
  if(canvas.getAttribute('aria-label')!==state)canvas.setAttribute('aria-label',state);
 }
 function resumeDraw(){last=performance.now();draw()}
 function resize(){
  const r=canvas.getBoundingClientRect(),mult=Math.min(2,Math.max(1,devicePixelRatio||1));
  const unit=Math.max(1,Math.min(180,Math.round(r.width*mult/16)));
  canvas.width=unit*16;canvas.height=unit*9;
  c.setTransform(unit/90,0,0,unit/90,0,0);resumeDraw();
 }
 function advance(dt){
  if(!document.hidden&&(g.active||g.screen==='home'||(g.screen==='result'&&g.stars>0&&!g.trial&&tm.rewardAge<1.65))){
   // 前台偶尔的长帧只消化有限步数；切后台仍暂停。
   tm.step(Math.min(.28,dt));
   draw();
  }
 }
 // 部分浏览器对可见的预览窗口限帧，超过 32ms 未刷新时由定时器接续。
 let lastPaint=0;
 function pulse(raf){
  const now=performance.now();
  if(now-lastPaint>=(raf?12:32)){lastPaint=now;const dt=Math.max(0,(now-last)/1000);last=now;advance(dt)}
  if(raf)requestAnimationFrame(()=>pulse(true));
 }

 HK.connect(canvas,v,draw);window.addEventListener('resize',resize);
 loading.hidden=true;resize();
 setInterval(()=>pulse(false),17);pulse(true)
})();
