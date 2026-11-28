const { topics, faq, sources } = window.guideContent;
const regions = window.guideRegions;
const countries = window.guideVisaCountries;
const rent = window.guideRentPrices;
const byId = id => document.getElementById(id);
const input = byId('query');
const popup = byId('suggestions');
const regionField = byId('region');
const initial = new URLSearchParams(location.search);
let lang = initial.get('lang') === 'ar' ? 'ar' : 'ru';
let region = regions.some(item => item.id === initial.get('region')) ? initial.get('region') : 'all';
let submitted = initial.get('q')?.trim().slice(0, 150) || '';
let active = -1;
let matches = [];
let rentPlace = '';

const text = {
  ru: {
    skip: 'Перейти к содержанию', title: 'Жизнь и учёба в России',
    intro: 'Практический справочник для арабоязычных студентов по всей стране.',
    'nav-topics': 'Темы', 'nav-regions': 'Регионы', 'nav-faq': 'Вопросы', 'nav-support': 'Поддержка',
    'audience-label': 'Для арабоязычных студентов по всей России', 'support-heading': 'Поддержка',
    'support-body': 'Здесь появится адрес для вопросов, исправлений и предложений.',
    'search-label': 'Найти раздел', find: 'Найти', placeholder: 'Документы, банк, работа',
    sections: 'Все темы', 'region-heading': 'Ваш регион', 'region-label': 'Выбрать регион',
    'region-intro': 'Выберите регион, чтобы найти банковские кассы, транспорт и учебные заведения.',
    'guide-heading': 'Инструкции', 'clear-search': 'Сбросить поиск', 'faq-heading': 'Вопросы и ответы', about: 'О проекте',
    'about-body': '«Россия рядом» помогает арабоязычным студентам любых вузов ориентироваться в повседневной жизни по всей России.',
    footer: 'Россия рядом · روسيا معك · Справочник для арабоязычных студентов по всей России', nav: 'Навигация',
    chooseRoute: 'Маршруты студентов', suggested: 'Подсказок', found: 'Найдено разделов', empty: 'Попробуйте другое слово или выберите тему из списка.',
    all: 'Вся Россия', local: 'Местные источники', money: 'Где обменять наличные',
    bank: 'Информация банка', map: 'Открыть на карте', ratings: 'оценок',
    ratingNote: 'Показаны оценки отделений по доступным карточкам Яндекс Карт. Текущий рейтинг смотрите по ссылке. Перед визитом сверьте часы кассы, валюту, курс и комиссии.',
    exchangeSource: 'Где указан наличный обмен',
    cashNote: 'Часть отделений работает только с отдельными валютами. Уточните у банка сумму в рублях и возьмите паспорт.',
    noCash: 'Для этого региона пока нет карточек касс с подтверждённым адресом, услугой и рейтингом.',
    lookUp: 'Справочник Банка России', study: 'Учёба в России', rescue: 'Экстренные службы',
    lookup: 'Поиск по региону', mapName: 'Яндекс Карты', gisName: 'Слой курсов 2ГИС',
    cashMap: 'Найти обмен валют на Яндекс Картах', transportMap: 'Найти остановки и транспорт на карте', studyMap: 'Найти вузы на карте', mosqueMap: 'Найти мечети на карте',
    lookupNote: 'Карты показывают результаты поиска. Уточните у отделения, есть ли касса, принимает ли она вашу валюту и нужна ли запись.',
    roster: 'Регионы России',
    registry: 'Перечень Росстата', territorialNote: 'Территория включена в российские справочники, её статус оспаривается. Здесь приведены справочные ссылки. Условия въезда и доступность услуг уточняйте отдельно.',
    territorialSource: 'Документы Генеральной Ассамблеи ООН', original: 'Адрес для поиска на карте',
    visaTable: 'Условия для 22 арабских стран', country: 'Гражданство', short: 'Краткий въезд по обычному паспорту',
    visaDate: 'Сверено с таблицей МИД 28 ноября 2026 года. Для поездки на учёбу уточните у вуза и консульства путь оформления учебной визы.',
    regular: 'Обычная виза', electronic: 'Обычная виза или электронная виза для разрешённых целей',
    free30: 'Без визы до 30 дней при соблюдении условий соглашения',
    free90: 'Без визы до 90 дней при соблюдении условий соглашения',
    oman: 'Без визы до 30 дней за поездку и до 90 дней суммарно за календарный год',
    palestine: 'Обычная виза. Для другого вида проездного документа уточните условия в консульстве',
    rentHeading: 'Сколько стоит жильё', rentCity: 'Город или территория', perMonth: 'Рублей в месяц',
    rentTypes: ['Комната','Студия или малогабаритная квартира до 32 м²','Однокомнатная квартира'],
    rentDates: ['сентябрь 2026','май 2026','октябрь 2026'],
    rentNote: 'Средние ставки из объявлений. Данные по типам жилья собраны в разные месяцы. Столбец малогабаритного жилья включает студии и небольшие однокомнатные квартиры.',
    rentNoData: 'Нет оценки в источнике', rentAll: 'Открыть цены по всем 70 локациям',
    routes: [
      ['Готовлюсь к приезду', 'Выберите вуз и проверьте визу, жильё и способы оплаты.', ['visa','education','housing','money','mobile']],
      ['Уже в России', 'Первые шаги после приезда и повседневные задачи.', ['documents','mobile','transport','housing','community']]
    ],
    groups: ['Поступление и работа', 'Повседневная жизнь', 'Здоровье и помощь']
  },
  ar: {
    skip: 'انتقل إلى المحتوى', title: 'الحياة والدراسة في روسيا',
    intro: 'دليل عملي للطلاب الناطقين بالعربية في جميع أنحاء روسيا.',
    'nav-topics': 'المواضيع', 'nav-regions': 'المناطق', 'nav-faq': 'الأسئلة', 'nav-support': 'الدعم',
    'audience-label': 'للطلاب الناطقين بالعربية في جميع أنحاء روسيا', 'support-heading': 'الدعم',
    'support-body': 'سيظهر هنا عنوان التواصل للأسئلة والتصحيحات والاقتراحات.',
    'search-label': 'ابحث عن قسم', find: 'بحث', placeholder: 'الوثائق، البنك، العمل',
    sections: 'جميع المواضيع', 'region-heading': 'منطقتك', 'region-label': 'اختر المنطقة',
    'region-intro': 'اختر منطقتك للبحث عن فروع صرف العملات والنقل والمؤسسات التعليمية.',
    'guide-heading': 'الإرشادات', 'clear-search': 'مسح البحث', 'faq-heading': 'الأسئلة الشائعة', about: 'عن المشروع',
    'about-body': 'يساعد «روسيا معك» الطلاب الناطقين بالعربية من جميع الجامعات على تدبير شؤونهم اليومية في مختلف أنحاء روسيا.',
    footer: 'Россия рядом · روسيا معك · دليل للطلاب الناطقين بالعربية في روسيا', nav: 'التنقل',
    chooseRoute: 'خطوات الطالب', suggested: 'عدد الاقتراحات', found: 'عدد الأقسام', empty: 'جرّب كلمة أخرى أو اختر موضوعًا من القائمة.',
    all: 'جميع أنحاء روسيا', local: 'مصادر محلية', money: 'أين تصرف العملات نقدًا؟',
    bank: 'معلومات البنك', map: 'افتح الخريطة', ratings: 'تقييمًا',
    ratingNote: 'نعرض تقييمات الفروع المتاحة في خرائط ياندكس. راجع الرابط للاطلاع على التقييم الحالي. تحقّق قبل الذهاب من ساعات شباك الصرف والعملات المتاحة وسعر الصرف والعمولة.',
    exchangeSource: 'مصدر معلومات الصرف النقدي',
    cashNote: 'تتعامل بعض الفروع مع عملات محددة. اسأل البنك عن صافي المبلغ بالروبل وخذ جواز سفرك.',
    noCash: 'لا تتوفر بعد بطاقات لفروع تحقّقنا من عنوانها وخدمة الصرف وتقييمها في هذه المنطقة.',
    lookUp: 'دليل بنك روسيا', study: 'الدراسة في روسيا', rescue: 'خدمات الطوارئ',
    lookup: 'البحث بحسب المنطقة', mapName: 'خرائط ياندكس', gisName: 'أسعار الصرف على خرائط تو غيس (2ГИС)',
    cashMap: 'ابحث عن صرف العملات على خرائط ياندكس', transportMap: 'ابحث عن المحطات والنقل على الخريطة', studyMap: 'ابحث عن الجامعات على الخريطة', mosqueMap: 'ابحث عن المساجد على الخريطة',
    lookupNote: 'تعرض الخرائط نتائج البحث. اسأل الفرع عمّا إذا كان لديه شباك للصرف النقدي، وهل يقبل عملتك، وهل تحتاج إلى موعد.',
    roster: 'مناطق روسيا',
    registry: 'قائمة هيئة الإحصاء الروسية', territorialNote: 'ترد هذه المنطقة في الأدلة الروسية ووضعها محل نزاع. الروابط للاستعلام. تحقّق على حدة من شروط الدخول وتوفر الخدمات.',
    territorialSource: 'وثائق الجمعية العامة للأمم المتحدة', original: 'العنوان الروسي للبحث على الخريطة',
    visaTable: 'شروط الدخول لمواطني 22 دولة عربية', country: 'الجنسية', short: 'الزيارة القصيرة بجواز سفر عادي',
    visaDate: 'رُوجعت قائمة وزارة الخارجية في 28 نوفمبر 2026. إذا كنت قادمًا للدراسة، فاسأل الجامعة والقنصلية عن إجراءات تأشيرة الدراسة.',
    regular: 'تأشيرة عادية', electronic: 'تأشيرة عادية أو إلكترونية للأغراض المسموح بها',
    free30: 'حتى 30 يومًا دون تأشيرة وفق شروط الاتفاقية',
    free90: 'حتى 90 يومًا دون تأشيرة وفق شروط الاتفاقية',
    oman: 'حتى 30 يومًا دون تأشيرة في الزيارة الواحدة و90 يومًا إجمالًا في السنة التقويمية',
    palestine: 'تأشيرة عادية. إذا كنت تحمل نوعًا آخر من وثائق السفر، اسأل القنصلية عن الشروط',
    rentHeading: 'كم يكلف السكن؟', rentCity: 'المدينة أو المنطقة', perMonth: 'بالروبل شهريًا',
    rentTypes: ['غرفة','استوديو أو شقة صغيرة حتى 32 م²','شقة بغرفة واحدة'],
    rentDates: ['سبتمبر 2026','مايو 2026','أكتوبر 2026'],
    rentNote: 'متوسط الأسعار المعلنة. جُمعت البيانات في أشهر مختلفة بحسب نوع السكن. تشمل فئة الشقق الصغيرة الاستوديوهات والشقق الصغيرة ذات الغرفة الواحدة.',
    rentNoData: 'تقدير غير متاح في المصدر', rentAll: 'اعرض الأسعار في المواقع السبعين',
    routes: [
      ['أستعدّ للقدوم', 'اختر الجامعة وتحقّق من التأشيرة والسكن وطرق الدفع.', ['visa','education','housing','money','mobile']],
      ['أنا في روسيا', 'خطواتك الأولى بعد الوصول وشؤون الحياة اليومية.', ['documents','mobile','transport','housing','community']]
    ],
    groups: ['القبول والعمل', 'الحياة اليومية', 'الصحة والمساعدة']
  }
};
const groups = [
  ['visa','education','documents','work','jobs','community'],
  ['money','mobile','transport','housing','culture','mosques'],
  ['health','safety','emergency']
];
const topicById = new Map(topics.map(topic => [topic.id,topic]));
const cbr = 'https://www.cbr.ru/finorg/';
const officialRegions = 'https://rosstat.gov.ru/storage/mediabank/Region_Subekt_2025.pdf';
const mapUrl = query => 'https://yandex.com/maps/?text=' + encodeURIComponent(query);
const escaped = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const link = (label, url) => '<a href="' + escaped(url) + '">' + escaped(label) + '</a>';
const localized = pair => pair[lang === 'ar' ? 1 : 0];
const t = () => text[lang];

