const root=document.documentElement;
const store={get(key){try{return localStorage.getItem(key)}catch{return null}},set(key,value){try{localStorage.setItem(key,value)}catch{}}};
let language=location.pathname.startsWith('/ar/')?'ar':'ru';
let theme=store.get('guide-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
const pageRoot=new URL(document.querySelector('.wordmark').href);
const assetQuery=new URL(document.currentScript.src).search;
const legacy={visa:'arrival/visa/',documents:'documents/documents/',education:'education/education/',money:'finance/money/',mobile:'mobile/mobile/',transport:'transport/transport/',health:'health/health/',housing:'housing/housing/',work:'career/work/',jobs:'career/jobs/',community:'education/community/',culture:'culture/culture/',safety:'health/safety/',emergency:'emergency/emergency/',mosques:'culture/mosques/',support:'support/',regions:'regions/',faq:'faq/'};
if(location.pathname===pageRoot.pathname&&legacy[location.hash.slice(1)])location.replace(new URL(legacy[location.hash.slice(1)],pageRoot).href);
function applyPreferences(){
  root.lang=language;root.dir=language==='ar'?'rtl':'ltr';root.dataset.theme=theme;
  document.querySelectorAll('[data-language]').forEach(node=>node.hidden=node.dataset.language!==language);
  document.querySelectorAll('[data-ru][data-ar]').forEach(node=>node.textContent=node.dataset[language]);
  document.querySelector('#portal-language').textContent=language==='ar'?'RU':'العربية';
  document.querySelector('#portal-language').href=language==='ar'?location.pathname.replace(/^\/ar\//,'/')+location.search:`/ar${location.pathname}${location.search}`;
  document.querySelector('#portal-language').setAttribute('aria-label',language==='ar'?'تغيير اللغة':'Сменить язык');
  document.querySelector('#portal-theme').setAttribute('aria-label',language==='ar'?'تغيير المظهر':'Сменить тему');
  const input=document.querySelector('#portal-query');if(input)input.placeholder=language==='ar'?'الوثائق، السكن، الطعام الحلال…':'Документы, жильё, халяль…';
  const regionSearch=document.querySelector('#region-query');if(regionSearch)regionSearch.placeholder=language==='ar'?'موسكو، قازان، أوفا…':'Москва, Казань, Уфа…';
  const regionSelectSearch=document.querySelector('#portal-region-query');if(regionSelectSearch)regionSelectSearch.placeholder=language==='ar'?'موسكو، قازان…':'Москва, Казань…';
  const backToTop=document.querySelector('#back-to-top');if(backToTop){const label=language==='ar'?'العودة إلى أعلى الصفحة':'Наверх';backToTop.setAttribute('aria-label',label);backToTop.title=label}
  document.dispatchEvent(new Event('portal-language-change'));
}
document.querySelector('#portal-language').addEventListener('click',()=>store.set('guide-language',language==='ru'?'ar':'ru'));
document.querySelector('#portal-theme').addEventListener('click',()=>{const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;if(animate){root.classList.add('theme-changing');void root.offsetWidth}theme=theme==='dark'?'light':'dark';store.set('guide-theme',theme);applyPreferences();if(animate)setTimeout(()=>root.classList.remove('theme-changing'),460)});
if(!store.get('guide-theme'))matchMedia('(prefers-color-scheme: dark)').addEventListener('change',event=>{theme=event.matches?'dark':'light';applyPreferences()});
const region=document.querySelector('#portal-region');
if(region){
  const regionQuery=document.querySelector('#portal-region-query');
  const suggestions=document.querySelector('#portal-region-suggestions');
  const allOptions=[...region.options].filter(option=>option.value);
  const openRegion=option=>{region.value=option.value;regionQuery.value=option.dataset[language];region.dispatchEvent(new Event('change'))};
  if(regionQuery){
    let active=-1;
    const close=()=>{suggestions.hidden=true;regionQuery.setAttribute('aria-expanded','false');regionQuery.removeAttribute('aria-activedescendant');active=-1};
    const setActive=index=>{const buttons=[...suggestions.querySelectorAll('button')];if(!buttons.length)return;active=(index+buttons.length)%buttons.length;buttons.forEach((button,i)=>button.classList.toggle('is-active',i===active));regionQuery.setAttribute('aria-activedescendant',buttons[active].id);buttons[active].scrollIntoView({block:'nearest'})};
    const show=()=>{
      const selectedLabel=region.selectedOptions[0]?.dataset[language];
      const query=(regionQuery.value===selectedLabel?'':regionQuery.value.trim()).toLocaleLowerCase();
      const found=allOptions.filter(option=>`${option.dataset.ru} ${option.dataset.ar}`.toLocaleLowerCase().includes(query));
      suggestions.replaceChildren(...found.map((option,i)=>{const button=document.createElement('button');button.type='button';button.id=`region-suggestion-${i}`;button.setAttribute('role','option');button.textContent=option.dataset[language];button.addEventListener('click',()=>openRegion(option));return button}));
      if(!found.length){const message=document.createElement('p');message.textContent=language==='ar'?'لم نعثر على منطقة. جرّب اسمًا آخر.':'Регион не найден. Попробуйте другое название.';suggestions.append(message)}
      suggestions.hidden=false;regionQuery.setAttribute('aria-expanded','true');active=-1;regionQuery.removeAttribute('aria-activedescendant');
    };
    regionQuery.addEventListener('focus',show);
    regionQuery.addEventListener('input',show);
    regionQuery.addEventListener('keydown',event=>{if(event.key==='Escape'){close();return}if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();if(suggestions.hidden)show();setActive(active+(event.key==='ArrowDown'?1:-1));return}if(event.key==='Enter'&&!suggestions.hidden){const buttons=[...suggestions.querySelectorAll('button')];if(buttons.length){event.preventDefault();buttons[active<0?0:active].click()}}});
    document.addEventListener('click',event=>{if(!event.target.closest('.region-combobox'))close()});
    document.addEventListener('portal-language-change',()=>{if(!suggestions.hidden)show()});
  }
  const savedRegion=store.get('guide-region');
  if(savedRegion&&allOptions.some(option=>option.value===savedRegion)){region.value=savedRegion;regionQuery.value=region.selectedOptions[0].dataset[language]}
  region.addEventListener('change',()=>{store.set('guide-region',region.value);if(region.value)location.href=new URL(`regions/${encodeURIComponent(region.value)}/`,pageRoot).href});
}
const mapRegion=document.querySelector('#map-region'),mapCategory=document.querySelector('#map-category'),mapFrame=document.querySelector('#map-frame');
function mapQueryForRegion(selected,category){const city=selected.dataset.city,region=selected.dataset.regionRu;return `${city===region?city:`${city} ${region}`} ${category}`}
if(mapFrame){
  const mapFallback=document.querySelector('#map-fallback'),mapCapital=document.querySelector('#map-capital-name');
  const mapRegionQuery=document.querySelector('#map-region-query');
  const requestedRegion=new URLSearchParams(location.search).get('region'),saved=store.get('guide-map-region')||store.get('guide-region');
  const regionId=requestedRegion||saved;
  const initialRegion=regionId==='sevastopol'?'crimea':regionId;
  if(initialRegion&&[...mapRegion.options].some(option=>option.value===initialRegion))mapRegion.value=initialRegion;
  const requestedCategory=new URLSearchParams(location.search).get('category');if(requestedCategory&&[...mapCategory.options].some(option=>option.value===requestedCategory))mapCategory.value=requestedCategory;
  const updateMap=()=>{
    const selected=mapRegion.selectedOptions[0],city=selected.dataset.city;
    const query=mapQueryForRegion(selected,mapCategory.value);
    const embedded=`https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(query)}`;
    if(mapFrame.src!==embedded){mapFrame.classList.add('is-loading');mapFrame.src=embedded}
    mapFrame.title=language==='ar'?'خريطة ياندكس التفاعلية':'Интерактивная карта Яндекса';
    mapRegionQuery.value=language==='ar'?selected.dataset.ar:selected.dataset.ru;
    mapCapital.dataset.ru=city;mapCapital.dataset.ar=selected.dataset.cityAr;mapCapital.textContent=language==='ar'?selected.dataset.cityAr:city;
    mapFallback.href=`https://yandex.ru/maps/?text=${encodeURIComponent(query)}`;
    store.set('guide-map-region',mapRegion.value);store.set('guide-region',mapRegion.value);
    const params=new URLSearchParams(location.search);params.set('region',mapRegion.value);params.delete('city');params.set('category',mapCategory.value);history.replaceState(null,'',`?${params}`);
  };
  const searchable=(input,list,select)=>{
    let active=-1,buttons=[];
    const optionLabel=option=>option?.dataset[language]||option?.textContent||'';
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
    const show=()=>{
      clearActive();
      const selectedLabel=optionLabel(select.selectedOptions[0]);
      const query=(input.value===selectedLabel?'':input.value.trim()).toLocaleLowerCase();
      const matches=[...select.options].filter(option=>option.value&&`${option.dataset.ru||option.textContent} ${option.dataset.ar||''} ${option.dataset.city||''} ${option.dataset.cityAr||''}`.toLocaleLowerCase().includes(query));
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
          select.dispatchEvent(new Event('change'));
        });
        return button;
      });
      list.replaceChildren(...buttons);
      list.hidden=!buttons.length;
      input.setAttribute('aria-expanded',String(!list.hidden));
    };
    input.addEventListener('input',show);input.addEventListener('focus',show);
    input.addEventListener('keydown',event=>{
      if(event.key==='Escape'||event.key==='Tab'){
        if(event.key==='Escape')event.preventDefault();
        close();
        input.value=optionLabel(select.selectedOptions[0]);
        return;
      }
      if(event.key==='ArrowDown'||event.key==='ArrowUp'){
        if(list.hidden)show();
        if(!buttons.length)return;
        event.preventDefault();
        const step=event.key==='ArrowDown'?1:-1;
        const next=active===-1?(step===1?0:buttons.length-1):(active+step+buttons.length)%buttons.length;
        clearActive();
        active=next;
        const button=buttons[active];
        button.classList.add('is-active');
        button.setAttribute('aria-selected','true');
        input.setAttribute('aria-activedescendant',button.id);
        button.scrollIntoView({block:'nearest'});
      }
      if(event.key==='Enter'&&!list.hidden){
        const button=buttons[active<0?0:active];
        if(!button)return;
        event.preventDefault();
        button.click();
      }
    });
    document.addEventListener('click',event=>{if(!input.parentElement.contains(event.target)){close();updateMap()}});
    return close;
  };
  const closeRegionSearch=searchable(mapRegionQuery,document.querySelector('#map-region-suggestions'),mapRegion);
  mapFrame.addEventListener('load',()=>mapFrame.classList.remove('is-loading'));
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
document.addEventListener('click',async event=>{const button=event.target.closest('.copy-phrase');if(!button)return;const article=button.closest('.portal-article');const row=button.closest('.phrase-item');let status=row?.querySelector('.phrase-copy-status')||article?.querySelector('.phrase-copy-status');if(!status){status=document.createElement('span');status.className='phrase-copy-status';status.setAttribute('role','status');button.parentElement.after(status)}try{await navigator.clipboard.writeText(button.dataset.phrase);status.textContent=language==='ar'?'تم نسخ العبارة':'Фраза скопирована'}catch{status.textContent=language==='ar'?'تعذّر النسخ. حدّد العبارة وانسخها يدويًا.':'Не удалось скопировать. Выделите фразу вручную.'}});

