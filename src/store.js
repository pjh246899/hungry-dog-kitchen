// 货架仅负责选择，右侧唯一的购买入口复用钱包的解锁和扣款校验。
Object.assign(HK.View.prototype,{
 openShopFor(rec){
  this.product=0;this.shopY=0;
  if(rec){
   this.product=rec.i;
   this.shopY=Math.min(Math.floor(rec.i/3)*250,Math.ceil(HK.items.length/3)*250-500)
  }
  this.g.shop=true;
 },
 storefront(){
  const {g,c}=this,w=g.wallet,e=w.gear,items=HK.items,sel=this.product??0;
  const draw=(sx,sy,sw,sh,x,y,width)=>c.drawImage(this.art.shopArt,sx,sy,sw,sh,x,y,width,width*sh/sw);
  const icon=(i,x,y,width)=>{
   if([2,10,13].includes(i)){
    this.trainModel(i===2?x:x-width*.15,y+width*.19,width/(i===2?164:247),[2,10,13].indexOf(i),0,'beef');return
   }
   if(i<6){
    const sx=[105,280,458,106,280,458][i],sy=i<3?231:478;
    draw(sx,sy,144,129,x-width/2,y-width*.448,width);
   }
   else if(i===8){for(const s of [-1,1])this.fit('range',x+s*width*.24,y,width*.57,width*.76)}
   else this.fit(['knife','skillet',null,'blender',null,'pot','bowl'][i-6],x,y,width,width*.8);
  };
  this.hits=[];this.rect(0,0,W,H,0,'#291506ab');
  this.rect(72,119,1296,649,32,'#67361e','#daa558',6);
  this.rect(738,141,607,605,24,this.v(141,605,'#fff2d4','#fffaf0','#fae9c7'),'#ae7343',5);
  this.rect(752,154,579,577,17,null,'#dbbd8b',2);
  draw(43,30,607,152,71,4,668);
  this.button('back',1242,74,201,65,'回餐厅',()=>{g.shop=false;g.index=w.unlocked},'sage',30);
  this.panel(871,42,225,61,false,31);this.coin(911,72,25);this.text(w.coins,1005,74,34,'#613b20',900,136);
  const top=175,bottom=675,step=250;
  this.shopMax=Math.ceil(items.length/3)*step-(bottom-top);
  const scroll=this.shopY||0;
  c.save();c.beginPath();c.rect(96,top,616,bottom-top);c.clip();
  this.rect(96,top,616,500,0,'#462314');
  items.forEach(([k,name,level,cost],i)=>{
   const x=202+(i%3)*201,y=top+step*Math.floor(i/3)-scroll;
   if(y+step<=top||y>=bottom)return;
   const on=sel===i,owned=e[k],locked=!w.best[level-1];
   const a=Math.max(top,y),b=Math.min(bottom,y+step);
   this.hit('detail'+i,x-99,a,198,b-a,()=>{this.product=i});
   this.rect(x-99,y+2,198,246,14,this.v(y,246,'#57321e','#a06b42','#693c23'),'#784a2f',2);
   this.oval(x,y+143,80,19,'#a54629','#edba5a',4);
   icon(i,x,y+82,148);
   if(i>=6)this.oval(x,y+13,21,4,'#ffec9c');
   if(on||this.hover==='detail'+i)this.shade(()=>this.rect(x-95,y+5,190,237,16,null,on?'#ffe38b':'#dfb777',5),0,13,'#ffce40');
   this.rect(x-51,y+131,102,32,16,on?'#ffda78':'#346849','#f0c675',2);
   this.text(owned?'已装备':locked?'第 '+level+' 关后':'详情',x,y+148,18,on?'#61381c':'#fffad6',800,94);
   this.text(name,x,y+185,24,'#fff4d5',800,182,'#50250f');
   this.rect(x-68,y+204,136,31,16,'#ffedc2');this.coin(x-44,y+219,12);
   this.text(cost+' 币',x+13,y+220,20,'#603616',900,97);
  });c.restore();
  this.rect(715,top,10,500,5,'#462516');this.rect(715,top+300*scroll/this.shopMax,10,200,5,'#f9d476');
  this.text('上下滑动查看设备   ·   '+(sel+1)+' / '+items.length,403,716,24,'#ffedbe');
  const [key,name,level,cost,desc,requires]=items[sel];
  this.text('设备详情',1041,191,32,'#70401c');
  this.rect(790,224,502,235,14,this.v(224,235,'#8a5735','#dbac6f','#986039'),'#b7813b',5);
  if([2,10,13].includes(sel))icon(sel,1041,340,355);
  else icon(sel,1041,340,234);
  this.text(name,960,505,34,'#53301b',900,302);
  this.rect(1119,483,165,45,22,'#ecd09a');
  this.text(key==='can'?'库存 '+w.cans+' / 3':e[key]?'已装备':'永久升级',1201,506,23);
  const effects=['手切两刀 → 点一下','煎制时间缩短约 20%','自动匹配订单 · 每趟 1.5 秒','点蔬果自动切好收纳','可以多放一碗成品','拖给等待中的狗狗','配双灶可直接下锅','给熟肉留出装盘时间','有空锅时自动接料','撕好直接搅打并熬煮','优先急单 · 顺路送第二桌','容量翻倍并缩短熬煮时间','牛肉粒和肉饼单独留用','优先急单 · 顺路送第二桌'];
  this.text(key==='plate'&&e.returned?'出餐位 +1 · 已用过退回机会':desc,1042,559,25,'#52301b',800,512);
  this.text(effects[sel],1042,601,23,'#397056',800,512);
  const refund=key==='plate'&&e.plate&&!e.returned;
  const reason=!w.best[level-1]?'通过第 '+level+' 关解锁':requires&&!e[requires]?'先购买'+items.find(x=>x[0]===requires)[1]:key==='can'&&w.cans>=3?'库存已满':e[key]?'已装备':w.coins<cost?'还差 '+(cost-w.coins)+' 币':'';
  this.button('buy'+sel,1042,670,350,68,refund?'退回 +25 币':reason||cost+' 币购买',()=>{if(refund||!reason)w.buy(sel)},refund||!reason?'gold':'white',29);
 }
});
