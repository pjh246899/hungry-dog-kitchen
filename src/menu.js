// 配方键同时标识成品图和派餐规则。订单在入座时展开为单份，显示时合并计数。
(()=>{
 const cfg=HK.config;
 Object.assign(cfg.rules,{maxKinds:3,maxServings:5,canEvery:5,canLimit:3,canRestore:.4,
  times:{patty:3.1,stock:2.6,mixer:1.8,simmer:3.2}});
 cfg.counters=['煎肉台','蔬果台','汉堡台','浓汤台'];
 cfg.produce={
  kiwi:{name:'猕猴桃',raw:'wholeKiwi',fruit:true},berry:{name:'草莓',raw:'wholeBerry',fruit:true},guava:{name:'芭乐',raw:'wholeGuava',fruit:true},
  cubes:{name:'熟牛肉',raw:'seared',chopped:'cubes'},carrot:{name:'胡萝卜',raw:'carrot',chopped:'coins'},broccoli:{name:'西兰花',raw:'broccoli',chopped:'florets'}
 };
 cfg.layers=[['bun','下层面包'],['leaf','生菜'],['tomato','番茄'],['grilled','熟肉饼'],['cap','上层面包']];
 for(const [k,v] of Object.entries(cfg.recipes))v.page=0;
 for(const [key,name,page,color] of [
  ['kiwi','猕猴桃',1,'#577126'],['berry','草莓',1,'#ad292a'],['guava','芭乐',1,'#a4354d'],
  ['salad','全料沙拉',1,'#327545'],['green','去胡萝卜',1,'#a3351c'],['burger','汉堡',2,'#884011'],['soup','鸡肉汤',3,'#975416']
 ])cfg.recipes[key]={name,page,value:50,color};
 cfg.recipes.salad.ingredients=['cubes','carrot','broccoli'];
 cfg.recipes.green.ingredients=['cubes','broccoli'];
 cfg.recipes.green.long='沙拉 · 不加胡萝卜';
 const simple=['beef','chicken','kiwi','berry','guava'],lunch=[...simple,'salad','green','burger'],all=[...lunch,'soup'];
 // 试算表的前五关数据，第一批入场后按空位补客。
 cfg.prices={beef:10,chicken:8,berry:4,kiwi:4,guava:4,green:10,salad:12,burger:14,soup:16};
 const keys={B:'beef',C:'chicken',F:'berry',K:'kiwi',G:'guava',L:'green'};
 cfg.levels=[["第一次营业", 1, 45, 0, "B B B B", 20, 30, 14, 40], ["两桌轮换", 2, 45, 7, "C B C B", 18, 28, 10, 36], ["鲜切水果", 2, 44, 6, "B F C K G", 18, 24, 10, 30], ["第一次拼单", 2, 42, 6, "BK C B CG B", 30, 42, 9, 54], ["牛肉粒沙拉", 2, 48, 8, "L B L C LF", 30, 42, 9, 52]].map(([name,seats,patience,gap,orders,one,two,comboTime,three],i)=>{
  const queue=orders.split(' ').map((o,j)=>[['mai','bao','tong','ju','bu'][j],Array.from(o,k=>keys[k]),j===1?gap:0]);
  return {name,patience,comboTime,queue,goals:[one,two,three],goal:queue.length,seats,menu:i===4?[...simple,'green']:simple.slice(0,i===0?1:i===1?2:5),intro:'净收入  ★ '+one+'    ★★ '+two+'    ★★★ '+three+' 币'};
 });
 // 独立的试做桌不会写入正式关卡。三位客人覆盖全部新菜，包含相反的沙拉要求。
 cfg.trial={name:'新品试做',goal:3,seats:3,safe:true,menu:all,comboTime:8,pace:1,intro:'练习保护 · 不会超时，不写入存档',queue:[
  ['tong',['soup','burger'],0],['mai',['salad','berry'],.6],['bao',['green','kiwi','guava'],1.1]]};
 // 关卡数据不合规时在开发阶段直接报错，防止玩家遇到不可能完成的订单。
 HK.checkOrder=(menu,order)=>order.length>0&&order.length<=cfg.rules.maxServings&&new Set(order).size<=cfg.rules.maxKinds&&order.every(k=>cfg.recipes[k]&&menu.includes(k));
 for(const l of [...cfg.levels,cfg.trial])for(const [,order]of l.queue)if(!HK.checkOrder(l.menu,order))throw Error(l.name+' 订单无效');
})();
