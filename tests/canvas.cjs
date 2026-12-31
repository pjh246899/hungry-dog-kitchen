// 以项目内原始 WebP 资源渲染画布，触发真实输入处理函数。无音视频捕获。
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),vm=require('vm');
for(const [,f] of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g))if(!f.endsWith('/main.js'))vm.runInThisContext(fs.readFileSync(f,'utf8'));
(async()=>{
 const art={};await Promise.all(HK.assets.map(async k=>art[k]=await loadImage('assets/'+k+'.webp')));
 const handlers={},canvas=createCanvas(960,540),ctx=canvas.getContext('2d');
 const attach=(k,f)=>handlers[k]=f;
 Object.assign(global,{window:{addEventListener:attach},document:{addEventListener:attach,createElement:()=>createCanvas(960,540)},innerWidth:960,innerHeight:540});
 Object.assign(canvas,{addEventListener:attach,style:{},getBoundingClientRect:()=>({left:0,top:0,width:1440,height:810})});
 ctx.scale(2/3,2/3);
 const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
 const g=new HK.Game(new HK.Wallet(storage),{...HK.config,rules:{...HK.config.rules,exitTimes:P.exitTimes,entryTimes:P.enter.map(r=>.34+r.length/414)}});
 const v=new HK.View(ctx,art,g,new HK.Timeline(g),{unlock(){},play(){}});
 HK.connect(canvas,v,()=>v.draw());
 await require('./acceptance.js')(v,canvas,(type,[clientX,clientY])=>handlers[type]({clientX,clientY,isPrimary:true,button:0,preventDefault(){},pointerType:'mouse'}),console.log);
})().catch(e=>{console.error(e);process.exitCode=1});
