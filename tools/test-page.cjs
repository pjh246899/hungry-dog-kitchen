// 只创建本机临时验收入口。固定测试时钟，隔离存档，输入经画布事件传递。
const fs=require('node:fs');
let page=fs.readFileSync('play.html','utf8');
const test=fs.readFileSync('tests/acceptance.js','utf8');
const setup=`
 const points=[];
 const status=document.createElement('pre');status.style.cssText='position:fixed;top:0;left:0;background:#184634;color:white;font-size:18px;padding:10px';document.body.append(status);
 const report=msg=>{points.push(msg);status.textContent=points.join('\\n')};
 const dispatch=(type,[x,y])=>{
  const r=canvas.getBoundingClientRect();
  canvas.dispatchEvent(new PointerEvent(type,{clientX:r.left+x/1440*r.width,clientY:r.top+y/810*r.height,button:0,isPrimary:true,pointerType:'mouse'}))
 };
 try{await acceptance(v,canvas,dispatch,report)}catch(e){report(e.stack)}
`;
page=page.replace('let storage;try{storage=localStorage}catch{}','let storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};')
 .replace('setInterval(()=>pulse(false),17);pulse(true)',()=>test+'\n'+setup);
fs.writeFileSync('acceptance.html',page);
