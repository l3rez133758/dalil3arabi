import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root=path.resolve('dist');
const context=vm.createContext({window:{}});
for(const file of ['regions.js','region-directory.js','regional-profiles.js','rent-prices.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
const regions=context.window.guideRegions,profiles=context.window.guideRegionalProfiles;
assert.equal(regions.length,89);
assert.equal(Object.keys(profiles).length,89);

const index=JSON.parse(fs.readFileSync(path.join(root,'search-index.json'),'utf8'));
const regionIndex=index.filter(item=>item.url.startsWith('regions/'));
assert.equal(regionIndex.length,89,'Every region must be searchable');

const maps=fs.readFileSync(path.join(root,'maps','index.html'),'utf8');
const mapValues=new Set([...maps.matchAll(/<option value="([^"]+)"/g)].map(match=>match[1]));
const requiredSections=['study','housing','transport','daily','help','budget','places'];
let priced=0,limitedUniversities=0,universities=0;
for(const region of regions){
  const profile=profiles[region.id];
  assert(profile,`Missing profile: ${region.id}`);
  assert(profile.verified,'Missing verification date');
  assert(profile.studentCities[0]&&profile.studentCities[1],`Missing localized cities: ${region.id}`);
  assert(profile.transport.includes('bus'),`Missing basic local transport: ${region.id}`);
  universities+=profile.universities.length;
  if(profile.universityLimitation)limitedUniversities++;
  for(const university of profile.universities){
    assert(university.name[0]&&university.name[1],`Incomplete university translation: ${region.id}`);
    assert(/^https:\/\//.test(university.url),`Invalid university URL: ${region.id}`);
  }
  const file=path.join(root,'regions',region.id,'index.html');
  const html=fs.readFileSync(file,'utf8');
  assert(html.length>25000,`Regional guide too short: ${region.id}`);
  for(const section of requiredSections)assert(html.includes(`<section id="${section}">`),`${region.id} missing ${section}`);
  assert(html.includes('href="tel:103"')&&html.includes('href="tel:112"'),`${region.id} missing emergency calls`);
  assert(html.includes(`maps/?region=${region.id}&category=`),`${region.id} missing contextual maps`);
  assert(html.includes('data-ar='),`${region.id} missing Arabic localization`);
  assert(html.includes('Проверено 29.11.2026')&&html.includes('تم التحقق في 29.11.2026'),`${region.id} missing verification date`);
  if(html.includes('Ориентиры по объявлениям за 2026 год'))priced++;
  for(const match of html.matchAll(/maps\/\?region=[^&"]+&category=([^"&]+)/g)){
    const query=decodeURIComponent(match[1]);
    assert(mapValues.has(query),`${region.id} uses unsupported map category: ${query}`);
  }
  for(const match of html.matchAll(/href="(\.\.\/\.\.\/[^"?#]+\/)(?:[?#][^"]*)?"/g)){
    assert(fs.existsSync(path.resolve(root,'regions',region.id,match[1],'index.html')),`${region.id} broken internal link: ${match[1]}`);
  }
}
assert(priced>=60,`Only ${priced} regions have market rent references`);
assert(universities>=80,`Only ${universities} verified university entries`);
assert(limitedUniversities>0,'Limitations must be explicit where university data is unavailable');

const css=fs.readFileSync(path.join(root,'portal.css'),'utf8');
assert(css.includes('@media(max-width:600px){.regional-guide'));
assert(css.includes('html[dir="rtl"] .regional-guide bdi'));
assert(css.includes('html[data-theme="light"]')&&css.includes('html[data-theme="dark"]'));
console.log(`Passed 89 regional pages: ${universities} university entries, ${priced} rent datasets, bilingual RTL, contextual maps, emergency links, search and mobile styles.`);