function inline(value) {
  return escaped(value)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
}

function articleBody(markdown) {
  return markdown.split(/\r?\n\r?\n/).map(block => {
    const lines = block.split(/\r?\n/);
    if (block.startsWith('### ')) return '<h3>' + inline(block.slice(4)) + '</h3>';
    if (block.startsWith('| ')) {
      const rows = lines.filter((_,index) => index !== 1).map((line, index) => {
        const tag = index ? 'td' : 'th';
        const cells = line.split('|').slice(1,-1);
        return '<tr>' + cells.map(cell => '<' + tag + '>' + inline(cell.trim()) + '</' + tag + '>').join('') + '</tr>';
      });
      return '<div class="table-wrap"><table><thead>' + rows[0] + '</thead><tbody>' + rows.slice(1).join('') + '</tbody></table></div>';
    }
    const listType = /^\d+\. /.test(block) ? 'ol' : block.startsWith('- ') ? 'ul' : null;
    if (listType) return '<' + listType + '>' + lines.map(line => '<li>' + inline(line.replace(/^(?:\d+\.|-) /,'')).trim() + '</li>').join('') + '</' + listType + '>';
    if (block.startsWith('> ')) return '<blockquote lang="ru" dir="ltr">' + inline(block.slice(2)) + '</blockquote>';
    return '<p>' + inline(block) + '</p>';
  }).join('');
}

