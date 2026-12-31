// 角色只改变外观。编号对应立绘和手部图集的行号，存档用稳定的 id。
HK.chefs=[
 {id:'sun',name:'小葵',style:'奶黄卷袖 · 金色爪印手链',light:'#fff2bd',dark:'#cb8934',open:true},
 {id:'rose',name:'桃桃',style:'樱粉卷袖 · 玫瑰金手链',light:'#ffdfdb',dark:'#c06861',open:false},
 {id:'mint',name:'阿青',style:'薄荷卷袖 · 翡翠爪印手链',light:'#d6eee0',dark:'#367059',open:true}
];
HK.chefIndex=id=>Math.max(0,HK.chefs.findIndex(p=>p.id===id&&p.open));
// 鼠标热点在金色箭头尖端，触屏则用卡片的爪印勾和星光反馈。
HK.chefCursor='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="36" height="38"><path d="M3 2L30 19L19 21L25 33L19 36L13 23L4 31Z" fill="#246547" stroke="#ffda7b" stroke-width="3" stroke-linejoin="round"/><circle cx="12" cy="16" r="3" fill="#ffedb4"/></svg>')+'") 3 2, pointer';
Object.assign(HK.View.prototype,{
 openChefs(){
  if(this.g.screen!=='home'||this.mapOpen||this.g.shop||this.clock.opening)return;
  this.choosing=true;this.hover='';this.chefFx=null;
 },
 chooseChef(i){
  const chef=HK.chefs[i];if(!this.choosing||!chef)return;
  this.chefFx={i,at:this.t};
  if(!chef.open)return;
  const w=this.g.wallet;w.chef=chef.id;w.save();this.audio.play('select');
 },
 closeChefs(){this.choosing=false;this.hover='';this.chefFx=null},
 chefPage(){
  const {g,t,c}=this,sel=HK.chefIndex(g.wallet.chef);
  this.backdrop('wardrobe',()=>{
   this.img('outside',720,405,1441);
   this.rect(0,0,W,H,0,'#2a1b13b8');
   this.panel(95,97,1250,650,false,52);
   this.rect(110,113,1220,615,43,null,'#dbb274',3);
   this.panel(453,43,534,100,true,47);
   this.text('选择你的角色',720,94,48,'#ffefb4',900,400,'#60371c');
   for(const x of [507,933])this.paw(x,94,22,'#ffdc80');
  });
  HK.chefs.forEach((p,i)=>{
   const x=333+387*i,on=sel===i,dt=this.chefFx?.i===i?t-this.chefFx.at:10;
   const hot=this.hit('chef'+i,x-180,163,360,454,()=>this.chooseChef(i));
   const bump=Math.sin(Math.PI*sat(dt/.37));
   const y=166-(on?5:0)-(hot?4:0)+(this.pressed==='chef'+i?7:0);
   this.at(x+(!p.open?Math.sin(dt*49)*6*bump:0),y,0,()=>{
    if(on)this.shade(()=>this.rect(-182,-5,364,456,36,'#ffd66d','#ffec9f',4),0,14,'#eba125');
    this.rect(-176,0,352,446,31,this.v(0,444,'#fffdf3',p.light,'#fff7e2'),on?'#246246':hot?p.dark:'#ba8c58',on?6:3);
    this.oval(0,178,148,148,p.light,'#fffdf3',6);
    for(const dir of [-1,1])for(let j=0;j<3;j++){
     const a=t*2+i+j*2.7,r=4+2*Math.sin(a);
     this.at(dir*(124+14*Math.sin(j*3)),59+j*93+6*Math.sin(a),a*.1,()=>{this.oval(0,0,r*.43,r*1.7,'#fffef5');this.oval(0,0,r*1.6,r*.45,'#fffef5')})
    }
    // 三帧独立立绘，错开眨眼和举勺。选中时立即抬勺打招呼。
    const phase=(t+i*1.17)%3.65;
    const frame=dt<.86&&p.open?2:phase<.19?1:phase>2.3&&phase<3.11?2:0;
    c.save();c.beginPath();c.rect(-170,5,340,306);c.clip();
    this.chefPortrait(i,frame,0,317+2*Math.sin(t*2.8+i)-6*bump,312);
    c.restore();
    this.rect(-171,307,342,4,2,p.dark);
    this.text(p.name,0,339,33,'#52301b',900,260);
    this.text(p.style,0,373,21,'#714932',700,306);
    this.rect(-99,396,198,39,20,on?'#206447':!p.open?'#816954':'#ffdc89');
    this.text(on?'已选择':!p.open?dt<1.5?'敬请期待':'待解锁':'选择角色',0,416,23,on||!p.open?'#fffbe5':'#623615',800,172);
    if(!p.open){
     this.rect(-77,404,14,16,7,null,'#ffe9ba',3);this.rect(-80,412,20,14,3,'#ffe9ba')
    }
    if(on){
     this.at(136,38,-.12+.12*bump,()=>{
      this.oval(0,0,33,33,'#19593d','#ffc752',5);
      this.paw(-1,-4,24,'#ffda73');this.line([[-10,2],[-2,10],[12,-4]],'#15573e',5);
      for(let n=0;n<8&&dt<.65;n++){
       const u=dt/.65,a=n*TAU/8+u*.6;
       this.star(Math.cos(a)*(30+u*39),Math.sin(a)*(30+u*39),8*(1-u),true)
      }
     },1+.26*bump)
    }
   })
  });
  this.button('chefBack',720,674,316,70,'返回餐厅',()=>this.closeChefs(),'sage',31);
  if(g.wallet.volatile)this.text('仅本次有效',1040,676,22);
 }
});

