// Adapt the supplied animation; retain its shaders, timeline, stars and morph.
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.env.PORTAL_OUTPUT_ROOT || '.');
const source=fs.readFileSync(process.argv[2],'utf8');
let html=source.replace(/<div class="site" id="site">[\s\S]*?<\/footer><\/div>/,'');
html=html.replace('Пропустить ↗','Пропустить / <span lang="ar" dir="rtl">تخطّي</span>');
html=html.replace('<style>','<style>\nhtml,body{overflow:hidden;height:100%}.intro{display:block!important}.intro.closing{clip-path:none!important;visibility:visible!important}.motion-choice{position:absolute;inset:35% 8% auto;text-align:center;z-index:6;color:#c4dbc7}.motion-choice button{padding:14px 22px;border:1px solid #a3c6ac;border-radius:30px;color:#f0f4ec;background:#123b2b;font:inherit}.motion-choice p{line-height:1.7}\n');
// Use local official artwork at its native aspect ratio, never an approximate emblem.
html=html.replace(/const flags=\[0,1\][\s\S]*?function flagMorph/,`const flags=[0,1].map(k=>{const bitmap=document.createElement('canvas');bitmap.width=720;bitmap.height=k?360:480;bitmap.sourceWidth=bitmap.width;bitmap.sourceHeight=bitmap.height;bitmap.complete=false;const g=bitmap.getContext('2d');if(!k){['#fff','#0039a6','#d52b1e'].forEach((color,row)=>{g.fillStyle=color;g.fillRect(0,row*160,720,160)});bitmap.complete=true}else{const image=new Image();image.onload=async()=>{try{if(image.decode)await image.decode()}catch{}g.clearRect(0,0,bitmap.width,bitmap.height);g.drawImage(image,0,0,bitmap.width,bitmap.height);bitmap.complete=true};image.src='intro-league.svg'}return bitmap});
function flagMorph`);
html=html.replace('fh=fw*2/3','fh=fw*(k?1/2:2/3)');
html=html.replace('ctx.drawImage(flags[k],u*720,0,720/N,480,a[0],top,dx+.65,ht);','if(!flags[k].complete)continue;ctx.drawImage(flags[k],u*flags[k].sourceWidth,0,flags[k].sourceWidth/N,flags[k].sourceHeight,a[0],top,dx+.65,ht);');
html=html.replace('N=100,sign=k?1:-1','N=mobile?56:100,sign=k?1:-1');
html=html.replace('Math.min(420,Math.max(240,Math.round(r*1.25)))','Math.min(w<650?160:260,Math.max(120,Math.round(r)))');
html=html.replace('1.5,1100/Math.max(w,h)','w<650?1:1.5,(w<650?800:1100)/Math.max(w,h)');
html=html.replace('function frame(now){if(!playing)return;','let lastFrame=0;function frame(now){if(!playing)return;if(now-lastFrame<(w<650||!ready?1000/30:1000/60)-1){raf=requestAnimationFrame(frame);return}lastFrame=now;');
html=html.replace("$('site').inert=false;if(document.activeElement===$('skip'))$('replay').focus();","parent.postMessage({type:'connecting-worlds-finished'},location.origin);");
html=html.replace("$('site').inert=true;",'');
html=html.replace("if(ready){gl.useProgram(program);","intro.dataset.phase=t<.15?'globe':t<.56?'stars':t<.80?'morph':'title';intro.dataset.renderer=ready?'webgl':'canvas';intro.dataset.elapsed=String(Math.round(now-start));if(ready){gl.useProgram(program);");
html=html.replace("$('replay').onclick=play;",'');
html=html.replace("init();if(!gl||intro.classList.contains('no-gl'))initCPU();resize();if(!REDUCED.matches)play();",`let waiting=true;const originalFinish=finish;finish=function(){if(waiting){waiting=false;playing=true}originalFinish()};$('skip').onclick=finish;
function launch(){waiting=false;document.querySelector('.motion-choice')?.remove();init();if(!gl||intro.classList.contains('no-gl'))initCPU();resize();const since=performance.now();function waitAssets(){if(!ready&&!cpuReady||!flags.every(flag=>flag.complete)){if(performance.now()-since>4000){playing=true;finish();return}requestAnimationFrame(waitAssets);return}parent.postMessage({type:'connecting-worlds-playing'},location.origin);play()}waitAssets()}
if(REDUCED.matches){const choice=document.createElement('div');choice.className='motion-choice';choice.innerHTML='<p>Включено уменьшение движения<br><span lang="ar" dir="rtl">تم تفعيل تقليل الحركة</span></p><button type="button">Смотреть анимацию / تشغيل الحركة</button>';intro.append(choice);choice.querySelector('button').onclick=launch;intro.classList.add('active');intro.setAttribute('aria-hidden','false');parent.postMessage({type:'connecting-worlds-choice'},location.origin)}else launch();
parent.postMessage({type:'connecting-worlds-ready'},location.origin);$('skip').focus();`);
const league=fs.readFileSync(path.join(root,'arab-league.svg'),'utf8').replace('height="600" width="900"','height="600" width="1200"');
fs.writeFileSync(path.join(root,'connecting-worlds.html'),html);
fs.writeFileSync(path.join(root,'intro-league.svg'),league);
