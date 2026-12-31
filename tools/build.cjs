// 将浏览器入口及全部画面、音频封装为可直接双击的 HTML。
const fs=require('node:fs');
const load=(dir,ext,prefix='')=>Object.fromEntries(fs.readdirSync(dir).filter(k=>k.endsWith(ext)).map(k=>[k.slice(0,-ext.length),prefix+fs.readFileSync(dir+'/'+k).toString('base64')]));
const art=load('assets','.webp','data:image/webp;base64,'),sound=load('sound','.wav');
// 背景图与其他图片一起内嵌，离线运行无需网络。
Object.assign(art,load('assets','.png','data:image/png;base64,'));
const html=fs.readFileSync('index.html','utf8').replace('<!-- packed -->',()=>'<script>globalThis.PACKED_ART='+JSON.stringify(art)+';globalThis.PACKED_SOUND='+JSON.stringify(sound)+'</script>').replace(/<script src="(src\/.+?\.js)"><\/script>/g,(_,f)=>'<script>\n'+fs.readFileSync(f,'utf8')+'\n</script>');
fs.writeFileSync('play.html',html);
