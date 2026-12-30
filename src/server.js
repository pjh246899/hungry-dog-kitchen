// 服务员动画器。工作单保留到放碗后的返回结束，订单的食物所有权仍在 Game。
class Waiter{
 constructor(v){this.v=v;this.reset()}
 reset(){this.task=null;this.last=null;this.cancel=null}
 sample(g){
  const t=g.t,j=g.job;
  const rest={x:P.home[0],y:P.home[1],direction:0,bend:0,dist:0,walk:0,t};
  if(!j){
   // 客人离店时中止的任务需要走回工作位，不能直接换坐标。
   if(this.task && !this.task.delivered && this.last)this.cancel={...this.last,start:t};
   this.task=null;
   if(this.cancel){
    const a=this.cancel,u=sat((t-a.start)/g.r.returnTime),r=route([a.x,a.y],P.home),q=r.pose(pace(u));
    if(u===1)this.cancel=null;
    return {...rest,...q,dist:q.s,walk:Math.sin(u*Math.PI),direction:Math.sign(q.dx)*(1-ramp(u,.75,1))};
   }
   return rest;
  }
  if(this.task!==j){this.task=j;this.meal=j.food?.kind;this.cancel=null;this.spare=!!j.dog.eating&&j.dog.eating.start+j.dog.eat>j.start+j.duration}
  const serve=j.type==='serve',pick=serve?P.pick[j.source]:P.home,to=P.service[j.dog.seat];
  const reach=serve?(this.spare?P.spare:P.bowl)(j.dog.seat):[to[0]+43,to[1]-118];
  const t0=t-j.start,u=sat(t0/j.duration),r=sat((t0-j.duration)/g.r.returnTime);
  const outbound=route(pick,to,-6),inbound=route(to,P.home,9),approach=route(P.home,pick);
  const pre=serve?mix(.2,.37,sat((approach.length-45)/340)):0,contact=pre+.08,move=serve?contact+.024:0;
  const scoop=serve?ramp(u,pre-.105,contact)*(1-ramp(u,contact,move+.14)):0;
  const drop=serve?ramp(u,.74,1)*(1-ramp(r,0,.36)):0;
  let q,walk,dir,dist;
  const destDir=Math.sign(reach[0]-to[0]),go=Math.sign(to[0]-pick[0])||1;
  if(r>0){
   const p=pace((r-.2)/.8);q=inbound.pose(p);
   dir=mix(destDir,Math.sign(P.home[0]-to[0]),ramp(r,.25,.51))*(1-ramp(r,.78,1));
   walk=ramp(r,.19,.33)*(1-ramp(r,.86,1));dist=q.s;
  }else if(u<pre){
   q=approach.pose(pace(u/pre));dir=ramp(u,0,.12);
   walk=ramp(u,0,.055)*(1-ramp(u,pre-.068,pre));dist=q.s;
  }else{
   const p=pace((u-move)/(.79-move));q=outbound.pose(p);
   dir=mix(serve?1:0,go,ramp(u,move,move+.105));
   dir=mix(dir,destDir,ramp(u,.65,.8));
   dist=q.s;walk=ramp(u,move,move+.08)*(1-ramp(u,.70,.81));
  }
  // 餐盘与手共享一个世界坐标。触到架上成品之前不绘制手持餐。
  const idle=[q.x+dir*47,q.y-152+Math.cos(dist/194*TAU*2)*1.4*walk];
  const counter=[P.rack[j.source],440];
  const palm=project(serve?project(idle,counter,scoop):idle,reach,drop);
  const state={x:q.x,y:q.y,t,direction:dir,walk,bend:Math.max(scoop*.71,drop),dist,
   strideX:Math.abs(q.dx)/(Math.hypot(q.dx,q.dy)||1),palm,scoop,drop,meal:serve&&u>=contact&&!j.delivered?this.meal:null,held:serve&&u<contact?this.meal:null,source:j.source};
  this.last=state;return state;
 }
 draw(o,topOnly=false){
  const v=this.v,c=v.c,S=.38;
  const {x,y,direction,bend:b,walk,dist,t}=o;
  const dir=direction<0?-1:1,profile=Math.abs(direction),turn=profile<.42;
  const hip=[-37*b,-352+182*b+Math.sin(dist/204*TAU*2)*6*walk];
  const local=o.palm?[(o.palm[0]-x)*dir/S,(o.palm[1]-y)/S]:[0,-405];
  const lean=.91*b,shoulder=[hip[0]+Math.sin(lean)*148-21,hip[1]-Math.cos(lean)*164];
  const leather=['#35241f','#6e4835','#543729','#38221d'],sleeve=['#c8aea1','#fff8e9','#e8d4c1','#c1a298'],skin=['#a9542e','#f0ae77','#ffc896','#cd7946'];
  const leg=(far)=>{
   const gait=stepCycle(dist,206,far?.5:0,walk,39,.56);
   const x0=(far?-1:1)*(turn?52:21),foot=[x0+gait.dx*(o.strideX??1)/S+5,-35-gait.lift];
   const hipRoot=[hip[0]+x0*.61,hip[1]];
   const knee=joint(hipRoot,foot,158+6*b,156+6*b,1);
   const col=far?['#38251d','#56362c','#352018']:leather;
   v.bone(hipRoot,knee,55,39,col);v.bone(knee,foot,38,30,col);
   v.at(foot[0],foot[1],-.13-.20*gait.lift/39,()=>v.img('shoes',0,3,turn?83:111,turn?.42:.29,.5),far&&turn?-1:1,1);
  };
  const arm=()=>{
   // 桡腕对齐托盘，肘朝后折。高处用托盘，放低时托住碗底。
   const wrist=[local[0]-23,local[1]+1];
   const el=joint(shoulder,wrist,134,141,-1);
   const ang1=Math.atan2(el[1]-shoulder[1],el[0]-shoulder[0]);
   const ang2=Math.atan2(wrist[1]-el[1],wrist[0]-el[0]);
   v.bone(el,wrist,19,14,skin);v.bone(shoulder,el,29,24,sleeve);
   v.at(...shoulder,ang1-Math.PI/2-.05,()=>v.img('sleeve',0,-11,68,.52,0));
   v.at(...el,ang2-.09,()=>v.img('wrist',-6,0,distance(el,wrist)+47,0,.49));
  };
  if(!topOnly)v.shadow(x,y+1,61,12,.46);
  v.at(x,y,0,()=>{
   if(!topOnly){
    if(!turn||b>=.08||walk>.12){leg(true);leg(false)}
    if(turn&&b<.08){
     if(walk<=.12)v.img('stand',0,0,204,.5,1);else v.img('waitIdle',0,hip[1]-234,205,.5,0);
     v.at(0,hip[1]-229+Math.sin(t*2.8)*3,Math.sin(t*1.3)*.024,()=>v.img('waitFront',-2,20,111,.5,1));
    }else{
     v.img('waitApron',hip[0]-7,hip[1]-83,161,.5,0);
     v.at(hip[0],hip[1]-53,lean,()=>{
      v.img('shirt',-2,10,132,.5,1);
      v.at(-7,-131,Math.sin(t*3)*.02-.55*lean,()=>v.img('waitHead',-20,12,148,.5,1));
     });
    }
   }
   if(!turn||b>=.08)arm();
   // 返程保留空托盘，正面待命原画自身包含托盘。
   if((!turn||b>=.08||o.meal)&&o.palm)v.img('tray',local[0],local[1]-1,205,.5,.35);
   if(o.meal){
    v.img(o.meal,local[0],local[1]-3,(this.spare?mix(205,153,o.drop):205),.5,1);
   }
  },dir*S,S);
 }
}
HK.Waiter=Waiter;