// 每帧以脸部中轴、围裙下沿对齐，避免换表情时左右跳动。
Object.assign(HK.View.prototype,{
 chefPortrait(row,frame,x,bottom,height){
  const y=[2,415,836,1253],sx=[58,449,869,1242];
  const axis=[[241,639,1028],[239,637,1023],[238,637,1028]][row][frame];
  const w=sx[frame+1]-sx[frame],h=y[row+1]-y[row],s=height/h;
  this.c.drawImage(this.art.chefFaces,sx[frame],y[row],w,h,x+(sx[frame]-axis)*s,bottom-height,w*s,height);
 },
 chefBadge(x,y,r){
  const {c}=this,i=HK.chefIndex(this.g.wallet.chef);
  this.oval(x,y,r,r,HK.chefs[i].light,'#ffda7c',3);
  c.save();c.clip();this.chefPortrait(i,0,x,y+2.1*r,3.15*r);c.restore()
 },
 // 左手扶稳食材，右手的旋转中心位于刀刃。坐标由两个工位各自提供。
 chefHands(left,blade,y,hit,scale){
  const {c,t}=this,i=HK.chefIndex(this.g.wallet.chef),sy=[8,349,690][i];
  const art=this.art.chefHands,breath=2*Math.sin(t*2.85);
  // 沿手臂方向延续袖口下的布料，抬刀时袖子也会一直连到屏幕下沿。
  const sleeve=(sx,dx,dy,dir)=>{
   c.save();c.translate(dx,dy);c.transform(1,0,.78*dir,1,0,0);
   c.drawImage(art,sx+27,sy+321,147,7,-5,0,205,430);c.restore()
  };
  this.at(left,y+breath+hit*3,-.24,()=>{
   sleeve(174,-438,257,-1);
   c.drawImage(art,152,sy,467,334,-460,-60,467,334)
  },scale);
  this.at(blade,y-21*(1-hit)+breath,.24+.07*hit,()=>{
   sleeve(1206,274,251,1);
   c.drawImage(art,850,sy,586,334,-82,-66,586,334)
  },scale);
 }
});
