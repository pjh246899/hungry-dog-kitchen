// 所有角色、道具和点击范围共享同一 16:9 美术坐标。面向与路径分开管理。
const W=1440,H=810,TAU=Math.PI*2;
const sat=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=v=>{v=sat(v);return v*v*(3-2*v)};
const ramp=(x,a,b)=>smooth((x-a)/(b-a));
const project=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// 关卡开始时按实际出餐位计算轨道装载坐标。
const P=HK.layout={rack:[594,724,854,494,414],foot:296,pass:346,door:[153,215],
 home:[566,436],counter:346,cardWidth:330};
P.bowl=i=>[P.seats[i]+P.facing[i]*68,318];
// 弧长采样。沿曲线而非按帧计步，同一条路线在高低刷新率下落点一致。
class Route{
 constructor(...pts){
  this.points=[pts[0]];this.len=[0];this.length=0;
  for(let i=0;i<pts.length-1;i++){
   const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
   for(let j=1;j<=22;j++){
    const u=j/22,q=[0,1].map(k=>.5*(2*p1[k]+(p2[k]-p0[k])*u+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*u*u+(3*p1[k]-p0[k]-3*p2[k]+p3[k])*u*u*u));
    this.length+=distance(q,this.points.at(-1));this.len.push(this.length);this.points.push(q);
   }
  }
 }
 pose(u){
  const s=sat(u)*this.length;let i=1;
  while(i<this.len.length-1&&this.len[i]<s)i++;
  const a=this.points[i-1],b=this.points[i],v=(s-this.len[i-1])/(this.len[i]-this.len[i-1]||1);
  const [x,y]=project(a,b,v);
  return {x,y,s,dx:b[0]-a[0],dy:b[1]-a[1]};
 }
}
// 为两侧状态栏保留空间，三桌时也要避开右侧钱包和提示。
P.forSeats=n=>{
 n=Math.max(1,Math.min(6,n));
 const layouts={1:[384],2:[384,762],3:[368,701,1034],4:[325,575,825,1075],5:[300,500,700,900,1100],6:[284,452,620,788,956,1124]};
 P.seats=layouts[n];P.facing=n<=3?[1,1,-1].slice(0,n):Array.from({length:n},(_,i)=>i<Math.floor(n/2)?-1:1);
 P.cardWidth=n<=3?330:n===4?250:n===5?200:168;
 P.enter=P.seats.map(x=>new Route(P.door,[243,301],[x-101,342],[x-41,333],[x,296]));
 P.out=P.seats.map(x=>new Route([x,296],[x-84,348],[296,355],[190,269],[143,195]));
 P.exitTimes=P.out.map(path=>.68+path.length/430);
 P.service=P.seats.map((x,i)=>[P.bowl(i)[0]+(i>=2?-1:1)*86,339]);
 // 4–6 桌时两侧朝外，备用餐收在自己的餐垫内，避免末两桌餐碗重叠。
 P.spare=i=>[n>=4?P.seats[i]:P.bowl(i)[0]+P.facing[i]*61,318];
 P.travel=new Map();
 return P;
};
P.forSeats(3);
P.pick=P.rack.map(x=>[x-48,435]);
// 头尾减速，中间匀速。
function pace(t){
 t=sat(t);const b=.13;
 return (t<b?t*t/(2*b):t>1-b?1-b-(1-t)**2/(2*b):t-b/2)/(1-b);
}
function route(a,b,arch=0){
 const id=[...a,...b,arch].join('/');
 if(!P.travel.has(id))P.travel.set(id,new Route(a,[(a[0]+b[0])/2,(a[1]+b[1])/2+arch],b));
 return P.travel.get(id);
}
// 路径与样条共用足底投影，垂直移动时缩短横向跨距。
HK.Route=Route;
