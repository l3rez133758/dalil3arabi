import fs from 'node:fs';
import path from 'node:path';

const root=fs.existsSync(path.resolve('dist','content.js'))?path.resolve('dist'):process.cwd();
const files=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const name=path.join(dir,entry.name);if(entry.isDirectory())walk(name);else if(entry.name.endsWith('.html'))files.push(name)}}
walk(root);
const errors=[];
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
const listed=new Set([...sitemap.matchAll(/<loc>https:\/\/l3rez133758\.github\.io\/dalil3arabi\/([^<]*)<\/loc>/g)].map(match=>match[1]));
for(const file of files){
  const html=fs.readFileSync(file,'utf8');
  const route=path.relative(root,path.dirname(file)).replaceAll(path.sep,'/');
  if(!listed.has(route===''?'':`${route}/`))errors.push(`${file}: not listed in sitemap`);
  if(!/<html lang="ru"/.test(html)||!/<meta name="description"/.test(html)||!/<h1[ >]/.test(html))errors.push(`${file}: missing page metadata or H1`);
  for(const [,ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(/^(?:https?:|mailto:|tel:|#|data:)/.test(ref))continue;
    const target=path.resolve(path.dirname(file),ref.split(/[?#]/)[0]);
    if(!target.startsWith(root))errors.push(`${file}: escaped root ${ref}`);
    else if(!fs.existsSync(target))errors.push(`${file}: missing ${ref}`);
  }
}
const index=JSON.parse(fs.readFileSync(path.join(root,'search-index.json'),'utf8'));
for(const item of index){if(!fs.existsSync(path.join(root,item.url,'index.html')))errors.push(`Search target missing: ${item.url}`);if(!item.titleAr||!item.descriptionAr)errors.push(`Arabic text missing: ${item.url}`)}
if(errors.length){console.error(errors.slice(0,40).join('\n'));console.error(`${errors.length} errors`);process.exit(1)}
console.log(`${files.length} pages, ${index.length} search entries, local links and assets verified`);

