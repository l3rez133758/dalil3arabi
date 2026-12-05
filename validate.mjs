import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { checkInternalAnchors } from './site-html.mjs';
import { legacyArticlePage, legacyArticleRoutes, referencesLegacyRuntime, validateLegacyDist } from './portal-compat.mjs';

const root=path.resolve(process.env.PORTAL_OUTPUT_ROOT || '.');
const siteUrl='https://dalilrussia.com';
const files=[];
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(dir===root&&entry.name==='dist')continue;const name=path.join(dir,entry.name);if(entry.isDirectory())walk(name);else if(entry.name.endsWith('.html'))files.push(name)}}
walk(root);
const anchors = checkInternalAnchors(root, files, siteUrl);
const errors = [...anchors.errors];
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
const listed=new Set([...sitemap.matchAll(/<loc>https:\/\/dalilrussia\.com\/([^<]*)<\/loc>/g)].map(match=>match[1]));
const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');
if(!robots.includes('Sitemap: https://dalilrussia.com/sitemap.xml')||/Disallow:\s*\//i.test(robots))errors.push('robots.txt blocks or omits the sitemap');
if(listed.size!==[...sitemap.matchAll(/<loc>/g)].length||listed.has('search/')||listed.has('ar/search/'))errors.push('Sitemap includes duplicate or search URLs');
for (const [,route,entry] of sitemap.matchAll(/<url><loc>https:\/\/dalilrussia\.com\/([^<]*)<\/loc>([\s\S]*?)<\/url>/g)) {
  const ru=route.startsWith('ar/')?route.slice(3):route;
  const ar=`ar/${ru}`;
  if (!fs.existsSync(path.join(root,route,'index.html'))) errors.push(`Sitemap target missing: /${route}`);
  for (const [language,alternate] of [['ru',ru],['ar',ar],['x-default',ru]]) {
    if (!listed.has(alternate)||!entry.includes(`hreflang="${language}" href="https://dalilrussia.com/${alternate}"`)) {
      errors.push(`Sitemap alternate missing or incorrect: /${route} (${language})`);
    }
  }
}
const seoTitles=new Set(),seoDescriptions=new Set();
for(const [route,target] of legacyArticleRoutes){
  const file=path.join(root,route,'index.html');
  if(listed.has(route)||!listed.has(target.slice(1))||!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==legacyArticlePage(target,siteUrl)){
    errors.push(`/${route}: invalid compatibility redirect to ${target}`);
  }
}
errors.push(...validateLegacyDist(root,listed,siteUrl));
for(const file of files){
  if(['connecting-worlds.html','404.html'].includes(path.basename(file))||/^yandex_[a-f0-9]+\.html$/.test(path.basename(file)))continue;
  const html=fs.readFileSync(file,'utf8');
  const route=path.relative(root,path.dirname(file)).replaceAll(path.sep,'/');
  const canonical=html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if(referencesLegacyRuntime(html,new URL(`${siteUrl}/${route?route+'/':''}`)))errors.push(`${file}: references the obsolete dist/portal.js`);
  if(legacyArticleRoutes.has(`${route}/`))continue;
  if(/^(?:ar\/)?regions\/sevastopol$/.test(route)){
    const crimea=`/${route.startsWith('ar/')?'ar/':''}regions/crimea/`;
    if(listed.has(`${route}/`)||canonical!==`https://dalilrussia.com${crimea}`||!html.includes('content="noindex,follow"')||!html.includes(`http-equiv="refresh" content="0;url=${crimea}"`)||!html.includes(`href="${crimea}"`)||!fs.existsSync(path.join(root,crimea,'index.html')))errors.push(`${file}: invalid redirect to Crimea`);
    continue;
  }
  if(!listed.has(route===''?'':`${route}/`)&&!/<meta name="robots" content="noindex,follow">/.test(html)&&canonical===`https://dalilrussia.com/${route?`${route}/`:''}`)errors.push(`${file}: not listed in sitemap`);
  const language=route==='ar'||route.startsWith('ar/')?'ar':'ru';
  if(!html.includes(`<html lang="${language}"`)||!/<meta name="description"/.test(html)||!/<h1[ >]/.test(html))errors.push(`${file}: missing page metadata or H1`);
  const routeKey=route?`${route}/`:'';
  if(listed.has(routeKey)){
    const expected=`https://dalilrussia.com/${routeKey}`;
    const pair=language==='ar'?routeKey.slice(3):`ar/${routeKey}`;
    const ru=language==='ar'?`https://dalilrussia.com/${pair}`:expected;
    const ar=language==='ar'?expected:`https://dalilrussia.com/${pair}`;
    if(canonical!==expected||!html.includes(`hreflang="ru" href="${ru}"`)||!html.includes(`hreflang="ar" href="${ar}"`)||!html.includes(`hreflang="x-default" href="${ru}"`))errors.push(`${file}: canonical or reciprocal languages incorrect`);
    if(html.includes('name="robots" content="noindex'))errors.push(`${file}: indexable page marked noindex`);
    if(!html.includes(`dir="${language==='ar'?'rtl':'ltr'}"`))errors.push(`${file}: text direction incorrect`);
    const title=html.match(/<title>([^<]+)<\/title>/)?.[1],description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    if(!title||!description||seoTitles.has(title)||seoDescriptions.has(description))errors.push(`${file}: empty or duplicate title/description`);
    seoTitles.add(title);seoDescriptions.add(description);
    const schemaText=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    try{const schema=JSON.parse(schemaText);const page=(schema['@graph']||[schema])[0];if(page.url!==expected||page.inLanguage!==language)errors.push(`${file}: structured data URL/language mismatch`)}catch{errors.push(`${file}: invalid JSON-LD`)}
  }
  if(!html.includes('id="back-to-top"'))errors.push(`${file}: back-to-top control missing`);
  for(const [,ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(/^(?:https?:|mailto:|tel:|#|data:)/.test(ref))continue;
    const clean=ref.split(/[?#]/)[0];
    const target=clean.startsWith('/')?path.resolve(root,`.${clean}`):path.resolve(path.dirname(file),clean);
    if(!target.startsWith(root))errors.push(`${file}: escaped root ${ref}`);
    else if(!fs.existsSync(target))errors.push(`${file}: missing ${ref}`);
    else if(legacyArticleRoutes.has(`${path.relative(root,target).replaceAll(path.sep,'/').replace(/\/index\.html$/,'')}/`))errors.push(`${file}: link to article alias ${ref}`);
  }
  for(const [,attributes] of html.matchAll(/<a\b([^>]*)>/g)){
    if(/\bhref="https?:\/\//i.test(attributes)&&!/\bhref="https:\/\/dalilrussia\.com\//.test(attributes)&&!/\btarget="_blank"/.test(attributes))errors.push(`${file}: external link does not open a new tab`);
  }
}
const indexBytes=fs.readFileSync(path.join(root,'search-index.json'));
const index=JSON.parse(indexBytes.toString('utf8'));
const indexUrl=`/search-index.json?v=${createHash('sha256').update(indexBytes).digest('hex').slice(0,12)}`;
for(const route of ['', 'ar/', 'search/', 'ar/search/']){
  const form=fs.readFileSync(path.join(root,route,'index.html'),'utf8').match(/<form\b[^>]*\bid="portal-search"[^>]*>/)?.[0];
  if(!form?.includes(`data-search-index-url="${indexUrl}"`))errors.push(`/${route}: search index version does not match the generated JSON`);
}
for(const item of index){if(!fs.existsSync(path.join(root,item.url,'index.html')))errors.push(`Search target missing: ${item.url}`);if(legacyArticleRoutes.has(item.url))errors.push(`Search target points to article alias: ${item.url}`);if(!item.titleAr||!item.descriptionAr)errors.push(`Arabic text missing: ${item.url}`)}
for(const category of [...new Set(index.map(item=>item.url.split('/')[0]))].filter(category=>!['regions','faq','phrases'].includes(category))){
  const html=fs.readFileSync(path.join(root,category,'index.html'),'utf8');
  if(!/class="portal-topic\b/.test(html)||!html.includes('data-ar='))errors.push(`Category content missing: ${category}`);
}
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
if(!home.includes('hero-campus.jpg')||!home.includes('Россия × Арабский мир'))errors.push('Hero update missing');
const featured=[...home.matchAll(/<option value="([^"]+)" data-ru=/g)].map(match=>match[1]).slice(0,6);
if(featured.join(',')!=='moscow-city,tatarstan,petersburg,bashkortostan,chechnya,dagestan')errors.push(`Featured regions out of order: ${featured.join(',')}`);
const mapPage=fs.readFileSync(path.join(root,'maps','index.html'),'utf8');
if(!mapPage.includes('id="map-frame"')||!mapPage.includes('yandex.ru/map-widget/v1/')||!mapPage.includes('id="map-region-query"')||!mapPage.includes('id="map-capital-name"')||mapPage.includes('id="map-city-query"'))errors.push('Embedded map or region selector missing');
const regionContext=vm.createContext({window:{}});
for(const file of ['regions.js','region-directory.js']){
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),regionContext,{filename:file});
}
// Sevastopol is intentionally absent from the visible map selector.
const expectedMapRegions=regionContext.window.guideRegions.filter(region=>region.id!=='sevastopol');
for(const language of ['ru','ar']){
  const file=language==='ar'?'ar/maps/index.html':'maps/index.html';
  const html=fs.readFileSync(path.join(root,file),'utf8');
  const selector=html.match(/<select\b[^>]*\bid="map-region"[^>]*>([\s\S]*?)<\/select>/)?.[1]||'';
  const options=[...selector.matchAll(/<option\b([^>]*)>/g)].map(([,attributes])=>
    Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,name,value])=>[name,value]))
  );
  const byId=new Map(options.map(option=>[option.value,option]));
  if(options.length!==expectedMapRegions.length||byId.size!==options.length){
    errors.push(`${file}: unexpected or duplicate map regions`);
  }
  for(const region of expectedMapRegions){
    const option=byId.get(region.id);
    if(!option)errors.push(`${file}: map region missing: ${region.id}`);
    else if(!region.city?.[0]||!region.city?.[1]||option['data-city']!==region.city[0]||option['data-city-ar']!==region.city[1]){
      errors.push(`${file}: incorrect or missing capital translation: ${region.id}`);
    }
  }
  if(byId.has('sevastopol'))errors.push(`${file}: Sevastopol must not be a separate map option`);
}
const settlements=JSON.parse(fs.readFileSync(path.join(root,'settlements.json'),'utf8')).regions;
if(Object.keys(settlements).length!==89||settlements.moscow.filter(place=>place.kind==='city').length!==74)errors.push('Settlement coverage is incomplete');
for(const [region,places] of Object.entries(settlements)){
  if(!places.length||places.some(place=>!place.name))errors.push(`Missing places in ${region}`);
  const unique=new Set(places.map(place=>`${place.name.toLowerCase()}|${place.kind}`));
  if(unique.size!==places.length)errors.push(`Duplicate places in ${region}`);
}
for (const prefix of ['', 'ar/']) {
  const faqHtml = fs.readFileSync(path.join(root, prefix, 'faq/index.html'), 'utf8');
  if ([...faqHtml.matchAll(/<details>/g)].length !== 22 || !faqHtml.includes('health/#medical-exam')) errors.push(prefix + 'FAQ expansion is incomplete');
}
if(errors.length){console.error(errors.slice(0,40).join('\n'));console.error(`${errors.length} errors`);process.exit(1)}
console.log(`${files.length} pages, ${index.length} search entries, ${anchors.checked} internal anchor links, local links and assets verified`);
