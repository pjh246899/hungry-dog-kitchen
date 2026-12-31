// Canvas 的轻量绘制层。所有图片都按各自的长宽比绘制。
class Paint{
 constructor(ctx,art){this.c=ctx;this.art=art}
 // 静态背景预合成，动画每帧只需一次拷贝。切换像素比后自动失效。
 backdrop(id,render,layer='cache'){
  const c=this.c;
  if(typeof document==='undefined'){render();return}
  if(!this[layer]||this[layer].id!==id||this[layer].a.width!==c.canvas.width){
   const a=document.createElement('canvas');a.width=c.canvas.width;a.height=c.canvas.height;
   this.c=a.getContext('2d',{willReadFrequently:true});this.c.setTransform(c.getTransform());
   try{render()}finally{this.c=c}
   this[layer]={id,a};
  }
  c.drawImage(this[layer].a,0,0,W,H);
 }
 rect(x,y,w,h,r,f,b,l=2){
  const c=this.c;c.beginPath();c.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)));this.fill(f,b,l);
 }
 fill(f,b,l=2){const c=this.c;if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=l;c.stroke()}}
 oval(x,y,w,h,f,b,l=2,angle=0){const c=this.c;c.beginPath();c.ellipse(x,y,Math.max(0,w),Math.max(0,h),angle,0,TAU);this.fill(f,b,l)}
 line(points,f,w=3){
  const c=this.c;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineCap='round';c.lineJoin='round';this.fill(null,f,w);
 }
 grad(x,y,x1,y1,...stops){const g=this.c.createLinearGradient(x,y,x1,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g}
 v(y,h,...s){return this.grad(0,y,0,y+h,...s)}
 text(str,x,y,size,f='#4d321f',w=700,max=1300,edge=null){
  const c=this.c;c.font=w+' '+size+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
  if(edge){c.strokeStyle=edge;c.lineWidth=size*.145;c.strokeText(str,x,y,max)}
  c.fillStyle=f;c.fillText(str,x,y,max);
 }
 img(k,x,y,w,anchor=.5,ay=.5){
  const a=this.art[k],h=w*a.height/a.width;this.c.drawImage(a,x-w*anchor,y-h*ay,w,h);
 }
 at(x,y,angle,fn,s=1,sy=s){
  const c=this.c;c.save();c.translate(x,y);c.rotate(angle);c.scale(s,sy);fn();c.restore();
 }
 alpha(a,fn){if(a<=0)return;this.c.save();this.c.globalAlpha*=sat(a);fn();this.c.restore()}
 shade(fn,dy=6,blur=10,color='#451b104f'){
  const c=this.c;c.save();c.shadowColor=color;c.shadowOffsetY=dy*.64;c.shadowBlur=Math.min(blur,3);fn();c.restore();
 }
 shadow(x,y,w,h,strength=.4){
  this.at(x,y,0,()=>{const g=this.c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'rgba(47,21,10,'+strength+')');g.addColorStop(.7,'rgba(74,34,11,'+.51*strength+')');g.addColorStop(1,'rgba(70,40,10,0)');this.oval(0,0,1,1,g)},w,h);
 }
 paw(x,y,r,f){
  this.oval(x,y+.35*r,r*.6,r*.47,f);this.oval(x,y+.1*r,.41*r,.35*r,f);
  for(let s of [-1,1]){this.oval(x+s*.69*r,y-.21*r,r*.21,r*.3,f,null,0,s*.47);this.oval(x+s*.25*r,y-.58*r,.22*r,.31*r,f,null,0,s*.19)}
 }
 // 圆锥形骨段，按局部法线做侧光，关节处重叠消除断缝。
 bone(a,b,r,q,palette){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  this.at(a[0],a[1],Math.atan2(dy,dx)-Math.PI/2,()=>{
   const c=this.c;c.beginPath();c.arc(0,0,r,Math.PI,TAU);c.lineTo(q,len);c.arc(0,len,q,0,Math.PI);c.closePath();
   this.fill(typeof palette==='string'?palette:this.grad(-r,0,r,0,...palette));
  });
 }
 bar(x,y,w,h,p,col){
  this.rect(x,y,w,h,h/2,'#cfb796');if(p>0)this.rect(x+1,y+1,Math.max(3,(w-2)*sat(p)),h-2,h/2,col);
 }
}
// 两节 IK。用长度求交点，支撑脚在地上，膝肘根据目标自然折叠。
function joint(a,b,u,v,side){
 const dx=b[0]-a[0],dy=b[1]-a[1],s=Math.max(.001,Math.hypot(dx,dy));
 const t=Math.max(0,Math.min(s,(s*s+u*u-v*v)/(2*s))),r=Math.sqrt(Math.max(0,u*u-t*t))*side;
 return [a[0]+(dx*t+dy*r)/s,a[1]+(dy*t-dx*r)/s];
}
function stepCycle(dist,stride,phase,weight,high,ground=.55){
 const t=((dist/stride+phase)%1+1)%1,air=sat((t-ground)/(1-ground));
 // 支撑相局部速度正好抵消根节点的推进速度。
 return {dx:stride*(ground/2-t+smooth(air))*weight,lift:Math.sin(air*Math.PI)*high*weight};
}
HK.Paint=Paint;
