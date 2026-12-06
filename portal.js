const root=document.documentElement;
const store={get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
let language=location.pathname.startsWith('/ar/')?'ar':'ru';
let theme=store.get('guide-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
const pageRoot=new URL(document.querySelector('.wordmark').href);
const languageLink=document.querySelector('#portal-language');
const languageTarget=languageLink.href;
const legacy={visa:'arrival/visa/',documents:'documents/',education:'education/',money:'finance/money/',mobile:'mobile/',transport:'transport/',health:'health/',housing:'housing/',work:'career/work/',jobs:'career/jobs/',community:'education/community/',culture:'culture/',safety:'health/safety/',emergency:'emergency/',mosques:'culture/mosques/',support:'support/',regions:'regions/',faq:'faq/'};
if(location.pathname===pageRoot.pathname&&legacy[location.hash.slice(1)]){
  const target=new URL(legacy[location.hash.slice(1)],pageRoot);
  target.search=location.search;
  location.replace(target.href);
}
const missionHash = location.hash.match(/^#mission-[a-z]{2}$/);
if (missionHash) {
  const mission = document.querySelector('details' + missionHash[0]);
  if (mission) mission.open = true;
}
function updateLanguageLink(){
  const url=new URL(languageTarget,location.href);
  url.search=location.search;
  url.hash=location.hash;
  const searchInput=document.querySelector('#portal-query');
  if(searchInput){
    if(searchInput.value)url.searchParams.set('q',searchInput.value);
    else url.searchParams.delete('q');
  }
  languageLink.href=url.href;
}
function applyPreferences(){
  root.lang=language;root.dir=language==='ar'?'rtl':'ltr';root.dataset.theme=theme;
  document.querySelectorAll('[data-language]').forEach(node=>node.hidden=node.dataset.language!==language);
  document.querySelectorAll('[data-ru][data-ar]').forEach(node=>node.textContent=node.dataset[language]);
  languageLink.textContent=language==='ar'?'RU':'العربية';
  updateLanguageLink();
  languageLink.setAttribute('aria-label',language==='ar'?'تغيير اللغة':'Сменить язык');
  document.querySelector('#portal-theme').setAttribute('aria-label',language==='ar'?'تغيير المظهر':'Сменить тему');
  const input=document.querySelector('#portal-query');if(input)input.placeholder=language==='ar'?'الوثائق، السكن، الطعام الحلال…':'Документы, жильё, халяль…';
  const regionSearch=document.querySelector('#region-query');if(regionSearch)regionSearch.placeholder=language==='ar'?'موسكو، قازان، أوفا…':'Москва, Казань, Уфа…';
  const regionSelectSearch=document.querySelector('#portal-region-query');if(regionSelectSearch)regionSelectSearch.placeholder=language==='ar'?'موسكو، قازان…':'Москва, Казань…';
  const backToTop=document.querySelector('#back-to-top');if(backToTop){const label=language==='ar'?'العودة إلى أعلى الصفحة':'Наверх';backToTop.setAttribute('aria-label',label);backToTop.title=label}
  document.dispatchEvent(new Event('portal-language-change'));
}
languageLink.addEventListener('click',()=>{
  updateLanguageLink();
  store.set('guide-language',language==='ru'?'ar':'ru');
});
document.querySelector('#portal-theme').addEventListener('click',()=>{const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;if(animate){root.classList.add('theme-changing');void root.offsetWidth}theme=theme==='dark'?'light':'dark';store.set('guide-theme',theme);applyPreferences();if(animate)setTimeout(()=>root.classList.remove('theme-changing'),460)});
if(!store.get('guide-theme'))matchMedia('(prefers-color-scheme: dark)').addEventListener('change',event=>{theme=event.matches?'dark':'light';applyPreferences()});
function bindRegionCombobox(input,list,select,{emptyMessage='',restoreOnDismiss=false}={}){
  let active=-1,buttons=[];
  const optionLabel=option=>option?.value?(option.dataset[language]||option.textContent):'';
  const selectedLabel=()=>optionLabel(select.selectedOptions[0]);
  const clearActive=()=>{
    if(active>=0){
      buttons[active].classList.remove('is-active');
      buttons[active].setAttribute('aria-selected','false');
    }
    active=-1;
    input.removeAttribute('aria-activedescendant');
  };
  const close=()=>{
    clearActive();
    list.hidden=true;
    input.setAttribute('aria-expanded','false');
  };
  const dismiss=()=>{
    close();
    if(restoreOnDismiss)input.value=selectedLabel();
  };
  const show=()=>{
    clearActive();
    const query=input.value===selectedLabel()?'':normalize(input.value);
    const matches=[...select.options].filter(option=>{
      const {ru,ar,city,cityAr}=option.dataset;
      return option.value&&[ru||option.textContent,ar,city,cityAr].some(label=>label&&normalize(label).includes(query));
    });
    buttons=matches.map((option,index)=>{
      const button=document.createElement('button');
      button.type='button';
      button.id=`${list.id}-${index}`;
      button.tabIndex=-1;
      button.setAttribute('role','option');
      button.setAttribute('aria-selected','false');
      button.textContent=optionLabel(option);
      button.addEventListener('click',()=>{
        select.value=option.value;
        input.value=optionLabel(option);
        close();
        select.dispatchEvent(new Event('change'));
      });
      return button;
    });
    list.replaceChildren(...buttons);
    if(!buttons.length&&emptyMessage){
      const message=document.createElement('p');
      message.textContent=emptyMessage;
      list.append(message);
    }
    list.hidden=!buttons.length&&!emptyMessage;
    input.setAttribute('aria-expanded',String(!list.hidden));
  };
  input.addEventListener('input',show);
  input.addEventListener('focus',show);
  input.addEventListener('keydown',event=>{
    if(event.key==='Escape'||event.key==='Tab'){
      if(event.key==='Escape')event.preventDefault();
      dismiss();
      return;
    }
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      if(list.hidden)show();
      if(!buttons.length)return;
      event.preventDefault();
      const down=event.key==='ArrowDown';
      const next=active<0?(down?0:buttons.length-1):(active+(down?1:-1)+buttons.length)%buttons.length;
      clearActive();
      active=next;
      const button=buttons[active];
      button.classList.add('is-active');
      button.setAttribute('aria-selected','true');
      input.setAttribute('aria-activedescendant',button.id);
      button.scrollIntoView({block:'nearest'});
      return;
    }
    if(event.key==='Enter'&&!list.hidden&&buttons.length){
      event.preventDefault();
      buttons[active<0?0:active].click();
    }
  });
  document.addEventListener('click',event=>{
    if(!input.parentElement.contains(event.target))dismiss();
  });
  return close;
}
const region=document.querySelector('#portal-region');
if(region){
  const regionQuery=document.querySelector('#portal-region-query');
  const suggestions=document.querySelector('#portal-region-suggestions');
  const allOptions=[...region.options].filter(option=>option.value);
  if(regionQuery){
    bindRegionCombobox(regionQuery,suggestions,region,{emptyMessage:language==='ar'?'لم نعثر على منطقة. جرّب اسمًا آخر.':'Регион не найден. Попробуйте другое название.'});
  }
  const savedRegion=store.get('guide-region');
  if(savedRegion&&allOptions.some(option=>option.value===savedRegion)){region.value=savedRegion;regionQuery.value=region.selectedOptions[0].dataset[language]}
  region.addEventListener('change',()=>{store.set('guide-region',region.value);if(region.value)location.href=new URL(`regions/${encodeURIComponent(region.value)}/`,pageRoot).href});
}
const mapRegion=document.querySelector('#map-region'),mapCategory=document.querySelector('#map-category'),mapFrame=document.querySelector('#map-frame');
function mapQueryForRegion(selected,category){const city=selected.dataset.city,region=selected.dataset.regionRu;return `${city===region?city:`${city} ${region}`} ${category}`}
function showMapQuery(query) {
  const encoded = encodeURIComponent(query);
  const embedded = 'https://yandex.ru/map-widget/v1/?text=' + encoded;
  if (mapFrame.src !== embedded) {
    mapFrame.classList.add('is-loading');
    mapFrame.src = embedded;
  }
  mapFrame.title = language === 'ar' ? 'خريطة ياندكس التفاعلية' : 'Интерактивная карта Яндекса';
  document.querySelector('#map-fallback').href = 'https://yandex.ru/maps/?text=' + encoded;
}
const missionCode = new URLSearchParams(location.search).get('mission');
const missionPanel = mapFrame && /^[a-z]{2}$/.test(missionCode) && document.querySelector('#map-mission-' + missionCode);
if (mapFrame) mapFrame.addEventListener('load',()=>mapFrame.classList.remove('is-loading'));
if (missionPanel) {
  document.querySelector('#map-controls').hidden = true;
  document.querySelector('#map-region-hint').hidden = true;
  missionPanel.hidden = false;
  showMapQuery(missionPanel.dataset.address);
} else if(mapFrame){
  const mapCapital=document.querySelector('#map-capital-name');
  const mapRegionQuery=document.querySelector('#map-region-query');
  const requestedRegion=new URLSearchParams(location.search).get('region'),saved=store.get('guide-map-region')||store.get('guide-region');
  const regionId=requestedRegion||saved;
  const initialRegion=regionId==='sevastopol'?'crimea':regionId;
  if(initialRegion&&[...mapRegion.options].some(option=>option.value===initialRegion))mapRegion.value=initialRegion;
  const requestedCategory=new URLSearchParams(location.search).get('category');if(requestedCategory&&[...mapCategory.options].some(option=>option.value===requestedCategory))mapCategory.value=requestedCategory;
  const updateMap=()=>{
    const selected=mapRegion.selectedOptions[0],city=selected.dataset.city;
    const query=mapQueryForRegion(selected,mapCategory.value);
    showMapQuery(query);
    mapRegionQuery.value=language==='ar'?selected.dataset.ar:selected.dataset.ru;
    mapCapital.dataset.ru=city;mapCapital.dataset.ar=selected.dataset.cityAr;mapCapital.textContent=language==='ar'?selected.dataset.cityAr:city;
    store.set('guide-map-region',mapRegion.value);store.set('guide-region',mapRegion.value);
    const params=new URLSearchParams(location.search);
    params.set('region',mapRegion.value);
    params.delete('city');
    params.set('category',mapCategory.value);
    history.replaceState(null,'',`?${params}${location.hash}`);
    updateLanguageLink();
  };
  const closeRegionSearch=bindRegionCombobox(mapRegionQuery,document.querySelector('#map-region-suggestions'),mapRegion,{restoreOnDismiss:true});
  mapRegion.addEventListener('change',()=>{closeRegionSearch();updateMap()});
  mapCategory.addEventListener('change',updateMap);
  document.addEventListener('portal-language-change',()=>{mapRegionQuery.placeholder=language==='ar'?'اختر المنطقة':'Выберите регион';updateMap()});
  updateMap();
}
document.querySelectorAll('a[data-map-category]').forEach(link=>{const url=new URL(link.href,location.href),storedRegion=store.get('guide-map-region')||store.get('guide-region'),forcedRegion=link.dataset.mapRegion,region=forcedRegion||storedRegion;if(region)url.searchParams.set('region',region);url.searchParams.delete('city');url.searchParams.set('category',link.dataset.mapCategory);link.href=url.href});
const backToTop=document.querySelector('#back-to-top');
if(backToTop){
  const sync=()=>{const visible=scrollY>Math.max(280,innerHeight*.55);backToTop.classList.toggle('is-visible',visible);backToTop.setAttribute('aria-hidden',String(!visible));backToTop.tabIndex=visible?0:-1};
  let scrolling=false;addEventListener('scroll',()=>{if(scrolling)return;scrolling=true;requestAnimationFrame(()=>{sync();scrolling=false})},{passive:true});
  addEventListener('resize',sync);sync();
  backToTop.addEventListener('click',()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
}
document.querySelector('#copy-email')?.addEventListener('click',async()=>{const status=document.querySelector('#copy-status');try{await navigator.clipboard.writeText('info@dalilrussia.com');status.textContent=language==='ar'?'تم نسخ العنوان':'Адрес скопирован'}catch{status.textContent=language==='ar'?'حدّد العنوان وانسخه يدويًا':'Выделите адрес и скопируйте вручную'}});
const composeSupport = document.querySelector('#compose-support');
if (composeSupport) {
  composeSupport.disabled = false;
  composeSupport.addEventListener('click', () => {
    if (!confirm(document.querySelector('#support-warning').textContent.trim())) return;
    const report = new URLSearchParams(location.search).get('topic') === 'site-error';
    location.href = 'mailto:info@dalilrussia.com' + (report ? '?subject=' + encodeURIComponent('Dalil Russia - Ошибка на сайте') : '');
  });
}
document.addEventListener('click',async event=>{const button=event.target.closest('.copy-phrase');if(!button)return;const article=button.closest('.portal-article');const row=button.closest('.phrase-item');let status=row?.querySelector('.phrase-copy-status')||article?.querySelector('.phrase-copy-status');if(!status){status=document.createElement('span');status.className='phrase-copy-status';status.setAttribute('role','status');button.parentElement.after(status)}try{await navigator.clipboard.writeText(button.dataset.phrase);status.textContent=language==='ar'?'تم نسخ العبارة':'Фраза скопирована'}catch{status.textContent=language==='ar'?'تعذّر النسخ. حدّد العبارة وانسخها يدويًا.':'Не удалось скопировать. Выделите фразу вручную.'}});

const form=document.querySelector('#portal-search'),input=document.querySelector('#portal-query'),suggestions=document.querySelector('#portal-suggestions'),results=document.querySelector('#portal-results');
let index;
const stop=new Set('я мне хочу как где что для можно ли есть надо в на по это заказать заказ сделать найти нужно اريد ابغى عايز عاوز بدي وين فين كيف اين في من على هل انا الى عن عند لي طلب'.split(' '));
const synonyms=[
  [/(?:^|\s)(?:симк[\p{L}]*|симкарту|телефон[\p{L}]*|номер[\p{L}]*|شريح[\p{L}]*|سيم[\p{L}]*|خط\s+جوال)(?=\s|$)/u,['mobile']],
  [/(?:^|\s)(?:банк[\p{L}]*|карточк[\p{L}]*|карт[ыуе]|банкомат[\p{L}]*|بطاق[\p{L}]*|بنك[\p{L}]*|حساب\s+بنكي)(?=\s|$)/u,['money']],
  [/(?:^|\s)(?:ед[ауыеой]?|куша[\p{L}]*|покуш[\p{L}]*|поесть|хавчик[\p{L}]*|голод[\p{L}]*|питан[\p{L}]*|продукт[\p{L}]*|доставк[\p{L}]*|طعام[\p{L}]*|اكل[\p{L}]*|ماكل[\p{L}]*|مأكل[\p{L}]*|جوع[\p{L}]*|جعان[\p{L}]*|مطعم[\p{L}]*|بقال[\p{L}]*|سوبرماركت[\p{L}]*|توصيل[\p{L}]*|دليفري)(?=\s|$)/u,['delivery','halal','student-food']],
  [/(?:^|\s)(?:халяль[\p{L}]*|halal|حلال[\p{L}]*)(?=\s|$)/u,['halal','delivery']],
  [/(?:^|\s)(?:заработ[\p{L}]*|подработ[\p{L}]*|ваканси[\p{L}]*|работ[\p{L}]*|وظيف[\p{L}]*|شغل[\p{L}]*|عمل[\p{L}]*)(?=\s|$)/u,['work','jobs']],
  [/(?:^|\s)(?:мечет[\p{L}]*|помолит[\p{L}]*|молитв[\p{L}]*|مسجد[\p{L}]*|جامع[\p{L}]*|صلاه[\p{L}]*)(?=\s|$)/u,['mosques','culture']],
  [/(?:^|\s)(?:паспорт[\p{L}]*|регистрац[\p{L}]*|документ[\p{L}]*|ورق[\p{L}]*|اوراق[\p{L}]*|مستمسك[\p{L}]*|وثيق[\p{L}]*|اقام[\p{L}]*)(?=\s|$)/u,['documents']],
  [/(?:^|\s)(?:такси[\p{L}]*|taxi|سياره\s+اجره)(?=\s|$)/u,['taxi','transport']],
  [/(?:^|\s)(?:самокат[\p{L}]*|سكوتر[\p{L}]*)(?=\s|$)/u,['scooters']],
  [/(?:^|\s)(?:боле[\p{L}]*|врач[\p{L}]*|больниц[\p{L}]*|клини[\p{L}]*|записа[\p{L}]*|доктор[\p{L}]*|مرض[\p{L}]*|طبيب[\p{L}]*|دكتور[\p{L}]*|مستشف[\p{L}]*|عياد[\p{L}]*)(?=\s|$)/u,['health']],
  [/(?:^|\s)(?:жить|жиль[\p{L}]*|квартир[\p{L}]*|общежит[\p{L}]*|سكن[\p{L}]*|شق[\p{L}]*|ايجار[\p{L}]*)(?=\s|$)/u,['housing']],
  [/(?:^|\s)(?:виз[\p{L}]*|въезд[\p{L}]*|تاشير[\p{L}]*|فيزا[\p{L}]*|دخول[\p{L}]*)(?=\s|$)/u,['visa']]
];
function normalize(value){
  return String(value).normalize('NFKC').toLowerCase()
    .replace(/[\p{M}\u0640]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي')
    .replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ё/g,'е')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
const regionSearch=document.querySelector('#region-query');
if(regionSearch){const cards=[...document.querySelectorAll('.region-grid .portal-card')],empty=document.querySelector('#region-empty');regionSearch.addEventListener('input',()=>{const q=normalize(regionSearch.value);let visible=0;for(const card of cards){card.hidden=!!q&&!normalize(card.dataset.search).includes(q);if(!card.hidden)visible++}empty.hidden=visible>0})}
function tokens(value){return normalize(value).split(/\s+/).filter(word=>word.length>1&&!stop.has(word))}
function near(a,b){if(Math.abs(a.length-b.length)>1||Math.min(a.length,b.length)<4)return false;let edits=0,i=0,j=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edits>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return edits+Number(i<a.length||j<b.length)<=1}
function validSearchEntry(item) {
  const strings = value => Array.isArray(value) && value.every(text => typeof text === 'string');
  if (!item || !['url','title','titleAr','description','descriptionAr','text','textAr'].every(key => typeof item[key] === 'string')
      || !strings(item.keys) || !strings(item.category) || item.category.length < 2) return false;
  if (!item.url.trim() || new URL(item.url, pageRoot).origin !== pageRoot.origin) return false;
  return item.missions === undefined || (Array.isArray(item.missions) && item.missions.every(mission =>
    Array.isArray(mission) && typeof mission[0] === 'string' && strings(mission[1])));
}
function searchContext(query) {
  const normalized = normalize(query);
  const variants = normalized + ' ' + normalized.split(' ').map(word =>
    /^[\u0621-\u064a]/u.test(word) ? word.replace(/^(?:و|ب)?لل/u, '').replace(/^(?:و|ب|ل)?ال/u, '').replace(/^(?:و|ب|ل)(?=.{3,})/u, '') : word
  ).join(' ');
  const consular = /(?:^| )(?:посольств\p{L}*|консуль(?:ств|ск)\p{L}*|дипломатическ\p{L}* представительств\p{L}*|(?:ال)?(?:سفاره|سفارات|قنصليه|قنصليات|سفير)|(?:ال)?خدمات (?:ال)?قنصليه)(?= |$)/u.test(variants);
  const passport = /(?:^| )(?:(?:загран)?паспорт\p{L}*|(?:ال)?جواز\p{L}*)(?= |$)/u.test(variants);
  const incident = /(?:^| )(?:потер\p{L}*|утер\p{L}*|утрат\p{L}*|укра\p{L}*|краж\p{L}*|восстанов\p{L}*|замен\p{L}*|(?:ال)?(?:ضاع|ضياع|فقد\p{L}*|مفقود\p{L}*|سرق\p{L}*|مسروق\p{L}*|تجديد))(?= |$)/u.test(variants);
  const travelDocument = /(?:^| )(?:свидетельств\p{L}* на возвращени\p{L}*|временн\p{L}* проездн\p{L}* документ\p{L}*|(?:ال)?وثيقه (?:ال)?سفر)(?= |$)/u.test(variants);
  const banking = /(?:^| )(?:открыти\p{L}* счет\p{L}*|денежн\p{L}* перевод\p{L}*|перевод\p{L}* денег|تحويل الاموال)(?= |$)/u.test(normalized);
  const topics = new Set(synonyms.filter(([pattern]) => pattern.test(variants)).flatMap(([, ids]) => ids));
  if (banking) topics.add('money');
  const help = (passport && incident) || travelDocument || (consular && !topics.has('money') && !topics.has('visa'));
  return { normalized, original: query, words: tokens(normalized), topics, consular: help };
}
function consularMission(missions, { normalized, original }) {
  // عمّان (Amman) and عُمان (Oman) collapse to the same spelling without marks.
  const amman = /ع[\u064B-\u065F]*م[\u064B-\u0652]*\u0651[\u064B-\u065F]*ان/u.test(original.normalize('NFC'));
  const ambiguousLocation = /(?:^| )في عمان(?= |$)/u.test(normalized) && !/عُمان/u.test(original);
  const words = normalized.split(' ');
  let best;
  for (const [code, aliases] of missions || []) {
    for (const alias of aliases) {
      const phrase = normalize(alias);
      if (code === 'om' && (amman || ambiguousLocation) && phrase === 'عمان') continue;
      const parts = phrase.split(' ');
      const index = words.findIndex((word, i) => (word === parts[0] || word === 'ال' + parts[0])
        && parts.slice(1).every((part, j) => part === words[i + j + 1]));
      if (index >= 0 && (!best || index < best.index || (index === best.index && parts.length > best.length))) {
        best = { code, index, length: parts.length };
      }
    }
  }
  return best?.code;
}
function score(item, query, context = searchContext(query)) {
  const { words, normalized, topics, consular } = context;
  const title = tokens(item.title + ' ' + item.titleAr), keys = tokens(item.keys.join(' '));
  const body = tokens(item.text + ' ' + item.textAr), category = tokens(item.category.join(' '));
  let points = topics.has(item.url.split('/').at(-2)) ? 18 : 0;
  if (consular) {
    if (item.missions || item.url === 'documents/embassies/') points += 40 + (consularMission(item.missions, context) ? 16 : 0);
    if (words.length > 1 && [item.title, item.titleAr, ...item.keys].some(text =>
      (' ' + normalize(text) + ' ').includes(' ' + normalized + ' '))) points += 8;
  }
  for (const word of words) {
    const match = list => list.some(value => value === word || value.startsWith(word) || (word.startsWith(value) && value.length > 3));
    if (match(title)) points += 10;
    else if (match(keys)) points += 7;
    else if (match(category)) points += 3;
    else if (match(body)) points += 1;
    else if ([...title, ...keys].some(value => near(value, word))) points += 2;
  }
  return points;
}
function element(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node}
function showMatches(query,target,max=8){if(!target)return;target.replaceChildren();if(!query.trim()){target.hidden=true;return}const context=searchContext(query);const ranked=index.map((item,position)=>({item,position,points:score(item,query,context)})).filter(entry=>entry.points>0).sort((a,b)=>b.points-a.points||a.position-b.position);const minimum=ranked[0]?.points>=5?3:1;const found=ranked.filter(entry=>entry.points>=minimum).slice(0,max);if(!found.length){target.append(element('p',language==='ar'?'لم يتم العثور على نتائج. جرّب كلمات أخرى أو تصفّح الأقسام.':'Ничего не найдено. Попробуйте другие слова или выберите раздел.'));target.hidden=false;return}for(const {item} of found){const link=element('a',undefined,'search-result');const url=new URL(item.url,pageRoot);const mission=context.consular&&consularMission(item.missions,context);if(mission)url.hash='mission-'+mission;link.href=url.href;link.append(element('strong',language==='ar'?item.titleAr:item.title));link.append(element('small',language==='ar'?item.category[1]:item.category[0]));link.append(element('span',language==='ar'?item.descriptionAr:item.description));target.append(link)}target.hidden=false}
if(form&&input){
  const initialQuery=new URLSearchParams(location.search).get('q');
  if(initialQuery!==null)input.value=initialQuery;
  let state = 'idle';
  let suggestionsOpen = Boolean(input.value.trim());
  const indexUrl=form.dataset.searchIndexUrl;
  function render(target, max) {
    if (!target) return;
    if (!input.value.trim() || (target === suggestions && !suggestionsOpen)) {
      target.hidden = true;
      return;
    }
    if (state === 'ready') {
      showMatches(input.value, target, max);
      return;
    }
    const ar = language === 'ar';
    const message = state === 'error'
      ? (ar ? 'تعذّر تحميل البحث' : 'Не удалось загрузить поиск')
      : (ar ? 'جارٍ تحميل البحث…' : 'Загрузка поиска…');
    const status = element('p', message);
    status.setAttribute('role', 'status');
    target.replaceChildren(status);
    if (state === 'error') {
      const retry = element('button', ar ? 'إعادة المحاولة' : 'Повторить попытку');
      retry.type = 'button';
      retry.addEventListener('click', () => {
        input.focus();
        loadIndex();
      });
      target.append(retry);
    }
    target.hidden = false;
  }
  function renderQuery() {
    render(results, 25);
    render(suggestions, 5);
  }
  async function loadIndex() {
    if (state !== 'idle' && state !== 'error') return;
    state = 'loading';
    renderQuery();
    try {
      const response = await fetch(indexUrl || '/search-index.json', indexUrl ? undefined : {cache:'no-cache'});
      if (!response.ok) throw Error(response.status);
      const data = await response.json();
      if (!Array.isArray(data) || !data.every(validSearchEntry)) throw Error('Invalid search index');
      index = data;
      state = 'ready';
    } catch {
      state = 'error';
    }
    renderQuery();
  }
  loadIndex();
  if (suggestions) {
    const dismiss = () => {
      suggestionsOpen = false;
      suggestions.hidden = true;
    };
    form.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        if (suggestions.contains(document.activeElement)) input.focus();
        dismiss();
      }
    });
    form.addEventListener('focusout', event => { if (!form.contains(event.relatedTarget)) dismiss(); });
    document.addEventListener('pointerdown', event => { if (!form.contains(event.target)) dismiss(); });
    input.addEventListener('focus', () => { suggestionsOpen = true; render(suggestions, 5); });
  }
  input.addEventListener('input',()=>{
    suggestionsOpen = true;
    render(suggestions, 5);
    if (results && state !== 'ready') render(results, 25);
    updateLanguageLink();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const q=input.value.trim();
    if(!q)return;
    if(results){
      input.value=q;
      render(results,25);
      const params=new URLSearchParams(location.search);
      params.set('q',q);
      history.replaceState(null,'',`?${params}${location.hash}`);
      updateLanguageLink();
    }else location.href=new URL(`search/?q=${encodeURIComponent(q)}`,pageRoot).href;
  });
  document.addEventListener('portal-language-change',()=>{if(input.value)renderQuery()});
}
applyPreferences();
