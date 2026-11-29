// Adapt the supplied animation; retain its shaders, timeline, stars and morph.
import fs from 'node:fs';
const source=fs.readFileSync(process.argv[2],'utf8');
let html=source.replace(/<div class="site" id="site">[\s\S]*?<\/footer><\/div>/,'');
html=html.replace('Пропустить ↗','Пропустить / <span lang="ar" dir="rtl">تخطّي</span>');
html=html.replace('<style>','<style>\nhtml,body{overflow:hidden;height:100%}.intro{display:block!important}.intro.closing{clip-path:none!important;visibility:visible!important}.static-flags{display:none;position:absolute;inset:28% 8% auto;align-items:center;justify-content:center;gap:6%;z-index:4}.static-flags img{width:42%;max-width:320px;height:auto}.reduced .static-flags{display:flex}.reduced canvas{display:none}.reduced .lockup{opacity:1;transform:none}\n');
// Use local official artwork at its native aspect ratio, never an approximate emblem.
html=html.replace(/const flags=\[0,1\][\s\S]*?function flagMorph/,`const flags=['russia-flag.svg','intro-league.svg'].map(src=>{const image=new Image();image.src=src;return image});
function flagMorph`);
html=html.replace('fh=fw*2/3','fh=fw*(k?1/2:2/3)');
html=html.replace('ctx.drawImage(flags[k],u*720,0,720/N,480,a[0],top,dx+.65,ht);','if(!flags[k].complete||!flags[k].naturalWidth)continue;ctx.drawImage(flags[k],u*flags[k].naturalWidth,0,flags[k].naturalWidth/N,flags[k].naturalHeight,a[0],top,dx+.65,ht);');
html=html.replace('N=100,sign=k?1:-1','N=mobile?56:100,sign=k?1:-1');
html=html.replace('Math.min(420,Math.max(240,Math.round(r*1.25)))','Math.min(w<650?160:260,Math.max(120,Math.round(r)))');
html=html.replace('1.5,1100/Math.max(w,h)','w<650?1:1.5,(w<650?800:1100)/Math.max(w,h)');
html=html.replace('function frame(now){if(!playing)return;','let lastFrame=0;function frame(now){if(!playing)return;if(now-lastFrame<(w<650||!ready?1000/30:1000/60)-1){raf=requestAnimationFrame(frame);return}lastFrame=now;');
html=html.replace("$('site').inert=false;if(document.activeElement===$('skip'))$('replay').focus();","parent.postMessage({type:'connecting-worlds-finished'},location.origin);");
html=html.replace("$('site').inert=true;",'');
html=html.replace("$('replay').onclick=play;",'');
html=html.replace("init();if(!gl||intro.classList.contains('no-gl'))initCPU();resize();if(!REDUCED.matches)play();",`const staticFlags=document.createElement('div');staticFlags.className='static-flags';staticFlags.innerHTML='<img src="russia-flag.svg" alt="Россия / روسيا"><img src="intro-league.svg" alt="Лига арабских государств / جامعة الدول العربية">';intro.append(staticFlags);
function reduced(){cancelAnimationFrame(raf);intro.classList.add('reduced','active');intro.setAttribute('aria-hidden','false');playing=true;setTimeout(finish,1400)}
REDUCED.addEventListener('change',event=>{if(event.matches&&playing)reduced()});
if(REDUCED.matches){reduced()}else{init();if(!gl||intro.classList.contains('no-gl'))initCPU();resize();play()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
parent.postMessage({type:'connecting-worlds-ready'},location.origin);$('skip').focus();`);
fs.writeFileSync('dist/connecting-worlds.html',html);
let league=fs.readFileSync('dist/arab-league.svg','utf8').replace('height="600" width="900"','height="600" width="1200"');
fs.writeFileSync('dist/intro-league.svg',league);
