// 无 UI 回归，独立存档，使用游戏原时钟。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)){
 if(!file.endsWith('main.js'))vm.runInThisContext(fs.readFileSync(file,'utf8'))
}
const make=i=>{const w=new HK.Wallet(null);w.unlocked=i;const g=new HK.Game(w);assert(g.start(i));g.advance(1);return g};
const meal=(g,k)=>{const f={id:++g.serial,kind:k};g.plate(f,1110);g.selected=g.slots.indexOf(f);return f};
// 完全断连也能三星，钱包和首通不会重复入账。
for(let i=0;i<5;i++){
 const g=make(i);
 for(const [j,[,order]] of g.level.queue.entries()){
  let d;for(let x=0;x<50&&!d;x++){g.advance(.25);d=g.seats.find(s=>s?.id===j+1&&s.phase==='in')}
  assert(d);
  for(const k of order){
   g.advance(Math.max(0,g.chainEnd-g.t+.05));meal(g,k);assert(g.deliver(d.seat))
  }
 }
 g.advance(6);assert.equal(g.stars,3);assert.equal(g.tips,0);
 const paid=g.wallet.coins;assert.equal(paid,g.level.goals[2]+10);
 g.settle();g.cashOut(true);assert.equal(g.wallet.coins,paid);
 g.start(i);g.advance(300);assert.equal(g.wallet.coins,paid);
}
// 桌边尚未开吃的第二份不可预收，超时不追回第一份。
{
 const g=make(3);meal(g,'beef');g.deliver(0);meal(g,'kiwi');g.deliver(0);assert.equal(g.sales,10);g.advance(3);assert.equal(g.sales,14);assert.equal(g.tips,1);
 const b=make(3);meal(b,'beef');b.deliver(0);b.advance(300);assert.equal(b.wallet.coins,10);assert.equal(b.rating,50);
}
for(let i=0;i<5;i++){
 const g=make(i);g.prep('beef');g.cut();g.cut();g.cook();g.advance(7.95);assert(!g.burnt());g.advance(.1);assert.equal(g.burnt(),i>=2);
 g.advance(4);assert.equal(g.heat(),i===4?'fire':i>=2?'trash':'');
 g.cashOut(false);g.cashOut(true);assert.equal(g.waste,i>=2?3:0)
}
// 保底升级路线、罐头和餐盘的一次性退款。
{
 const w=new HK.Wallet(null);
 for(const [i,key]of [0,1,-1,2,3].entries()){
  w.record(i,1);w.credit(HK.config.levels[i].goals[0]+10);if(key>=0)assert(w.buy(key));
  assert.equal(w.coins,[10,8,36,16,16][i])
 }
 w.credit(100);assert(w.buy(4)&&w.buy(4)&&w.buy(4)&&!w.buy(4));assert(w.buy(5)&&w.buy(5)&&w.buy(5)&&!w.buy(5));
 const g=new HK.Game(w);g.start(0);g.advance(23);const d=g.seats[0],before=d.patience;g.chooseCan();g.giveCan(0);assert.equal(d.patience-before,18);assert.equal(w.cans,2);assert.equal(g.sales,0);
}
console.log('PASS zero tips, pay per bite, timeout, costs, shop, cans');
