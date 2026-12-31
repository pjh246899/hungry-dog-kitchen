// 结算卡视觉回归，按指定时刻截取单帧，不产生录屏。
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g))if(!file.endsWith('main.js'))vm.runInThisContext(fs.readFileSync(file,'utf8'));
(async()=>{
 const art={};await Promise.all(HK.assets.map(async k=>art[k]=await loadImage('assets/'+k+'.webp')));
 const canvas=createCanvas(1440,810),ctx=canvas.getContext('2d');
 const g=new HK.Game(new HK.Wallet(null)),tm=new HK.Timeline(g);
 const v=new HK.View(ctx,art,g,tm,{unlock(){},play(){}});
 for(let i of [0,2,4,14]){
  tm.clear();g.wallet.unlocked=i;g.start(i);
  const star=i===0?1:i===2?2:3;
  g.sales=g.level.goals[star-1];g.done=star+1;g.rating=i===0?80:100;g.recount();g.settle();
  const start=g.wallet.coins;let prev=0;const frames=new Set();
  for(const t of [.01,.1,.17,.24,.39,.56,.89,1.65]){
   tm.step(t-prev);prev=t;v.draw();assert.equal(g.wallet.coins,start);assert.equal(g.stars,star);
   frames.add(require('node:crypto').createHash('sha256').update(ctx.getImageData(445,222,550,320).data).digest('hex'));
   if(process.env.PREVIEW&&[.1,.56,1.65].includes(t))fs.writeFileSync('/tmp/card'+i+'-'+t+'.png',canvas.toBuffer('image/png'));
  }
  assert(frames.size>=7);assert(v.hits.some(h=>h.id==='store'));
  const tap=k=>v.hits.find(h=>h.id===k).action();
  tap('receipt');v.draw();tap('collapse');v.draw();assert.equal(g.wallet.coins,start);
  if(i===0){tap('forward');assert.equal(g.index,1);assert.equal(tm.rewardAge,0)}
  if(i===2){tap('restart');assert(g.active);assert.equal(tm.rewardAge,0)}
  if(i===4){tap('store');assert(g.shop)}
  if(i===14){assert(!v.hits.some(h=>h.id==='forward'),'末关无下一关');tap('store');assert(g.shop)}
 }
 console.log('PASS 1/2/3 stars, final level, clock, receipt, wallet and navigation');
})().catch(e=>{console.error(e);process.exitCode=1});
