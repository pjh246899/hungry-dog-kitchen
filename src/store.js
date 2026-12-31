// 同一商品索引沿用原版模型与透明素材。
Object.assign(HK.View.prototype,{
 productIcon(i,x,y,width){
  if([2,10,13].includes(i)){
   this.trainModel(x,y+width*.19,width/164,[2,10,13].indexOf(i),0,'beef');return
  }
  if(i===8){for(const side of [-1,1])this.fit('range',x+side*width*.24,y,width*.57,width*.76);return}
  if(i===3||i===6){
   this.fit('block',x,y+18,width,width*.7);
   this.fit(i===3?'florets':'rawBeef',x-18,y+13,78,68);
   this.fit('knife',x+31,y-15,72,105);return
  }
  this.fit(['knife','skillet',null,null,'bowl','tin',null,'skillet',null,'blender',null,'pot','bowl'][i],x,y,width,width*.82);
  if(i===1)this.fit('grilledBeef',x-16,y-13,66,66);
  if(i===12)this.fit('steak',x,y-17,83,65);
 },
 // 金属边缘和高光都在当前画布分辨率下绘制。
 rim(x,y,w,h,r,tone='milk',hot=false){
  const top=y-h/2,left=x-w/2;
  const palette={jade:['#86c397','#277452','#10462f','#1e6748'],milk:['#fffef3','#fff6dc','#f2deb5'],coin:['#fff1a4','#f6c254','#b87325'],dim:['#eadcc6','#c8ad86']};
  this.shade(()=>this.rect(left,top,w,h,r,this.v(top,h,'#fff6c4','#cb9854','#ffe9a2','#af753b'),'#855123',2),4,7);
  this.rect(left+3,top+3,w-6,h-6,r-3,null,'#fff2bd',2);
  this.rect(left+6,top+6,w-12,h-12,r-6,this.v(top,h,...palette[tone]),hot?'#fff':'#956732',2);
  this.rect(left+9,top+9,w-18,h-18,r-9,null,hot?'#fff8c1':'#ffffff52',2);
 },
 jewel(id,x,y,w,h,label,fn,tone='milk',size=29,offset=0){
  const hot=fn&&this.hit(id,x-w/2,y-Math.max(36,h/2),w,Math.max(72,h),fn);
  y+=this.pressed===id?3:hot?-2:0;
  this.rim(x,y,w,h,h/2,tone,hot);
  if(label)this.text(label,x+offset,y,size,tone==='jade'?'#fff0bd':'#684220',800,w-24-Math.abs(offset)*2,tone==='jade'?'#16482f':null);
 },
 token(x,y,d){
  this.rim(x,y,d,d,d/2,'coin');
  this.paw(x,y+2,d*.32,'#99531e');this.paw(x,y-1,d*.32,'#fff0aa');
 },
 dismiss(){this.overlay=null;this.g.shop=false;this.closeChefs();this.product=0},
 enterShop(){this.dismiss();this.g.shop=true},
 foyer(){
  const {g,c}=this,w=g.wallet;
  if(this.overlay==='wallet'){
   this.backdrop('accountStreet',()=>{
    this.c.save();this.c.filter='blur(5px)';
    this.c.drawImage(this.art.foyer,-26,-16,W+52,H+32);this.c.restore();
    this.rect(0,0,W,H,0,'#fff1c839');
   });
  }else c.drawImage(this.art.foyer,0,0,W,H);
  if(g.shop||this.overlay==='wallet'){
   this.rect(0,0,W,H,0,'#40240835');
   return g.shop?this.storefront():this.accounts();
  }
  if(this.overlay==='menu'){
   this.hit('dismiss',0,0,W,H,()=>this.dismiss());
   this.rim(1270,174,268,298,36);
   this.jewel('sound',1270,151,224,70,this.audio.enabled?'关闭声音':'开启声音',()=>this.audio.toggle());
   this.jewel('trial',1270,243,224,72,'菜品练习',()=>{this.dismiss();this.clock.open(g.index,true)},'jade');
   return this.jewel('close',1357,71,66,66,'×',()=>this.dismiss(),'coin',40);
  }
  this.jewel('wallet',126,63,170,59,String(w.coins),()=>this.overlay='wallet','milk',33,21);
  this.token(68,63,61);
  this.jewel('shop',297,63,142,59,'商城',()=>this.enterShop(),'milk',29,19);
  // 木质铺面小图标
  this.rect(232,57,45,31,5,'#ffedb3','#87582c',3);
  this.rect(240,69,12,19,2,'#a2753c');
  for(let i=0;i<5;i++)this.rect(227+i*11,42,12,23,5,i%2?'#fff4d6':'#e1b263','#996021',1.6);
  this.jewel('menu',1370,62,68,68,'',()=>this.overlay='menu','jade');
  for(let i of [-12,0,12])this.line([[1356,62+i],[1384,62+i]],'#ffedbc',4);
  this.jewel('map',720,637,307,57,'第 '+(g.index+1)+' 关 · '+g.level.name,()=>this.showMap(),'milk',25,14);
  this.oval(596,633,10,10,'#a96f35');this.line([[590,639],[596,647],[602,639]],'#a96f35',5);this.oval(596,633,5,5,'#fff7d4');
  this.jewel('start',720,720,344,94,'开门营业',()=>{this.audio.play('open');this.clock.open(g.index)},'jade',45,24);
  this.paw(627,720,23,'#ffe39a');
  if(w.volatile)this.text('仅本次保存',125,121,22,'white',700,200,'#674527');
 },
 // 弹窗骨架与角部纹饰
 frameBox(x,y,w,h){
  this.rim(x,y,w,h,36);
  const a=x-w/2,b=y-h/2;
  this.rect(a+14,b+14,w-28,h-28,27,'#fff5df','#caa473',2);
  for(const s of [-1,1])for(const t of [-1,1]){
   const u=x-s*(w/2-18),v=y-t*(h/2-18);
   this.oval(u+15*s,v+15*t,10,10,null,'#c69756',3);
   this.oval(u+15*s,v+15*t,4,4,'#d4a968');
  }
  this.jewel('back',x+w/2-20,b+21,68,68,'×',()=>this.dismiss(),'coin',42);
 },
 accounts(){
  const {wallet:w,level}=this.g;
  this.frameBox(720,429,628,680);
  this.rim(720,101,354,76,29);this.text('资产与收益',720,100,41,'#70451f');
  this.paw(720,168,17,'#c69950');
  for(const s of [-1,1])this.line([[720+s*34,168],[720+s*125,168]],'#d8b77e',2);
  this.token(588,240,90);this.text(w.coins,750,237,74,this.v(204,68,'#ffe998','#edac36'),900,196,'#955e27');
  this.jewel('earn',891,240,59,59,'+',()=>{this.dismiss();this.showMap()},'coin',36);
  this.rect(555,292,330,43,15,this.v(292,43,'#ffe7a3','#f3cd83'));
  this.text('当前金币余额',720,312,23);
  for(const [y,h,title] of [[356,98,'第 '+(this.g.index+1)+' 关收益标准'],[471,182,'近期收支记录']]){
   this.rect(458,y,524,h,16,'#fffaf0','#d6ba8b',2);
   this.rect(459,y+1,522,41,13,'#f4e4c6');this.text(title,720,y+21,23);
  }
  level.goals.forEach((n,i)=>{
   const x=535+i*173;
   for(let j=0;j<=i;j++)this.star(x-35-i*15+j*24,425,12,true);
   this.text(n+' 币',x+18+i*5,425,23);
  });
  if(!w.ledger.length)this.text('首次结算后将在这里显示',720,581,23,'#946c47');
  w.ledger.forEach(({name,amount},i)=>{
   const y=536+i*45;
   this.paw(497,y,13,'#ba8b43');this.text(name,640,y,23,'#62462e',700,239);
   this.text((amount>0?'+':'')+amount+' 币',902,y,24,amount>0?'#27704b':'#ad492f',800,135);
  });
  this.jewel('goShop',720,705,245,71,'前往商城',()=>this.enterShop(),'jade',31);
 },
 // 每页展示三件商品。切页只更新选择，购买单独确认。
 flip(delta){
  const p=Math.floor((this.product||0)/3);
  this.product=Math.max(0,Math.min(Math.ceil(HK.items.length/3)-1,p+delta))*3;
 },
 storefront(){
  const w=this.g.wallet,role=this.choosing,sel=this.product||0,page=Math.floor(sel/3),pages=Math.ceil(HK.items.length/3);
  this.frameBox(720,438,988,654);
  this.oval(720,119,145,58,'#fff5df','#c59d61',4);
  this.rect(567,121,306,51,0,'#fff5df');
  for(let s of [-1,0,1])this.paw(720+s*48,100+6*Math.abs(s),s?15:23,'#c39a5d');
  this.jewel('chooseChef',589,188,244,83,'角色',()=>{this.choosing=true;this.preview=HK.chefIndex(w.chef)},role?'jade':'milk',34);
  this.jewel('items',851,188,244,83,'道具',()=>this.closeChefs(),role?'milk':'jade',34);
  this.rect(264,222,912,417,24,this.v(222,417,'#e9ceaa','#fff0d0','#eed6b7'),'#c39c66',3);
  if(!role){
   this.token(313,177,48);this.text(w.coins,391,176,27,'#825423',800,98);
   this.text((page+1)+' / '+pages,1084,176,26);
   for(const s of [-1,1])if(s>0?page<pages-1:page>0)
    this.jewel(s>0?'more':'less',720+482*s,430,76,76,s>0?'›':'‹',()=>this.flip(s),'coin',50);
  }
  const n=role?3:Math.min(3,HK.items.length-page*3);
  for(let j=0;j<n;j++){
   const i=role?j:page*3+j,x=720+(j-(n-1)/2)*284;
   const hot=this.hit(role?'chef'+i:'detail'+i,x-128,254,256,358,()=>{if(role)this.preview=i;else this.product=i});
   const chosen=(role?this.preview:sel)===i;
   if(chosen)this.shade(()=>this.rect(x-129,252,258,345,22,'#ffe291'),0,25,'#ffbe29');
   this.rim(x,425,254,342,22,chosen?'coin':'milk',hot);
   this.rect(x-115,266,230,318,13,chosen?'#fff2c9':'#fffbef','#d2ab74',2);
   let badge;
   if(role){
    const p=HK.chefs[i];
    this.rect(x-107,274,214,205,16,this.v(274,205,p.light,'#fffbef',p.light),'#d0af7f',2);
    this.oval(x,377,93,93,null,'#fffaf1',4);
    this.chefPortrait(i,chosen?2:0,x,478,202);
    this.text(p.name,x,526,31);
    badge=w.chef===p.id?'出战中':p.open?'未出战':'待解锁';
    this.paw(x-87,297,16,p.dark);
   }else{
    const [key,name,level,cost]=HK.items[i];
    this.text(name,x,301,28);
    this.rect(x-103,330,206,160,14,this.v(330,160,'#edd1a0','#fff5dd'),'#d9ba84',2);
    this.productIcon(i,x,410,149);
    if(key==='can')this.text('×'+w.cans,x+73,354,23);
    this.token(x-36,530,41);this.text(cost,x+20,529,27);
    badge=w.gear[key]?'已装备':!w.best[level-1]?'第 '+level+' 关后':key==='can'?'库存 '+w.cans+'/3':'可选购';
   }
   this.rect(x-75,562,150,46,23,chosen?'#ffdf91':'#f3dfb9','#ae8049',2);
   this.text(badge,x,584,23);
  }
  if(role){
   const p=HK.chefs[this.preview],active=w.chef===p.id,allow=p.open&&!active;
   this.text(p.name+' · '+p.style,571,696,25,'#694324',700,566);
   this.jewel('equip',1031,695,236,76,active?'出战中':p.open?'设为出战':'待解锁',allow?()=>this.chooseChef(this.preview):null,allow?'jade':'dim');
  }else{
   const [key,name,level,cost,desc,requires]=HK.items[sel];
   const refund=key==='plate'&&w.gear.plate&&!w.gear.returned;
   const reason=refund?'':w.gear[key]?'已装备':!w.best[level-1]?'通过第 '+level+' 关解锁':requires&&!w.gear[requires]?'先购买'+HK.items.find(r=>r[0]===requires)[1]:key==='can'&&w.cans>=3?'库存已满':w.coins<cost?'金币不足':'';
   this.text(name+' · '+desc,574,695,25,'#664123',700,556);
   this.jewel('buy'+sel,1019,695,270,76,reason||(refund?'退回 +':key==='can'?'补给 −':'购买 −')+cost,reason?null:()=>{if(w.buy(sel))this.audio.play('select')},reason?'dim':'jade',28);
  }
 }
});