const form=document.querySelector('#portal-search'),input=document.querySelector('#portal-query'),suggestions=document.querySelector('#portal-suggestions'),results=document.querySelector('#portal-results');
let index=[];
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
function normalize(value){return String(value).toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/[أإآٱ]/g,'ا').replace(/[ىي]/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
const regionSearch=document.querySelector('#region-query');
if(regionSearch){const cards=[...document.querySelectorAll('.region-grid .portal-card')],empty=document.querySelector('#region-empty');regionSearch.addEventListener('input',()=>{const q=normalize(regionSearch.value);let visible=0;for(const card of cards){card.hidden=!!q&&!normalize(card.dataset.search).includes(q);if(!card.hidden)visible++}empty.hidden=visible>0})}
function tokens(value){return normalize(value).split(/\s+/).filter(word=>word.length>1&&!stop.has(word))}
function near(a,b){if(Math.abs(a.length-b.length)>1||Math.min(a.length,b.length)<4)return false;let edits=0,i=0,j=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edits>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return edits+Number(i<a.length||j<b.length)<=1}
function score(item,query){const words=tokens(query),title=tokens(item.title+' '+item.titleAr),keys=tokens(item.keys.join(' ')),body=tokens(item.text+' '+item.textAr),category=tokens(item.category.join(' '));const normalized=normalize(query);const variants=normalized+' '+normalized.split(' ').map(word=>/^[\u0621-\u064a]/u.test(word)?word.replace(/^(?:و|ب)?لل/u,'').replace(/^(?:و|ب|ل)?ال/u,'').replace(/^(?:و|ب|ل)(?=.{3,})/u,''):word).join(' ');const extra=synonyms.filter(([pattern])=>pattern.test(variants)).flatMap(([,ids])=>ids);let points=extra.includes(item.url.split('/').at(-2))?18:0;for(const word of words){const match=list=>list.some(value=>value===word||value.startsWith(word)||(word.startsWith(value)&&value.length>3));if(match(title))points+=10;else if(match(keys))points+=7;else if(match(category))points+=3;else if(match(body))points+=1;else if([...title,...keys].some(value=>near(value,word)))points+=2}return points}
function element(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node}
function showMatches(query,target,max=8){if(!target)return;target.replaceChildren();if(!query.trim()){target.hidden=true;return}const ranked=index.map(item=>({item,points:score(item,query)})).filter(entry=>entry.points>0).sort((a,b)=>b.points-a.points);const minimum=ranked[0]?.points>=5?3:1;const found=ranked.filter(entry=>entry.points>=minimum).slice(0,max);if(!found.length){target.append(element('p',language==='ar'?'لم نعثر على نتيجة. جرّب كلمات أخرى أو تصفّح الأقسام.':'Ничего не найдено. Попробуйте другие слова или выберите раздел.'));target.hidden=false;return}for(const {item} of found){const link=element('a',undefined,'search-result');link.href=new URL(item.url,pageRoot).href;link.append(element('strong',language==='ar'?item.titleAr:item.title));link.append(element('small',language==='ar'?item.category[1]:item.category[0]));link.append(element('span',language==='ar'?item.descriptionAr:item.description));target.append(link)}target.hidden=false}
if(form&&input){fetch(`/search-index.json${assetQuery}`).then(response=>{if(!response.ok)throw Error(response.status);return response.json()}).then(data=>{index=data;const q=new URLSearchParams(location.search).get('q');if(q)input.value=q;if(input.value){showMatches(input.value,results,25);showMatches(input.value,suggestions,5)}}).catch(()=>{if(results)results.textContent=language==='ar'?'تعذّر تحميل البحث. تصفّح الأقسام من الصفحة الرئيسية.':'Не удалось загрузить поиск. Выберите раздел на главной.'});input.addEventListener('input',()=>showMatches(input.value,suggestions,5));form.addEventListener('submit',event=>{event.preventDefault();const q=input.value.trim();if(!q)return;if(results){showMatches(q,results,25);history.replaceState(null,'',`?q=${encodeURIComponent(q)}`)}else location.href=new URL(`search/?q=${encodeURIComponent(q)}`,pageRoot).href});document.addEventListener('portal-language-change',()=>{if(input.value){showMatches(input.value,results,25);showMatches(input.value,suggestions,5)}})}
applyPreferences();
