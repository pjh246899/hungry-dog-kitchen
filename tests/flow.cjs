// 无 UI 回归，独立存档，使用游戏原时钟。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 if(!file.endsWith('main.js'))vm.runInThisContext(fs.readFileSync(file,'utf8'))
}
// 按引导操作真实工位，不注入成品、不改游戏时间和订单。
const w=new HK.Wallet(null);
for(let i=0;i<15;i++){
 const g=new HK.Game(w,{...HK.config,rules:{...HK.config.rules,entryTimes:P.enter.map(r=>.34+r.length/414)}});
 assert(g.start(i));
 const cmd={rawbeef:()=>g.prep('beef'),rawchicken:()=>g.prep('chicken'),board:()=>g.cut(),dice:()=>g.dice(),pan:()=>g.cook(),pan2:()=>g.cook(),bowl:()=>g.setBowl(),mix:()=>g.finishMix(),patty:()=>g.startPatty(),pack:()=>g.packBurger(),tear:()=>g.tear(),puree:()=>g.puree(),stew:()=>g.stew(),ladle:()=>g.ladle(),stop:()=>g.intervene(g.theft.actor.seat)};
 let clicks=0,history=[];
 while(g.active&&g.t<230){
  g.advance(.75);if(!g.active)break;
  const key=g.suggestion().key;
  if(['wait','end'].includes(key))continue;
  if(key==='serve'){
   const d=g.seats.find(d=>g.accepts(d,g.slots[g.selected<0?g.single():g.selected]));
   g.deliver(d.seat)
  }else if(cmd[key])cmd[key]();
  else if(key.startsWith('slot'))g.select(+key.slice(4));
  else if(g.cfg.produce[key])g.pickProduce(key);
  else if(g.cfg.layers.some(([name])=>name===key))g.layer(key);
  else throw Error(key);
  clicks++;history.push(key)
 }
 console.log('L'+(i+1),g.sales,g.earned,g.stars,clicks,Math.round(g.t),g.lost);
 if(!g.stars||g.lost)console.log(history.slice(-33).join());
 assert.equal(g.stars,3);assert.equal(g.lost,0);assert.equal(g.sales,g.level.goals[2]);
 HK.items.forEach(([key,,level],n)=>{if(level===i+1&&!['plate','can'].includes(key))assert(w.buy(n),key)})
}
