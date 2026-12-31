// 无 UI 回归，独立存档，使用游戏原时钟。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 if(!file.endsWith('main.js'))vm.runInThisContext(fs.readFileSync(file,'utf8'))
}
// 按引导操作真实工位，不注入成品、不改游戏时间和订单。
// 同一套购买顺序跑四档操作间隔。星级统计不改变实际出餐、结算或存档。
function play(step,omit=[]){
 const stars=[];
 const stress=omit.length>0;
 const w=new HK.Wallet(null);
 for(let i=0;i<15;i++){
 // 单独压测时允许继续测试后续关卡，不向玩家钱包注入金币。
 if(stress)w.unlocked=i;
 const g=new HK.Game(w,{...HK.config,rules:{...HK.config.rules,entryTimes:P.enter.map(r=>.34+r.length/414)}});
 assert(g.start(i));
 const cmd={rawbeef:()=>g.prep('beef'),rawchicken:()=>g.prep('chicken'),board:()=>g.cut(),dice:()=>g.dice(),pan:()=>g.cook(),pan2:()=>g.cook(),bowl:()=>g.setBowl(),mix:()=>g.finishMix(),patty:()=>g.startPatty(),pack:()=>g.packBurger(),tear:()=>g.tear(),puree:()=>g.puree(),stew:()=>g.stew(),ladle:()=>g.ladle(),stop:()=>g.intervene(g.theft.actor.seat)};
 let clicks=0,history=[];
 while(g.active&&g.t<230){
  g.advance(step);if(!g.active)break;
  const key=g.suggestion().key;
  if(['wait','end'].includes(key))continue;
  if(key==='serve'){
   const d=g.seats.find(d=>g.accepts(d,g.slots[g.selected<0?g.single():g.selected]));
   g.deliver(d.seat)
  }else if(cmd[key])cmd[key]();
  else if(key.startsWith('slot'))g.select(+key.slice(4));
  else if(g.cfg.produce[key])g.pickProduce(key);
  else if(g.cfg.layers.some(([name])=>name===key))g.layer(key);
  else if(key==='heat'||key==='heat2')g.clearPan(g.panList().filter(p=>g.heat(p))[key==='heat'?0:1]);
  else if(key==='trash')g.discard();
  else throw Error(key);
  clicks++;history.push(key)
 }
 console.log(omit.join('+')||'正常',step,'L'+(i+1),g.sales,g.earned,g.stars,clicks,Math.round(g.t),g.lost);
 if(!g.stars||g.lost)console.log(history.slice(-33).join());
 assert.equal(g.screen,'result');stars.push(g.stars);
 if(!stress)assert(g.stars>0);
 // 限时关按实际开吃计费，1.5 秒档最后一碗尚未开吃，小费仍可补足三星。
 if(!stress&&step<=1.5){
  assert.equal(g.stars,3);assert.equal(g.lost,0);
  if(g.level.duration&&step===1.5)assert(g.sales>=164);
  else assert.equal(g.sales,g.level.goals[2]);
 }
 HK.items.forEach(([key,,level],n)=>{
  if(level!==i+1||['plate','can',...omit].includes(key))return;
  const bought=w.buy(n);if(!stress)assert(bought,key);
 })
}
return stars;
}
// 每档从零开档，按实际收入升级。另测五种少买设备的路线。
const normal=[.75,1,1.5,1.8].flatMap(step=>play(step));
const groups=[['autoPlate'],['double'],['waiter','skilled','senior'],['prep','mixer','stockpot'],['auto','pan']];
const stress=groups.flatMap(keys=>play(1.5,keys));
for(const scores of [normal,stress]){
 console.log('过关',scores.filter(s=>s>0).length,'/',scores.length,'三星',scores.filter(s=>s===3).length);
}
assert(normal.concat(stress).filter(s=>s>0).length>=(normal.length+stress.length)*.8);
