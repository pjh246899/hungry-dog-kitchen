// 地图只读关卡表和存档。场景插画不含编号、按钮或进度。
Object.assign(HK.View.prototype,{
 showMap(){
  if(this.g.screen!=='home'||this.clock.opening||this.g.shop)return;
  this.mapOpen=true;this.mapNotice=null;this.hover='';
 },
 closeMap(){
  this.mapOpen=false;this.mapNotice=null;this.hover='';
 },
 pickLevel(i){
  const {g,clock}=this;
  if(!this.mapOpen||g.screen!=='home'||clock.opening||!g.cfg.levels[i])return;
  if(i>g.wallet.unlocked){
   this.mapNotice={i,until:this.t+2};this.audio.play('select');return
  }
  this.closeMap();this.audio.play('open');clock.open(i,false);
 },
 // 中排从右向左。路标中心对齐插画中每座小店的门口。
 mapPoint(i){
  const row=Math.floor(i/5),col=row%2?4-i%5:i%5;
  return {x:[[216,469,720,976,1230],[222,457,720,980,1222],[235,482,720,979,1224]][row][col],y:[299,522,753][row],row}
 },
 levelMap(){
  const {g,c,t}=this,w=g.wallet,levels=g.cfg.levels;
  const count=w.best.reduce((a,b)=>a+b,0),active=w.unlocked,complete=w.best[levels.length-1]>0;
  const notice=this.mapNotice?.until>t?this.mapNotice:null;
  this.backdrop('park',()=>this.img('park',720,405,1440));
  // 招牌和资源栏保留在上方，避开沿路的建筑。
  this.shade(()=>this.rect(29,28,280,82,34,this.v(28,82,'#518c48','#155537'),'#f7ce73',5),6,12);
  this.rect(37,36,264,66,29,null,'#a5c66d',2);
  this.paw(64,67,18,'#ffe497');this.paw(274,67,18,'#ffe497');
  this.text('关卡地图',169,69,42,'#fff4b1',900,177,'#683b18');
  this.button('mapBack',428,63,188,62,'← 返回餐厅',()=>this.closeMap(),'white',28);
  this.purse(966,31);this.panel(1140,31,181,52,false,26);
  this.star(1173,57,21,true);this.text(count+' / '+levels.length*3,1252,58,27,'#603414',900,114);
  this.small('sound',1373,57,()=>this.audio.toggle());
  const hint=notice?'通过第 '+notice.i+' 关后解锁第 '+(notice.i+1)+' 关':
   count===levels.length*3?'全图三星！点击任意关卡重玩':complete?'已通关 · 点击关卡补齐星星':'点击关卡开玩 · 可重玩已通关关卡';
  this.rect(906,99,489,43,21,notice?'#94441a':'#fff9e3f2','#b07a42',2);
  this.text(hint,1150,121,23,notice?'#fff5cd':'#623918',800,458);
  // 路径转角和直行箭头。已走过的段落使用深色。
  for(let i=0;i<levels.length-1;i++){
   const a=this.mapPoint(i),b=this.mapPoint(i+1),turn=a.row!==b.row;
   const x=turn?(i===4?1333:139):(a.x+b.x)/2,y=turn?a.y+97:a.y;
   this.at(x,y,turn?Math.PI/2:b.x<a.x?Math.PI:0,()=>{
    this.line([[-9,0],[8,0]],'#fff0bb',10);
    this.line([[-9,0],[8,0]],i<active?'#97541f':'#b18a56',6);
    this.line([[1,-8],[10,0],[1,8]],i<active?'#97541f':'#b18a56',6)
   })
  }
  levels.forEach((level,i)=>{
   const {x,y,row}=this.mapPoint(i),locked=i>active,current=i===active&&!complete,stars=w.best[i];
   const top=[144,349,577][row],end=[349,577,810][row];
   const hot=this.hit('level'+i,x-113,top,226,end-top,()=>this.pickLevel(i));
   const lift=this.pressed==='level'+i?3:hot?-4:0;
   this.at(x,y+lift,0,()=>{
    const border=current?'#ffdb69':locked?'#917354':'#93531e';
    if(current||hot)this.oval(0,-13,113,41,'#ffe26d55','#fff5ad',3);
    // 每块路牌上的编号都是关卡表下标加一，已锁关卡也能查看解锁条件。
    this.shade(()=>this.rect(-99,-20,198,40,19,current?'#1d7144':this.v(-20,40,'#fffdf0',locked?'#e9d9b9':'#ffe6b3'),border,3),4,5);
    this.text('第'+(i+1)+'关 · '+level.name,0,1,23,current?'#fffad4':locked?'#725c44':'#562e16',900,181);
    if(locked){
     this.rect(-54,23,108,29,14,notice?.i===i?'#993a19':'#593e28e8');
     this.rect(-39,30,12,13,6,null,'#ffe4ac',3);this.rect(-42,35,18,13,3,'#ffe4ac');
     this.text('未解锁',12,38,19,'#ffedc7',800,68)
    }else{
     this.rect(-53,22,106,31,15,'#673b1ace');
     for(let n=0;n<3;n++)this.star((n-1)*31,38,14,n<stars)
    }
    if(current){
     const dy=-122+Math.sin(t*3)*4;
     this.line([[58,dy+18],[58,-24]],'#874a18',5);
     this.rect(2,dy-18,113,37,17,'#ffda65','#905620',3);
     this.text('当前关卡',58,dy+1,21,'#673813',900,96)
    }
   })
  })
 }
});
