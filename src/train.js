// 商城与轨道共用车体。轮子按位移滚动，车厢独立装载餐碗。
Object.assign(HK.View.prototype,{
 trainModel(x,y,scale,tier,dist,food){
  this.at(x,y,0,()=>{
   const ink='#58341d',gold='#ffce61',body=['#29815d','#3576a0','#b64430'][tier],dark=['#144c39','#193b63','#772628'][tier];
   const box=(x,y,w,h,r,f)=>this.rect(x,y,w,h,r,f,ink,2);
   box(-81,-18,157,8,4,'#573829');
   box(-80,-27,77,14,4,'#c24d2d');box(2,-23,76,11,5,'#d6973c');
   box(1,-30,78,10,4,this.v(-30,10,'#fff4bd','#cd7623'));
   box(-43,-63,38,41,4,this.v(-63,41,body,dark));
   box(-38,-58,27,23,5,'#ffde87');box(-35,-56,21,18,4,'#413021');
   this.paw(-24,-47,9,'#ffcf6c');
   box(-48,-70,48,10,5,this.v(-70,10,'#ffdd81','#ba551f'));
   box(-68,-58,11,23,3,'#38434c');box(-73,-61,21,8,3,gold);
   box(-80,-47,46,25,9,this.v(-47,25,'#a8dac3',body,dark));
   for(const xx of [-74,-47])box(xx,-47,6,25,2,gold);
   this.oval(-80,-36,6,7,'#fffcb9',ink,2);
   for(const xx of [-67,-28,17,62]){
    const r=xx===-28?15:10;
    this.at(xx,-9,-dist/r,()=>{
     this.oval(0,0,r,r,'#343239',ink,2);
     this.oval(0,0,r*.72,r*.72,body,'#f0ad43',2);
     for(let k=0;k<3;k++)this.at(0,0,k*Math.PI/3,()=>this.line([[-r*.65,0],[r*.65,0]],gold,1.6));
     this.oval(0,0,3,3,'#fff1be')
    })
   }
   if(tier){
    box(75,-16,90,7,3,dark);box(85,-27,77,14,4,body);
    box(84,-31,79,10,4,this.v(-31,10,'#fff4bd','#cd7623'));
    for(const a of [99,149])this.oval(a,-8,10,10,dark,gold,3);
   }
   if(food)this.fit(food,40,-49,64,49);
   if(tier)this.star(-60,-35,9,true);
   if(tier===2)this.star(-24,-69,10,true)
  },scale)
 },
 rail(){
  const {g,t}=this;if(!g.gear.waiter)return;
  const j=g.job?.type==='serve'?g.job:null,base=1260,tier=g.gear.senior?2:g.gear.skilled?1:0;
  this.rect(0,341,W,59,0,this.v(341,59,'#61341d','#b57539','#5c311e'));
  for(let x=-10;x<W;x+=32)this.rect(x,351,18,45,4,'#814420','#442716',2);
  for(const y of [354,388])this.rect(-2,y,W+4,8,2,this.v(y,8,'#fff4cc','#868285','#453c39'),'#53321e');
  const age=j?t-j.start:0,b=j?.second;
  const to=a=>(a.dropSpare?P.spare:P.bowl)(a.dog.seat)[0];
  const end=(b||j)?.duration||0;
  let x=j?mix(base,to(j),ramp(age,.18*j.duration,.82*j.duration)):base;
  if(b)x=mix(x,to(b)-71,ramp(age,j.duration,end-.12));
  this.trainX=x=mix(x,base,ramp(age,end,end+g.returnTime()));
  const stop=j?.delivered?b:j;
  if(stop&&!stop.delivered){
   this.oval(to(stop),362,42,13,'#ffde6670','#ffffb8',3);
   for(let i=0;i<3;i++){
    const a=(t*2.7+i/3)%1;
    this.alpha((1-a)*.7,()=>this.oval(x-85+a*36,339-27*a,4+a*8,4+a*7,'#fff7e6'))
   }
  }
  this.shadow(x-32,390,98,13);
  this.trainModel(x-34,386,.85,tier,base-x);
 },
 // 餐碗最后绘制，装车时不会被出餐架的前沿遮住。
 railDish(){
  const {g,t}=this,j=g.job;
  if(!j||!g.gear.waiter)return;
  for(const a of [j,j.second]){
   if(!a?.food)continue;
   const age=t-j.start,load=ramp(age,0,.18*j.duration);
   const drop=ramp(age,a===j?.second?a.duration-.12:a.duration*.82,a.duration);
   const x=this.trainX+(a===j?0:71),to=(a.dropSpare?P.spare:P.bowl)(a.dog.seat);
   this.fit(a.food.kind,mix(P.rack[a.source],x,load),mix(mix(444,344,load),to[1]-27,drop)-16*Math.sin(Math.PI*(load+drop)),68,55)
  }
 }
});
