import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';

const root=path.resolve('dist');
const js=fs.readFileSync(path.join(root,'portal.js'),'utf8');
const searchCode=js.slice(js.indexOf('const stop='),js.indexOf('function element('));
const context=vm.createContext({document:{querySelector:()=>null}});
vm.runInContext(`${searchCode}\nglobalThis.testScore=score`,context);
const index=JSON.parse(fs.readFileSync(path.join(root,'search-index.json'),'utf8'));
const top=query=>[...index].map(item=>({url:item.url,score:context.testScore(item,query)})).sort((a,b)=>b.score-a.score)[0];
const cases=[
  ['еда','food/'],['еду','food/'],['питание','food/'],['покушать','food/'],['поесть','food/'],['хавчик','food/'],
  ['доставка еды','food/'],['продукты','food/'],['я хочу еду','food/'],['я хочу кушать','food/'],
  ['где поесть','food/'],['где купить еду','food/'],['заказать продукты','food/'],['заказать еду','food/'],
  ['Я хочу оформить симку','mobile/mobile/'],['Я хочу сделать карту','finance/money/'],
  ['Я хочу найти мечеть','culture/mosques/'],['Мне нужно записаться к врачу','health/health/'],
  ['Я хочу найти работу','career/'],['أريد أكل','food/'],['عايز أكل','food/'],
  ['بدي آكل','food/'],['وين ألقى مطعم','food/'],['أبغى شريحة','mobile/mobile/'],
  ['أريد بطاقة بنكية','finance/money/'],['وين المسجد','culture/mosques/'],
  ['بدي أروح للدكتور','health/health/'],['عايز شغل','career/']
];
for(const [query,prefix] of cases){const result=top(query);assert(result.score>0,`No result for ${query}`);assert(result.url.startsWith(prefix),`${query} -> ${result.url} (${result.score}), expected ${prefix}`)}
for(const [route,expectations] of Object.entries({
  'health/health':['href="tel:103"','href="tel:112"','class="ru-phrase"','class="article-support"','maps/?category='],
  'health/safety':['href="tel:102"','href="tel:112"'],
  'culture/mosques':['maps/?category=','class="article-support"'],
  'food/delivery':['maps/?category=','class="related"'],
  'emergency/emergency':['href="tel:112"']
})){const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');for(const fragment of expectations)assert(html.includes(fragment),`${route} missing ${fragment}`)}
for(const slug of ['arrival','documents','education','housing','career','finance','mobile','transport','food','shopping','daily','health','culture','emergency']){
  const file=path.join(root,'section-art',`${slug}.jpg`);
  assert(fs.statSync(file).size>10000,`${slug} illustration missing`);
  assert(fs.readFileSync(path.join(root,slug,'index.html'),'utf8').includes(`section-art/${slug}.jpg`),`${slug} image reference missing`);
}
const header=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(header.includes('class="emergency-nav" href="emergency/emergency/"'));
assert(header.includes('data-ru="Экстренная помощь" data-ar="الطوارئ"'));
assert(!header.includes('>112</a></nav>'));
assert(fs.readFileSync(path.join(root,'portal.css'),'utf8').includes('html[data-theme="light"] .portal-header .wordmark [lang="ar"]{color:var(--accent)}'));
assert(js.includes("const requestedCategory=new URLSearchParams(location.search).get('category')"));
const clickCode=js.match(/^document\.addEventListener\('click',async event=>.*\);$/m)?.[0];
assert(clickCode,'Copy handler missing');
let copied='',handler,shown;
const article={querySelector:()=>null};
const button={dataset:{phrase:'Мне нужно записаться к врачу'},closest:()=>article,parentElement:{after:node=>{shown=node}}};
const fakeDocument={addEventListener:(_type,fn)=>{handler=fn},createElement:()=>({setAttribute(){},textContent:''})};
vm.runInNewContext(clickCode,{document:fakeDocument,navigator:{clipboard:{writeText:async value=>{copied=value}}},language:'ar'});
await handler({target:{closest:()=>button}});
assert.equal(copied,'Мне нужно записаться к врачу');
assert.equal(shown.textContent,'تم نسخ العبارة');
for(const route of ['health/health','food/delivery','culture/mosques']){
  const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
  for(const href of [...html.matchAll(/href="(\.\.\/[^"#?]+\/)(?:\?[^\"]*)?"/g)].map(match=>match[1])){
    assert(fs.existsSync(path.resolve(root,route,href,'index.html')),`${route} broken internal link: ${href}`);
  }
}
console.log(`Passed ${cases.length} search queries, copied phrase interaction, article links and numbers, 14 illustrations, navigation and theme token.`);
