// 五关使用新进度，保留旧版存档。结算页只读，不能触发第二次发款。
HK.Wallet=class{
 constructor(storage){
  this.ledger=[];this.storage=storage;this.key='hungryDogKitchen.v06';this.chef='sun';this.coins=0;this.cans=0;this.unlocked=0;this.best=Array(15).fill(0);this.gear={};this.volatile=!storage;
  try{
   const d=JSON.parse(storage.getItem(this.key));
   if(d&&Number.isSafeInteger(d.coins)&&d.coins>=0){
    if(Array.isArray(d.ledger))this.ledger=d.ledger.filter(r=>r&&typeof r.name==='string'&&Number.isSafeInteger(r.amount)).slice(0,3);
    this.chef=HK.chefs[HK.chefIndex(d.chef)].id;this.gear=d.gear||{};
    if(this.gear.senior)this.gear.skilled=true;
    if(this.gear.skilled)this.gear.waiter=true;
    this.coins=d.coins;this.cans=Math.min(HK.config.rules.canLimit,Math.max(0,d.cans|0));this.unlocked=Math.min(14,Math.max(0,d.unlocked|0));
    this.best=this.best.map((_,i)=>Math.min(3,Math.max(0,d.best?.[i]|0)));
    // 五关版末关通关后索引仍停在 4。只补开第六关，不重复发首通奖励。
    if(d.best?.length===5&&this.best[4])this.unlocked=Math.max(this.unlocked,5);
   }
  }catch{this.volatile=true}
 }
 save(){const {coins,cans,unlocked,best,gear,chef,ledger}=this;try{this.storage.setItem(this.key,JSON.stringify({coins,cans,unlocked,best,gear,chef,ledger}))}catch{this.volatile=true}}
 // 仅保留实际发生的三笔流水，旧档从空列表开始。
 logEntry(name,amount){if(amount){this.ledger.unshift({name,amount});this.ledger.length=Math.min(3,this.ledger.length)}}
 credit(amount){if(!Number.isSafeInteger(amount)||amount<=0)throw Error('收入必须为正整数');this.coins+=amount;this.logEntry('营业收入',amount);this.save()}
 record(i,stars){if(!stars)return;this.unlocked=Math.max(this.unlocked,Math.min(this.best.length-1,i+1));this.best[i]=Math.max(stars,this.best[i]);this.save()}
};
