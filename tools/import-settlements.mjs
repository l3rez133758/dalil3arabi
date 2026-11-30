// Rebuild settlements.json from the 2021 Rosstat census settlement table.
// Source: https://tochno.st/datasets/allsettlements (processed Rosstat data, 25.09.2026).
// Usage: node tools/import-settlements.mjs path/to/data_allsettlements_anon_156_v20260925.csv path/to/GAR-databases
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {DatabaseSync} from 'node:sqlite';

const source=process.argv[2];
if(!source)throw new Error('Pass the CSV path');
const root=path.resolve(import.meta.dirname,'..');
const directory=fs.readFileSync(path.join(root,'region-directory.js'),'utf8').match(/const regionDirectoryText = `([\s\S]*?)`;/)?.[1];
if(!directory)throw new Error('Regional directory not found');
const rows=directory.trim().split(/\r?\n/).map(line=>line.split('|'));
const normalize=value=>value.toLowerCase().replaceAll('ё','е').replace(/[—–-]/g,' ').replace(/\s+/g,' ').trim();
const byName=new Map(rows.map(([id,name])=>[normalize(name),id]));
const aliases={
  'кемеровская область':'kemerovo',
  'республика северная осетия алания':'north-ossetia',
  'ханты мансийский автономный округ югра':'khanty-mansi',
  'чувашская республика':'chuvashia',
  'республика крым':'crimea',
  'город москва':'moscow-city',
  'город санкт петербург':'petersburg',
  'город севастополь':'sevastopol'
};
for(const [name,id] of Object.entries(aliases))byName.set(name,id);
byName.set('москва','moscow-city');byName.set('санкт петербург','petersburg');byName.set('севастополь','sevastopol');
const result=Object.fromEntries(rows.map(([id])=>[id,[]]));
const unmatched=new Set();
function firstColumns(line,count=15){
  const values=[];let value='',quoted=false;
  for(let i=0;i<line.length&&values.length<count;i++){
    const char=line[i];
    if(char==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++}else quoted=!quoted}
    else if(char===';'&&!quoted){values.push(value);value=''}
    else value+=char;
  }
  return values;
}
const input=readline.createInterface({input:fs.createReadStream(source,{encoding:'utf8'}),crlfDelay:Infinity});
let header;
for await(const line of input){
  const values=firstColumns(line);
  if(!header){header=values;continue}
  const get=name=>values[header.indexOf(name)]||'';
  if(get('object_level')!=='Населенный пункт')continue;
  const regionName=get('region'),id=byName.get(normalize(regionName));
  if(!id){unmatched.add(regionName);continue}
  const raw=get('settlement'),city=/^г\.\s+|^город\s+/i.test(raw);
  const urban=['пгт','рп','гп'].includes(get('settlement_type_dadata'));
  const population=Number(get('population'))||0;
  if(!city&&!urban&&population<(id==='moscow'?5000:10000))continue;
  const name=raw.replace(/^г\.\s+|^город\s+/i,'').replace(/^(?:пос[её]лок городского типа|рабочий пос[её]лок|городской пос[её]лок|пос[её]лок|село|деревня|станица)\s+/i,'').trim();
  if(!name)continue;
  result[id].push({name,kind:city?'city':urban?'urban':'settlement',municipality:get('mun_upper'),population});
}
// Changes after the 2021 census; keep these explicit until the next structured release.
for(const [id,names] of Object.entries({
  leningrad:['Колтуши','Тельмана','Бугры','Новоселье'],
  chechnya:['Аххой-Мартан','Ойсхара','Серноводское','Наурская','Шелковская'],
  // Source: https://www.gov.spb.ru/gov/terr/reg_kurort/municipalnye-obrazovaniya/zakon-sankt-peterburga-ob-organizacii-mestnogo-samoupravleniya-v-sankt/
  petersburg:['Красное Село','Зеленогорск','Колпино','Кронштадт','Ломоносов','Павловск','Петергоф','Пушкин','Сестрорецк'],
  // Sources: https://dk.mos.ru/map/tnao/295/ and https://dk.mos.ru/map/tnao/286/
  'moscow-city':['Троицк','Щербинка']
}))for(const name of names){result[id]=result[id].filter(item=>normalize(item.name)!==normalize(name));result[id].push({name,kind:'city',municipality:''})}
// Official St Petersburg municipal settlements, useful for nearby campuses.
for(const name of ['Александровская','Белоостров','Комарово','Левашово','Лисий Нос','Металлострой','Молодёжное','Парголово','Петро-Славянка','Песочный','Понтонный','Репино','Сапёрный','Серово','Смолячково','Солнечное','Стрельна','Тярлево','Усть-Ижора','Ушково','Шушары'])result.petersburg.push({name,kind:'settlement',municipality:''});
for(const [id,,,capital] of rows){
  if(!result[id].some(item=>normalize(item.name)===normalize(capital)))result[id].unshift({name:capital,kind:'city',municipality:''});
}
// The census predates these four regional records. Use the 27.11.2026 GAR
// regional SQLite exports, which are derived from the FNS address register.
const garDirectory=process.argv[3];
if(garDirectory){
  for(const [code,id] of [[90,'zaporizhzhia'],[93,'donetsk'],[94,'luhansk'],[95,'kherson']]){
    const db=new DatabaseSync(path.join(garDirectory,`gar_${code}.db`),{readOnly:true});
    const places=db.prepare("select distinct e.name,e.type,e.level,p.name as municipality from elements e left join elements p on p.id=e.parent_id_adm where (e.level=5 and e.type='г.') or (e.level=6 and e.type in ('пгт.','рп.'))").all();
    db.close();
    result[id]=places.filter(place=>place.name).map(place=>({name:place.name,kind:place.type==='г.'?'city':'urban',municipality:place.municipality||''}));
    const capital=rows.find(row=>row[0]===id)[3];
    if(!result[id].some(place=>normalize(place.name)===normalize(capital)))result[id].unshift({name:capital,kind:'city',municipality:''});
  }
}
for(const [id,places] of Object.entries(result)){
  const unique=new Map();
  for(const place of places){
    const key=`${normalize(place.name)}|${place.kind}`;
    if(!unique.has(key)||(place.population||0)>(unique.get(key).population||0))unique.set(key,place);
  }
  const capital=normalize(rows.find(row=>row[0]===id)[3]);
  const rank=place=>normalize(place.name)===capital?0:place.kind==='city'?1:place.kind==='urban'?2:3;
  result[id]=[...unique.values()].sort((a,b)=>rank(a)-rank(b)||(b.population||0)-(a.population||0)||a.name.localeCompare(b.name,'ru'));
}
const cityCount=Object.values(result).flat().filter(item=>item.kind==='city').length;
if(result.moscow.filter(item=>item.kind==='city').length!==74)throw new Error('Moscow Oblast city count is not 74');
if(unmatched.size)throw new Error(`Unmatched regions: ${[...unmatched].join(', ')}`);
fs.writeFileSync(path.join(root,'settlements.json'),JSON.stringify({source:'https://tochno.st/datasets/allsettlements',garSource:garDirectory?'https://fias.pkzo.ru/ (FNS GAR regional exports, 27.11.2026)':null,census:'2021',processed:'2026-11-30',regions:result}));
console.log(`${Object.keys(result).length} regions, ${cityCount} cities, ${Object.values(result).flat().length} selectable places`);