function normalize(value) {
  return value.toLowerCase().normalize('NFC').replace(/[\u064b-\u065f\u0670\u0640]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ё/g,'е')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function terms(value) {
  return value.split(' ').map(word => word.replace(/^ال(?=.{3})/,''));
}
const index = topics.map(topic => ({
  topic, titles: [topic.ru[0],topic.ar[0]].map(normalize),
  aliases: [...new Set(topic.keys.map(normalize).filter(Boolean))]
}));
function searchTopics(raw) {
  const query = normalize(raw);
  if (!query) return [];
  const tokens = terms(query);
  return index.map(({topic,titles,aliases}) => {
    const pool = [...titles,...aliases];
    let rank = 0;
    if (titles.includes(query)) rank = 10;
    else if (aliases.includes(query)) rank = 8;
    else if (query.length >= 2 && pool.some(term => term.startsWith(query))) rank = 6;
    else for (const alias of pool) {
      const words = terms(alias);
      if (alias.length >= 3 && words.every(word => tokens.includes(word))) rank = Math.max(rank,2 + Math.min(3,words.length));
    }
    return {topic,rank};
  }).filter(item => item.rank).sort((a,b) => b.rank - a.rank).map(item => item.topic);
}

function updateURL(hash = location.hash, push = false) {
  if (location.protocol === 'file:') return;
  const url = new URL(location.href);
  for (const [key,value] of Object.entries({lang:lang === 'ar' ? lang : '',region:region === 'all' ? '' : region,q:submitted})) {
    if (value) url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  url.hash = hash;
  if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null,'',url);
}

function guideLinks(ids) {
  return ids.map(id => '<li><a href="#' + id + '" data-guide="' + id + '">' + escaped(topicById.get(id)[lang][0]) + '</a></li>').join('');
}
function visaTable() {
  const labels = t();
  const rows = countries.map(([ru,ar,regime]) => '<tr><th scope="row">' + escaped(localized([ru,ar])) +
    '</th><td>' + escaped(labels[regime]) + '</td></tr>').join('');
  return '<details class="subguide"><summary>' + labels.visaTable + '</summary><div class="table-wrap"><table><caption>' +
    labels.visaDate + '</caption><thead><tr><th scope="col">' + labels.country + '</th><th scope="col">' +
    labels.short + '</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>';
}
function rentPrice(price) {
  return price == null ? t().rentNoData : '<bdi class="rent-price">' + price.toLocaleString(lang) + ' ₽</bdi>';
}
function selectedRentRows(city) {
  return city.slice(2).map((price,i) => '<tr><th scope="row">' + link(t().rentTypes[i],rent.sources[i]) +
    '<br><small>' + t().rentDates[i] + '</small></th><td>' + rentPrice(price) + '</td></tr>').join('');
}
function rentTable() {
  const labels = t();
  const cityLabels = rent.cities.map(city => localized(city));
  const dateHeaders = labels.rentTypes.map((type,i) => link(type,rent.sources[i]) + '<br><small>' + labels.rentDates[i] + '</small>');
  const rows = rent.cities.map((city,i) => {
    const prices = city.slice(2).map(rentPrice);
    return '<tr><th scope="row">' + escaped(cityLabels[i]) + '</th><td>' + prices.join('</td><td>') + '</td></tr>';
  });
  const headers = '<thead><tr><th scope="col">' + labels.rentCity + '</th><th scope="col">' + dateHeaders.join('</th><th scope="col">') + '</th></tr></thead>';
  const fromRegion = regions.find(item => item.id === region)?.city[0];
  const selected = rent.cities.findIndex(city => city[0] === (rentPlace || fromRegion || 'Казань'));
  const options = cityLabels.map((city,i) => ({city,i})).sort((a,b)=>a.city.localeCompare(b.city,lang)).map(({city,i}) =>
    '<option value="' + i + '"' + (i === selected ? ' selected' : '') + '>' + escaped(city) + '</option>');
  return '<section class="subguide" aria-labelledby="rent-heading"><h3 id="rent-heading">' + labels.rentHeading +
    '</h3><p>' + labels.rentNote + '</p><div><label for="rent-city">' + labels.rentCity + '</label><select id="rent-city">' +
    (selected < 0 ? '<option value="" selected disabled>' + escaped(localized(regions.find(item => item.id === region).city)) + ' — ' + labels.rentNoData + '</option>' : '') +
    options.join('') + '</select></div><div class="table-wrap"><table><caption id="rent-caption">' +
    (selected >= 0 ? escaped(cityLabels[selected]) + ' · ' : '') + labels.perMonth + '</caption>' +
    '<tbody id="rent-selected" aria-live="polite">' + (selected >= 0 ? selectedRentRows(rent.cities[selected]) : '') + '</tbody></table></div><details><summary>' +
    labels.rentAll + '</summary><div class="table-wrap"><table class="rent-table-all"><caption>' + labels.perMonth + '</caption>' + headers +
    '<tbody id="rent-all-rows">' + rows.join('') + '</tbody></table></div></details></section>';
}
function renderArticles() {
  const show = submitted ? searchTopics(submitted) : topics;
  byId('clear-search').hidden = !submitted;
  byId('guide-status').textContent = submitted
    ? show.length ? t().found + ' ' + show.length : t().empty
    : '';
  byId('articles').innerHTML = show.map(topic => {
    const [title,body] = topic[lang];
    const action = topic.action ? '<a class="primary" href="' + escaped(topic.action[2]) + '">' + escaped(localized(topic.action)) + '</a>' : '';
    const cash = topic.id === 'money' ? '<p>' + link(t().money,'#regional-exchange') + '</p>' : '';
    const supplement = topic.id === 'visa' ? visaTable() : topic.id === 'housing' ? rentTable() : '';
    return '<details class="guide" id="' + topic.id + '"><summary>' + escaped(title) + '</summary><div class="guide-body">' +
      (topic.format === 'markdown' ? articleBody(body) : '<p>' + escaped(body) + '</p>') + supplement + cash + action + '</div></details>';
  }).join('');
  byId('articles').querySelectorAll(':scope > details.guide').forEach(item => item.addEventListener('toggle',() => {
    if (!item.open) return;
    byId('articles').querySelectorAll(':scope > details.guide').forEach(other => {
      if (other !== item) other.open = false;
    });
  }));
}
function regionLookup(current) {
  const labels = t();
  if (!current) return '<p class="source-note">' + link(labels.registry,officialRegions) + '</p>';
  const city = current.city[0];
  const area = current.name[0];
  return '<section class="lookup"><h3>' + labels.lookup + ' · ' + escaped(localized(current.city)) + '</h3><ul><li>' +
    link(labels.cashMap,mapUrl(city + ' ' + area + ' обмен наличной валюты банк')) + '</li><li>' +
    link(labels.gisName,'https://help.2gis.ru/question/exchange') + '</li><li>' +
    link(labels.transportMap,mapUrl(city + ' ' + area + ' остановки общественного транспорта')) + '</li><li>' +
    link(labels.studyMap,mapUrl(city + ' ' + area + ' университеты')) + '</li><li>' +
    link(labels.mosqueMap,mapUrl(city + ' ' + area + ' мечети')) + '</li></ul><p>' + labels.lookupNote + '</p></section>';
}
function renderRegion() {
  const current = regions.find(item => item.id === region);
  if (current?.disputed) {
    byId('region-content').innerHTML = '<section class="lookup"><p>' + t().territorialNote + '</p><p>' +
      link(t().registry,officialRegions) + ' · ' + link(t().territorialSource,'https://www.un.org/en/ga/sessions/emergency11th.shtml') +
      ' · ' + link(t().lookUp,cbr) + '</p></section>' + regionLookup(current);
    return;
  }
  const featured = ['moscow-city','tatarstan','petersburg'];
  const selections = current ? [current] : [...regions].sort((a,b) => {
    const aRank = featured.indexOf(a.id);
    const bRank = featured.indexOf(b.id);
    return (aRank < 0 ? featured.length : aRank) - (bRank < 0 ? featured.length : bRank);
  });
  const cash = selections.flatMap(item => item.cash || []);
  const local = current?.links?.length
    ? '<h3>' + t().local + '</h3><ul class="local-links">' + current.links.map(([ru,ar,url]) => '<li>' + link(localized([ru,ar]),url) + '</li>').join('') + '</ul>'
    : '';
  const cards = cash.map(entry => {
    const score = entry.score.toLocaleString(lang === 'ar' ? 'ar' : 'ru',{minimumFractionDigits:1});
    const address = lang === 'ar' ? '<p>' + escaped(entry.addressAr) + '</p><p><small class="original">' + t().original +
      ' <bdi lang="ru" dir="ltr">' + escaped(entry.address) + '</bdi></small></p>' : '<p>' + escaped(entry.address) + '</p>';
    return '<article class="exchange"><h4>' + escaped(localized(entry.name)) + '</h4>' + address +
      '<p><small>' + escaped(entry.mapLabel ? localized(entry.mapLabel) : t().mapName) + ' · <bdi>' + score + '/5</bdi> · <bdi>' + entry.count.toLocaleString(lang) + '</bdi> ' + t().ratings +
      '</small></p><p>' + link(t().bank,entry.bank) + ' · ' + link(t().map,entry.map) +
      (entry.exchangeSource ? ' · ' + link(t().exchangeSource,entry.exchangeSource) : '') + '</p></article>';
  }).join('');
  byId('region-content').innerHTML = local + regionLookup(current) + '<details id="regional-exchange" class="regional-cash"><summary>' + t().money +
    '</summary><div class="regional-cash-body"><p>' + (cash.length ? t().ratingNote : t().noCash) + '</p>' +
    (cash.length ? '<div class="exchange-list">' + cards + '</div><p>' + t().cashNote + '</p>' : '') +
    '<p>' + link(t().lookUp,cbr) + '</p></div></details>';
}

function closeSuggestions() {
  active = -1;
  popup.hidden = true;
  input.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  byId('search-status').textContent = '';
}
function renderSuggestions() {
  matches = searchTopics(input.value).slice(0,6);
  popup.hidden = matches.length === 0;
  input.setAttribute('aria-expanded',String(!popup.hidden));
  byId('search-status').textContent = matches.length ? t().suggested + ' ' + matches.length : input.value.trim() ? t().empty : '';
  popup.innerHTML = matches.map((topic,i) => '<li role="presentation"><button type="button" tabindex="-1" id="result-' + i +
    '" role="option" aria-selected="' + (i === active) + '" data-choice="' + topic.id + '">' + escaped(topic[lang][0]) + '</button></li>').join('');
  if (active >= 0 && matches[active]) input.setAttribute('aria-activedescendant','result-' + active);
  else input.removeAttribute('aria-activedescendant');
}

let scrollAnimation = 0;
function smoothScrollTo(target) {
  cancelAnimationFrame(scrollAnimation);
  const start = window.scrollY;
  const destination = Math.max(0,target.getBoundingClientRect().top + start - 12);
  const distance = destination - start;
  const duration = Math.min(1200,Math.max(650,Math.abs(distance) * .38));
  const started = performance.now();
  const animate = now => {
    const progress = Math.min(1,(now - started) / duration);
    const eased = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    window.scrollTo(0,start + distance * eased);
    if (progress < 1) scrollAnimation = requestAnimationFrame(animate);
  };
  scrollAnimation = requestAnimationFrame(animate);
}

function openGuide(id, moveFocus) {
  let target = byId(id);
  if (!target && topicById.has(id)) {
    submitted = '';
    renderArticles();
    target = byId(id);
  }
  if (!target || !topicById.has(id)) return;
  target.open = true;
  if (moveFocus) {
    updateURL(id,true);
    target.querySelector('summary').focus({preventScroll:true});
    smoothScrollTo(target);
  }
}
function render() {
  const labels = t();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = labels.title + ' · Россия рядом | روسيا معك';
  byId('flag-russia').alt = lang === 'ar' ? 'علم روسيا' : 'Флаг России';
  byId('flag-arab-league').alt = lang === 'ar' ? 'علم جامعة الدول العربية' : 'Флаг Лиги арабских государств';
  byId('hero-image').alt = lang === 'ar' ? 'رسم لطالبين ناطقين بالعربية قرب جامعة روسية' : 'Иллюстрация арабоязычных студентов у российского университета';
  byId('back-top').setAttribute('aria-label',lang === 'ar' ? 'العودة إلى أعلى الصفحة' : 'Наверх');
  for (const key of ['skip','title','intro','nav-topics','nav-regions','nav-faq','nav-support','audience-label','support-heading','support-body','search-label','find','sections','region-heading','region-label','region-intro','guide-heading','clear-search','faq-heading','about','about-body','footer']) {
    byId(key).textContent = labels[key];
  }
  document.querySelector('nav').setAttribute('aria-label',labels.nav);
  document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.lang === lang)));
  input.placeholder = labels.placeholder;
  byId('routes').setAttribute('aria-label',labels.chooseRoute);
  byId('routes').innerHTML = labels.routes.map(([title,body,ids]) => '<details class="route"><summary>' + escaped(title) + '</summary><p>' + escaped(body) + '</p><ul>' + guideLinks(ids) + '</ul></details>').join('');
  byId('topics').innerHTML = groups.map((ids,i) => '<div class="topic-group"><h3>' + labels.groups[i] + '</h3><ul>' + guideLinks(ids) + '</ul></div>').join('');
  const regionGroup = document.createElement('optgroup');
  regionGroup.label = labels.roster;
  const regionOptions = [...regions]
    .sort((a,b) => localized(a.name).localeCompare(localized(b.name),lang))
    .map(item => new Option(localized(item.name),item.id));
  regionGroup.replaceChildren(...regionOptions);
  regionField.replaceChildren(new Option(labels.all,'all'),regionGroup);
  regionField.value = region;
  byId('questions').innerHTML = faq[lang].map(([q,a]) => '<details><summary>' + escaped(q) + '</summary><p>' + escaped(a) + '</p></details>').join('');
  byId('sources').innerHTML = link(labels.study,sources.study) + link(labels.rescue,sources.emergency);
  renderArticles();
  renderRegion();
  openGuide(location.hash.slice(1),false);
}

