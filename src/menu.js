// 配方键同时标识成品图和派餐规则。订单在入座时展开为单份，显示时合并计数。
(()=>{
 const cfg=HK.config;
 Object.assign(cfg.rules,{maxKinds:3,maxServings:5,canEvery:5,canLimit:3,canRestore:.4,
  times:{mixer:1.8,simmer:3.2}});
 cfg.counters=['煎肉台','蔬果台','汉堡台','浓汤台'];
 cfg.produce={
  kiwi:{name:'猕猴桃',raw:'wholeKiwi',fruit:true},berry:{name:'草莓',raw:'wholeBerry',fruit:true},guava:{name:'芭乐',raw:'wholeGuava',fruit:true},
  cubes:{name:'牛肉粒',raw:'seared',chopped:'cubes'},carrot:{name:'胡萝卜',raw:'carrot',chopped:'coins'},broccoli:{name:'西兰花',raw:'broccoli',chopped:'florets'}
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
 cfg.prices={beef:10,chicken:8,berry:4,kiwi:4,guava:4,green:10,salad:12,burger:14,soup:16};
 const keys={B:'beef',C:'chicken',F:'berry',K:'kiwi',G:'guava',L:'green',S:'salad',H:'burger',T:'soup'};
 // 前十五关与接手包试算表一致；前五关原有数值保持不变。
 const data=[
  ["第一次营业",1,45,0,"B B B B",20,30,14,40],
  ["两桌轮换",2,45,7,"C B C B",18,28,10,36],
  ["鲜切水果",2,44,6,"B F C K G",18,24,10,30],
  ["第一次拼单",2,42,6,"BK C B CG B",30,42,9,54],
  ["牛肉粒沙拉",2,48,8,"L B L C LF",30,42,9,52],
  ["记得看配方",2,45,6,"S L CF S BK LG",42,56,9,74],
  ["现煎汉堡",2,48,7,"H BF H CH LK",46,60,9,78],
  ["第三张餐垫",3,32,5,"BKH S LF CC H BG",60,78,8,98],
  ["双份也算钱",3,25,4,"BB KH BH H S HC BGF",86,108,8,128],
  ["学熬鸡汤",2,50,8,"T C T BK TH",50,68,9,84],
  ["边熬边煎",4,45,5,"TK BHT S HT BG CL",84,108,8,134],
  ["四桌午高峰",4,44,5,"S HT BLG CCT H GF LH",96,124,8,144],
  ["五桌与续餐",5,46,4,"cB SH FK BTC HC SBG HT",108,140,8,164],
  ["六桌烤肉节",6,30,0,"BBB BBC BCB BBC BBB BBB",144,160,7.5,174],
  ["全席晚市",6,51,1.5,"BCF BHT LGH CTS KBB KHT cB GTC LK CT",192,236,6,268]
 ];
 const cast=['mai','bao','tong','ju','bu'];
 const lines=['手切两刀 · 拖碗送餐','两桌轮换 · 鸡肉解锁','鲜切水果 · 留神糊锅','两份拼单 · 每份收款','牛肉粒配西兰花 · 小心火苗','全料沙拉多胡萝卜','共用煎锅 · 边煎边叠汉堡','第三席加入 · 三件组合餐','两份牛肉并行下锅','熟鸡胸撕丝 · 一锅两碗','第四席加入 · 熬汤时做肉','四桌高峰 · 同时备菜','第五席加入 · 鸡肉后续牛肉','30 秒烤肉节 · 双灶必不可少','六桌晚市 · 续餐与抢食预警'];
 cfg.levels=data.map(([name,seats,patience,gap,orders,one,two,comboTime,three],i)=>{
  const queue=orders.split(' ').map((token,j)=>{
   const guest=token[0]==='c'?'ke':cast[j%cast.length];
   // cB 是试算表的大胃王标记：首单鸡肉，吃完后续牛肉。
   const order=token==='cB'?['chicken']:Array.from(token.replace(/^c/,''),k=>keys[k]);
   return [guest,order,j===1?gap:0];
  });
  // 只陈列本关订单和续餐需要的菜品，保留稳定的排序。
  const demand=new Set(queue.flatMap(([dog,items])=>[...items,...(cfg.cast[dog].likes||[])]));
  const menu=all.filter(k=>demand.has(k));
  return {name,patience,comboTime,queue,goals:[one,two,three],goal:queue.length,seats,menu,line:lines[i],duration:i===13?30:0,theft:i===14,intro:'净收入  ★ '+one+'    ★★ '+two+'    ★★★ '+three+' 币'+(i===13?' · 限时 30 秒':'')};
 });
 cfg.trial={name:'新品试做',goal:3,seats:3,safe:true,menu:all,comboTime:8,pace:1,intro:'练习保护 · 不会超时，不写入存档',queue:[
  ['tong',['soup','burger'],0],['mai',['salad','berry'],.6],['bao',['green','kiwi','guava'],1.1]]};
 HK.checkOrder=(menu,order)=>order.length>0&&order.length<=cfg.rules.maxServings&&new Set(order).size<=cfg.rules.maxKinds&&order.every(k=>cfg.recipes[k]&&menu.includes(k));
 for(const l of [...cfg.levels,cfg.trial])for(const [,order]of l.queue)if(!HK.checkOrder(l.menu,order))throw Error(l.name+' 订单无效');
})();
