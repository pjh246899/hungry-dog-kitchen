// 参考图作为图集使用。各区域均为图集像素坐标，星、箱盖、金币分别运动。
(()=>{
 const cx=567.5,S=.927,ox=720-cx*S,oy=-5;
 const outline='M166 151 H296 L285 136 Q307 125 336 123 Q327 100 353 96 Q424 78 534 76 Q525 55 549 53 Q567 29 587 51 Q607 50 601 76 Q736 79 790 100 Q804 104 800 124 Q834 126 851 136 L839 151 H968 Q1005 151 1005 190 V806 Q1005 846 965 846 H171 Q130 846 130 804 V191 Q130 151 166 151Z';
 const gem='M568 264 C578 263 579 272 596 301 L627 307 Q646 311 631 327 L611 349 L616 384 Q616 406 594 394 L567 380 L536 396 Q515 403 518 381 L523 350 L502 327 Q489 311 510 307 L541 301 L558 271 Q562 264 568 264Z';
 const lid='M527 427 L540 414 Q546 410 559 413 L642 421 Q663 421 665 450 Q666 477 646 498 L545 486Z';
 const box='M486 501 L504 494 Q507 483 528 485 Q548 470 567 477 Q576 469 597 481 Q622 475 635 493 L648 498 L643 554 L613 567 L493 558 Z';
 const label='M445 543 L472 545 L485 550 Q556 563 655 552 L665 545 L690 544 L682 559 L690 574 L671 574 Q670 590 656 590 H480 Q464 590 464 574 L445 575 L453 560Z';
 // 简单的路径解释器也适用于没有 DOM Path2D 的离线测试画布。
 function mask(c,d){
  const a=d.match(/[A-Z]|-?[\d.]+/g);let x=0,y=0,n=0;
  const val=()=>Number(a[n++]);c.beginPath();
  while(n<a.length){
   switch(a[n++]){
    case 'M':c.moveTo(x=val(),y=val());break;
    case 'H':c.lineTo(x=val(),y);break;
    case 'V':c.lineTo(x,y=val());break;
    case 'L':c.lineTo(x=val(),y=val());break;
    case 'Q':c.quadraticCurveTo(val(),val(),x=val(),y=val());break;
    case 'C':c.bezierCurveTo(val(),val(),val(),val(),x=val(),y=val());break;
    case 'Z':c.closePath();break;
   }
  }
 }
 const pop=t=>{const x=sat(t)-1;return 1+3.45*x*x*x+2.45*x*x};
 function sparkle(v,x,y,r){
  if(r<=0)return;
  v.at(x,y,0,()=>{const c=v.c;c.beginPath();c.moveTo(0,-1.3);
   c.quadraticCurveTo(.11,-.11,1,0);c.quadraticCurveTo(.11,.11,0,1.3);
   c.quadraticCurveTo(-.11,.11,-1,0);c.quadraticCurveTo(-.11,-.11,0,-1.3);c.closePath();
   v.fill('#fffde2','#ffce59',.11)},r);
 }
 function sprite(v,path,x,y,w,h){
  const c=v.c;c.save();mask(c,path);c.clip();c.drawImage(v.art.victory,x,y,w,h,x,y,w,h);c.restore();
 }
 // 绘制卡片固定装饰。源图的背景和示例数值不参与实际显示。
 function panel(v){
  const c=v.c;
  c.save();mask(c,outline);c.shadowColor='#2e13087d';c.shadowBlur=18;c.shadowOffsetY=9;v.fill('#9a5c32');c.restore();
  sprite(v,outline,127,37,882,816);
  v.rect(456,201,252,32,7,v.v(201,32,'#edc78c','#f7dcab'));
  v.text('第 '+(v.g.index+1)+' 关 · '+v.g.level.name,579,217,25,'#5f3417',800,245);
  // 覆盖原示意星级与示例金额，保留两侧彩纸。
  const bg=c.createRadialGradient(567,438,30,567,438,282);
  bg.addColorStop(0,'#fff0ba');bg.addColorStop(.58,'#fff9e2');bg.addColorStop(1,'#fcf6e6');
  v.rect(302,251,528,348,32,bg);
  // 奖章底部的金色缎带。
  for(const sign of [-1,1])v.at(cx,0,0,()=>{
   mask(c,'M176 351 L251 377 L230 395 L238 427 L169 404 Z');v.fill(v.v(355,74,'#ffe995','#db8e31','#ffdb70'),'#ac6b28',3);
   mask(c,'M192 389 L210 408 L183 402 Z');v.fill('#ad6820')
  },sign,1);
  mask(c,'M348 363 Q567 283 787 363 L778 407 Q567 346 357 407Z');
  v.fill(v.v(320,88,'#ffe391','#ffdd72','#e6a442','#ffdf83'),'#b36a24',3);
  mask(c,'M354 368 Q567 292 781 368');v.fill(null,'#fff0aa',4);
  for(const x of [435,670])v.rect(x,649,112,38,4,'#f6e8ce');
  v.text(v.g.done+' / '+v.g.level.queue.length,478,667,35,'#532a14',900,111);
  v.text(String(v.g.rating),707,667,35,'#532a14',900,110);
 }
 function stars(v,t){
  for(let i=0;i<3;i++){
   const x=cx+(i-1)*142,y=i===1?334:353,k=i===1?1:.807;
   const u=sat((t-.012-i*.065)/.155),on=i<v.g.stars;
   if(!on||u<.84)v.at(x,y,(i-1)*.105,()=>{
    const c=v.c;c.translate(-567,-334);mask(c,gem);
    v.fill(v.v(265,129,'#b7834e','#e6c99a','#f9e5bf'),'#ab7437',4);
   },k);
   if(!on||!u)continue;
   const p=pop(u);
   v.at(x-39*(1-u)**3,y-34*(1-u)**2,(i-1)*.105-.4*(1-u),()=>{
    const c=v.c;c.translate(-567,-334);c.save();mask(c,gem);c.shadowBlur=8;c.shadowOffsetY=5;c.shadowColor='#ab5a226e';v.fill('#eca329','#a86320',2);c.restore();
    sprite(v,gem,490,260,155,145);
    // 每颗星独立扫光。
    const sweep=sat((t-.09-i*.065)/.24);
    if(sweep>0&&sweep<1){
     c.save();mask(c,gem);c.clip();c.translate(447+255*sweep,334);c.rotate(.36);
     v.rect(-19,-96,38,192,0,v.grad(-19,0,19,0,'#fff0','#ffffffe0','#fff0'));c.restore()
    }
   },k*p);
   sparkle(v,x+51*k,y-48*k,Math.max(0,Math.sin(Math.PI*sat((t-i*.065-.06)/.36)))*15);
  }
 }
 function chest(v,t){
  const g=v.g,open=pop((t-.18)/.29),bounce=Math.sin(Math.PI*sat((t-.18)/.24));
  const c=v.c;
  v.shadow(570,552,113,22,.23);
  v.at(567,553,0,()=>{
   c.translate(-567,-553);
   // 箱盖从后沿翻起，暗色内衬覆盖图集的样例文字。
   v.at(581,494,.08*(open-1),()=>{
    c.translate(-581,-494);sprite(v,lid,523,409,145,93);
    mask(c,'M535 432 L627 440 L641 490 L548 484Z');
    v.fill(v.v(433,55,'#673118','#9b5224','#5c2611'),'#efb84b',2);
   },1,.08+.92*open);
   sprite(v,box,480,467,171,102);
   if(open<1){
    v.alpha(sat((1-open)*3),()=>{
     mask(c,'M485 500 L508 474 Q515 463 535 466 L626 475 Q642 476 649 498 L599 517 Z');
     v.fill(v.v(468,49,'#ffc95e','#bf712d','#89421b'),'#80431d',3);
     v.line([[489,500],[598,516],[646,498]],'#ffcd64',7);
     v.line([[504,500],[524,470]],'#ffda7d',8);v.line([[582,511],[607,476]],'#ffda7d',8)
    })
   }
  },1+.04*bounce,1-.08*bounce);
  // 复用游戏里的爪印金币，初速、重力和翻转相位分开计算。
  for(let j=0;j<18;j++){
   const side=j%2?1:-1,u=(t-.265-(j%5)*.033)/(.67+(j%4)*.077);
   if(u<=0||u>=1)continue;
   const dx=side*(125+((j*71)%224))*u,y=489-(365+(j*79)%323)*u+680*u*u;
   const k=.67+(j%4)*.142;
   v.alpha(1-ramp(u,.63,1),()=>v.at(567+dx,y,j+u*9,()=>v.coin(0,0,16),k*Math.max(.15,Math.abs(Math.cos(12*u+j))),k));
  }
  // 最终保留少量漂浮金币，粒子在一秒多后自然散去。
  for(const [j,[x,y,a]] of [[490,425,-.6],[460,471,.56],[692,446,-.67],[677,503,.47]].entries()){
   const k=pop((t-.39-j*.028)/.28);
   if(k>0)v.at(x,y+Math.sin(t*6+j)*2,a,()=>v.coin(0,0,16),k,k*.77)
  }
  if(t>.255){
   const k=pop((t-.255)/.22);
   v.at(567,457,0,()=>{
    const txt='+'+(g.earned+g.bonusCoins)+' 币';
    v.text(txt,0,3,40,'#914012',900,178,'#632c0e');
    v.text(txt,0,0,40,v.v(-21,43,'#fff7b9','#ffdf71','#ffac38'),900,178,'#71330e');
   },k)
  }
  sprite(v,label,441,540,254,54);
  v.rect(471,562,193,22,3,v.v(562,22,'#fae5bc','#ffeec9'));
  const tip=g.stars===3?'已达三星':'还差 '+(g.level.goals?.[g.stars]-g.earned)+' 币升星';
  v.text(tip+(g.bonusCoins?' · 含首通奖励':''),567,573,18,'#6d411c',700,188);
 }
 function confetti(v,t){
  // 小型礼花避开文字及按钮。
  for(let n=0;n<2;n++){
   const u=sat((t-.31-n*.09)/.76);
   if(!u||u===1)continue;
   const x=n?856:280;
   v.alpha(1-ramp(u,.44,1),()=>{
    for(let j=0;j<14;j++){
     const a=TAU*j/14,l=(63+j%4*23)*(1-(1-u)**3);
     v.at(x+Math.cos(a)*l,362+Math.sin(a)*l+u*u*89,a+u*4,()=>{
      v.rect(-3,-9,6,18,3,['#f9bb35','#f78743','#eb6158','#399b76','#4badd2'][j%5])
     },1-u*.6)
    }
   })
  }
  for(const [j,[x,y]]of [[624,277],[649,298],[501,358],[463,509],[667,420],[735,301]].entries()){
   sparkle(v,x,y,(5+Math.sin(t*6+j*3)*4)*(j?1:1.5)*ramp(t,.21,.42))
  }
 }
 Object.assign(HK.View.prototype,{
  victory(){
   const g=this.g,c=this.c,t=this.clock.rewardAge,final=g.index===g.cfg.levels.length-1;
   this.hits=[];this.rect(0,0,W,H,0,'#221504a0');
   const reset=()=>{this.clock.clear();this.waiter.reset();this.receipt=false};
   const home=()=>{reset();g.home()};
   const shop=()=>{home();g.shop=true};
   const retry=()=>{reset();g.start(g.index)};
   const next=()=>{reset();g.start(g.index+1)};
   // 始终可操作，按下的反馈和按钮命中区域使用相同变换。
   c.save();c.translate(ox,oy);c.scale(S,S);
   panel(this);stars(this,t);chest(this,t);confetti(this,t);
   const hit=(key,x,y,w,h,fn)=>this.hit(key,ox+x*S,oy+y*S,w*S,h*S,fn);
   for(const [key,x,fn]of [['home',193,home],['restart',447,retry],['forward',706,next]]){
    if(key==='forward'&&final){
     this.rect(699,708,254,108,18,'#fcf6e6');
     this.at(825,761,0,()=>{
      this.rect(-114,-33,228,72,36,this.v(-33,72,'#8ccc62','#238c4b','#176033'),'#ddac4d',5);
      this.text('设备商城',0,0,31,'#fffbea',900,186,'#265e32')
     });
     hit('store',706,717,237,90,shop);continue;
    }
    const hot=hit(key,x,712,238,100,fn);
    if(hot)this.rect(x+5,725,224,72,38,this.pressed===key?'#76401633':'#fff6b83d');
   }
   hit('receipt',435,402,265,190,()=>{this.receipt=!this.receipt});
   if(this.receipt){
    this.panel(310,414,515,141,true,21);
    this.text('菜款 '+g.sales+'    小费 +'+g.tips+'    损耗 −'+g.waste,567,451,24,'#fff9d9',800,474);
    this.text('净收 '+g.earned+'   首通 +'+g.bonusCoins+'   入账 '+(g.earned+g.bonusCoins),567,499,25,'#ffe39d',800,463);
    this.text('轻点收起',567,534,16,'#e7f4dc');
    hit('collapse',310,414,515,141,()=>{this.receipt=false})
   }
   c.restore();
   if(!final)this.button('store',1262,98,167,57,'设备商城',shop,'sage',24);
  }
 });
})();