input.addEventListener('input',() => { active = -1; renderSuggestions(); });
input.addEventListener('focus',renderSuggestions);
input.addEventListener('blur',event => { if (!popup.contains(event.relatedTarget)) closeSuggestions(); });
input.addEventListener('keydown',event => {
  if (event.key === 'Escape') closeSuggestions();
  if (!['ArrowDown','ArrowUp'].includes(event.key) || !matches.length) return;
  event.preventDefault();
  active = event.key === 'ArrowDown' ? (active + 1) % matches.length : active <= 0 ? matches.length - 1 : active - 1;
  renderSuggestions();
});
function selectTopic(id) {
  submitted = '';
  input.value = topicById.get(id)[lang][0];
  closeSuggestions();
  renderArticles();
  openGuide(id,true);
}
byId('search').addEventListener('submit',event => {
  event.preventDefault();
  if (!popup.hidden && active >= 0 && matches[active]) { selectTopic(matches[active].id); return; }
  submitted = input.value.trim().slice(0,150);
  closeSuggestions();
  updateURL('guides',true);
  renderArticles();
  byId('guide-heading').focus();
});
byId('clear-search').addEventListener('click',() => {
  input.value = '';
  submitted = '';
  closeSuggestions();
  updateURL('guides',true);
  renderArticles();
  byId('guide-heading').focus();
});
popup.addEventListener('mousedown',event => event.preventDefault());
popup.addEventListener('click',event => {
  const button = event.target.closest('[data-choice]');
  if (button) selectTopic(button.dataset.choice);
});
document.addEventListener('click',event => {
  const guide = event.target.closest('[data-guide]');
  if (guide && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    openGuide(guide.dataset.guide,true);
  }
  const choice = event.target.closest('[data-lang]');
  if (choice && choice.dataset.lang !== lang) {
    const next = choice.dataset.lang;
    const openRoutes = [...byId('routes').querySelectorAll('details.route')].map(item => item.open);
    const openGuides = [...byId('articles').querySelectorAll('details.guide[open]')].map(item => item.id);
    const openQuestions = [...byId('questions').querySelectorAll('details')].map(item => item.open);
    const openCash = byId('regional-exchange')?.open;
    const changeLanguage = () => {
      lang = next;
      closeSuggestions();
      updateURL();
      render();
      byId('routes').querySelectorAll('details.route').forEach((item,index) => item.open = openRoutes[index]);
      openGuides.forEach(id => { if (byId(id)) byId(id).open = true; });
      byId('questions').querySelectorAll('details').forEach((item,index) => item.open = openQuestions[index]);
      if (openCash && byId('regional-exchange')) byId('regional-exchange').open = true;
    };
    if (document.startViewTransition) document.startViewTransition(changeLanguage);
    else changeLanguage();
  }
});
const backTop = byId('back-top');
function updateBackTop() {
  const visible = window.scrollY > Math.max(500,window.innerHeight * .7);
  backTop.classList.toggle('visible',visible);
  backTop.setAttribute('aria-hidden',String(!visible));
  backTop.tabIndex = visible ? 0 : -1;
}
window.addEventListener('scroll',updateBackTop,{passive:true});
backTop.addEventListener('click',() => {
  updateURL('#home',true);
  smoothScrollTo(byId('home'));
});
regionField.addEventListener('change',() => {
  region = regionField.value;
  updateURL();
  renderRegion();
  const rentSection = byId('rent-heading')?.closest('.subguide');
  if (rentSection && !rentPlace) rentSection.outerHTML = rentTable();
});
function updateRentRow() {
  const index = Number(byId('rent-city').value);
  const city = rent.cities[index];
  if (!city) return;
  byId('rent-caption').textContent = localized(city) + ' · ' + t().perMonth;
  byId('rent-selected').innerHTML = selectedRentRows(city);
}
byId('articles').addEventListener('change',event => {
  if (event.target.id !== 'rent-city') return;
  const city = rent.cities[Number(event.target.value)];
  if (!city || !event.target.value) return;
  rentPlace = city[0];
  updateRentRow();
});
window.addEventListener('hashchange',() => openGuide(location.hash.slice(1),false));
document.addEventListener('click',event => {
  const guide = event.target.closest('a[data-guide]');
  if (guide) {
    event.preventDefault();
    openGuide(guide.dataset.guide,true);
    return;
  }
  const cashLink = event.target.closest('a[href="#regional-exchange"]');
  if (cashLink) {
    event.preventDefault();
    const cash = byId('regional-exchange');
    cash.open = true;
    updateURL('#regional-exchange',true);
    smoothScrollTo(cash);
    return;
  }
  const nav = event.target.closest('.site-header nav a[href^="#"]');
  if (!nav) return;
  const hash = nav.getAttribute('href');
  const target = byId(hash.slice(1));
  if (!target) return;
  event.preventDefault();
  updateURL(hash,true);
  smoothScrollTo(target);
});
window.addEventListener('popstate',() => {
  const params = new URLSearchParams(location.search);
  lang = params.get('lang') === 'ar' ? 'ar' : 'ru';
  region = regions.some(item => item.id === params.get('region')) ? params.get('region') : 'all';
  submitted = params.get('q')?.trim().slice(0,150) || '';
  input.value = submitted;
  closeSuggestions();
  render();
});
input.value = submitted;
render();
updateBackTop();
