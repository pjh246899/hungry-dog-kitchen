// 以原图骨点作为局部空间。站立、坐下、咀嚼共享同一脚底原点。
HK.dogData={
 golden:{height:340,scale:.545,seat:[-194,-337],face:[-64,-337],eyes:[[82,43],[123,35]],pivot:[94,109],hind:-101,fore:97,back:163,front:157,bodyH:175,tail:[-119,-175],paw:54,
 color:['#a96730','#e4a15f','#f7ce91','#d89253','#a56432'],lower:['#bc8358','#ffdfab','#efc28c','#b57e50'],lid:'#ca8d52',stride:237},
 corgi:{height:310,scale:.46,seat:[-126,-305],face:[-49,-304],eyes:[[83,85],[123,76]],pivot:[92,137],hind:-108,fore:103,back:109,front:100,bodyH:131,tail:[-129,-92],paw:55,
 color:['#b36631','#e6a35b','#f6c683','#cf6e2e','#b56226'],lower:['#ba8a68','#fff5d9','#fff7e9','#d7aa8c'],lid:'#cb8843',stride:160},
 lab:{height:365,scale:.51,seat:[-120,-360],face:[-57,-360],eyes:[[73,43],[117,35]],pivot:[86,119],hind:-103,fore:97,back:167,front:152,bodyH:171,tail:[-110,-202],paw:54,
 color:['#452215','#6c3923','#965d3d','#683421','#3c1c10'],lower:['#32160e','#80452d','#6f3a24','#412215'],lid:'#693821',stride:246}
};
class Dog{
 constructor(v){this.v=v}
 // 提供独立的头、尾、脚爪轨道。呼吸时只动胸颈和头，足底不移动。
 draw(k,x,y,scale,dir,t,o={}){
  const v=this.v,c=v.c,d=HK.dogData[k],s=o.sit??1,e=o.eat||0,move=o.motion||0;
  const stride=d.stride,dist=(o.dist||0)/scale,phase=dist/stride*TAU;
  const fret=o.frustrated||0,look=o.look||0;
  const breath=Math.sin(t*(2.75+2.1*fret)),bark=o.bark||0;
  const sniff=(o.sniff??(Math.sin(t*1.2)>.45?Math.sin(t*5)*.045:0));
  const dip=2.6*breath+sniff*52+move*Math.sin(phase*2)*4-bark*19+fret*4*Math.sin(t*9);
  const scent=o.scent||0;
  const wag=(Math.sin((o.happy?14:8)*t)+.25*Math.sin(13*t))*(1+(o.happy||0)*.43+scent*.23)*(1-.77*fret);
  const rise=smooth((.95-s)/.6);
  const tip=(o.bowlX!=null?(o.bowlX-x)/scale*dir:173);
  v.shadow(x-9*scale,y+3,scale*mix(186,142,s),scale*31,.51);
  v.at(x,y,0,()=>{
   const tail=(tx,ty,weight)=>{
    const angle=.32*fret+(k==='corgi'?.16:.32)*wag+(s>.5?-.12:.06);
    v.at(tx,ty,angle,()=>{
     if(k==='corgi')v.img(k+'Tail',5,0,47,.93,.46);
     else v.img(k+'Tail',8,0,weight*(k==='golden'?146:174),.9,k==='golden'?.68:.61);
    });
   };
   const seated=()=>{
    const [sx,sy]=d.seat,[fx,fy]=d.face,[dx,dy]=d.pivot;
    tail(k==='corgi'?-97:-83,k==='corgi'?-51:-49,.85);
    v.img(k+'Seat',sx,sy,v.art[k+'Seat'].width,0,0);
    // 保持腹部与足底不动，胸口的小片毛发随呼吸抬起。
    const breast=k==='corgi'?[12,-112]:[17,-164];
    c.save();c.beginPath();c.ellipse(...breast,39,k==='corgi'?32:46,0,0,TAU);c.clip();
    v.img(k+'Seat',sx,sy+1.8*breath,v.art[k+'Seat'].width,0,0);c.restore();
    // 头颈、下颌和眼睑都有犬种专属的骨点。
    v.at(fx+dx+6*scent+8*look,fy+dy+dip+5*scent,Math.sin(t*1.6)*.04+sniff*1.45+.135*look-bark*.19+scent*.15,()=>{
     v.img(k+'Face',-dx,-dy,v.art[k+'Face'].width,0,0);
     if(bark>.02){
      const [jx,jy,jw,jh]=k==='golden'?[83,80,55,34]:k==='corgi'?[85,117,48,27]:[77,83,60,40];
      c.save();c.translate(jx-dx,jy-dy);c.rotate(.13*bark);
      c.beginPath();c.ellipse(jw*.5,jh*.53,jw*.5,jh*.56,0,0,TAU);c.clip();
      c.drawImage(v.art[k+'Face'],jx,jy-5*bark,jw,jh,0,0,jw,jh);c.restore();
     }
     // 舌尖沿嘴角向鼻尖卷起再收回。
     const lick=Math.pow(Math.max(0,Math.sin(t*5.8)),7)*scent;
     if(lick>.12){
      const [lx,ly]=k==='golden'?[116,83]:k==='corgi'?[108,117]:[108,86];
      v.line([[lx-dx,ly-dy],[lx+9*lick-dx,ly-8*lick-dy],[lx+4*lick-dx,ly-17*lick-dy]],'#e88586',10);
     }
     const blink=Math.max(0,1-Math.abs((t+1.4)%3.12-1.55)/.11);
     if(blink>.02)for(const [ex,ey]of d.eyes){
      const xx=ex-dx,yy=ey-dy;
      v.oval(xx,yy-6+6*blink,8.5,8.5*blink,d.lid);
      if(blink>.6)v.line([[xx-7,yy],[xx,yy+2],[xx+6,yy-2]],'#321d15',2.4);
     }
    });
   };
   const dine=()=>{
    const [x,y,ox,oy]=k==='golden'?[557,54,864,335]:k==='corgi'?[523,425,837,645]:[548,708,859,1007];
    const [nx,ny]=k==='golden'?[746,166]:k==='corgi'?[727,476]:[750,826];
    const dx=tip-ox,dy=-oy;
    if(k!=='corgi')tail(x+dx+35,k==='lab'?-220:-183,.8);
    v.img(k+'Dine',x+dx,y+dy,v.art[k+'Dine'].width,0,0);
    const pivotX=tip-65,pivotY=-135,bob=Math.sin(t*14)*.033;
    v.at(pivotX,pivotY,bob-.09-(1-e)*1.12,()=>{
     v.img(k+'Nibble',dx+nx-pivotX,dy+ny-pivotY-8,v.art[k+'Nibble'].width,0,0);
    });
   };
   const side=()=>{
    const fold=1-rise;
    const height=d.bodyH+Math.sin(phase*2)*4*move;
    const hx=d.hind+fold*42,hy=-height+fold*89;
    const ax=d.fore-12*fold,ay=-height+19+20*e;
    const hind=[hx,hy],fore=[ax,ay],compact=k==='corgi';
    const leg=(front,far)=>{
     const root=front?fore:hind;
     const cycle=stepCycle(dist,stride,(front?.12:.5)+(far?.5:0),move,compact?24:38);
     const px=(front?d.fore:d.hind)+(far?-10:6)+cycle.dx*(o.axis??1)+(front?0:fold*73),py=-cycle.lift-(far?9:0);
     const ankle=[px-6,py-16];
     const thick=far?d.color[0]:[d.color[1],d.color[2],d.color[1],d.color[3]],thin=far?d.lower[0]:[d.lower[0],d.lower[1],d.lower[2]];
     const fur=(a,b,rad,kind)=>{
      const mid=project(a,b,.39);
      v.at(...mid,Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI/2,()=>v.img(k+kind,0,0,rad*2.2));
     };
     if(!far)v.shadow(px+3,1,41,10,.45*(1-cycle.lift/48));
     if(front){
      const elbow=joint(root,ankle,compact?48:74,compact?49:77,-1);
      v.bone(elbow,ankle,19,14,thin);v.bone(root,elbow,29,18,thick);
      if(!far){fur(root,elbow,31,'Fore');fur(elbow,ankle,19,'Shin')}
     }else{
      // 后肢分髋、膝、跗与跖，柯基缩短远端骨段。
      const hock=[ankle[0]-16-13*Math.sin(phase)*move,Math.min(-26,ankle[1]-(compact?15:31))];
      const knee=joint(root,hock,compact?51:75,compact?48:69,1);
      v.bone(hock,ankle,15,13,thin);v.bone(knee,hock,23,15,thick);v.bone(root,knee,40,25,thick);
      if(!far){fur(hock,ankle,15,'Shin');fur(knee,hock,21,'Hind');fur(root,knee,42,'Hind')}
     }
     v.img(k+'Paw',px+6,py,d.paw,.47,1);
    };
    tail(hx-11,hy-13,1);leg(false,true);leg(true,true);
    const ang=Math.atan2(ay-hy,ax-hx);
    v.at((hx+ax)/2,(ay+hy)/2,ang,()=>v.img(k+'Body',-2,-4,342));
    leg(false,false);leg(true,false);
    v.at((hx+ax)/2,(ay+hy)/2,ang,()=>{
      const c=v.c;c.save();c.beginPath();c.ellipse(0,-25,154,64,0,0,TAU);c.clip();
      v.img(k+'Body',-2,-4,342);c.restore();
    });
    const swing=Math.sin(t*12)*3;
    // 吃饭的鼻尖是约束端点，犬种分别提供从项圈到鼻尖的偏移量。
    const muzzle=compact?[109,156]:k==='golden'?[118,164]:[109,174];
    const biteX=tip-muzzle[0]+5,biteY=-muzzle[1]-29+swing;
    const neck=[mix(ax+40,biteX+56,e),mix(ay-60+dip,biteY+68,e)];
    v.bone([ax+5,ay-23],neck,48,39,d.color);
    v.img(k+'Hind',ax+6,ay-23,115);
    const headWidth=v.art[k+'Look'].width;
    if(e<.62){
     v.at(ax+7,ay-39+dip,Math.sin(phase*2)*move*.036+sniff+e*1.12+.21*fret,()=>{
      v.img(k+'Look',-31,k==='corgi'?-121:-121,headWidth,0,0);
     });
    }else{
     v.at(biteX+61,biteY+69,-.64*(1-e),()=>v.img(k+'Nibble',-61,-69,v.art[k+'Nibble'].width,0,0));
    }
   };
   // 起坐在屈髋与展膝两段之间切换观察角度，整个过程有地面支撑。
   const blend=(a,b,w)=>{if(w<1)v.alpha(1-w*w,a);if(w>0)v.alpha(w,b)};
   // 背向过门。六块图集绑定双肩、尾根及四肢，掌垫和着地脚交替。
   const rear=()=>{
    const [hip,foot,size]=k==='golden'?[158,270,1.2]:k==='lab'?[158,277,1.22]:[183,264,1.09];
    const sheet=v.art[k+'Rear'];
    const piece=i=>c.drawImage(sheet,300*(i%3),300*Math.floor(i/3),300,300,-150,-foot,300,300);
    v.at(0,0,0,()=>{
     const bob=4*move*Math.cos(2*phase),sway=Math.sin(phase)*.035;
     for(const j of [4,5,2,3]){
      const gait=stepCycle(dist,stride,[0,0,0,.5,.58,.08][j],move,27);
      const h=hip-foot;
      v.at(0,h,-gait.dx*.0012,()=>{
       c.translate(0,-h+gait.dx*.21-gait.lift*.34);piece(j);
      });
     }
     v.at(0,hip-foot+bob,sway,()=>{
       c.translate(0,foot-hip);piece(0);
       v.at(0,hip-foot-32,Math.sin(t*9)*.24,()=>{c.translate(0,foot-hip+32);piece(1)});
     });
    },size,size);
   };
   if(s>.50)blend(side,seated,ramp(s,.50,.83));
   else if(e>.37)blend(side,dine,ramp(e,.37,.56));
   else if(o.away)blend(side,rear,o.away);else side();
  },dir*scale,scale);
 }
}
HK.Dog=Dog;
