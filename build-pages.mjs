import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { extras, foodServices } from './portal-extra.mjs';

const root = fs.existsSync(path.resolve('dist','content.js')) ? path.resolve('dist') : process.cwd();
const assetVersion=createHash('sha256').update(fs.readFileSync(path.join(root,'portal.css'))).update(fs.readFileSync(path.join(root,'portal.js'))).digest('hex').slice(0,12);
const context = vm.createContext({ window: {} });
for (const file of ['content.js', 'arrival-housing.js', 'arabic-copy.js', 'mosques.js', 'regions.js', 'region-directory.js', 'rent-prices.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

const topics = [...context.window.guideContent.topics, ...extras.map(item => ({ ...item, format: 'markdown' }))];
topics.find(item=>item.id==='delivery').keys.push(...Object.values(foodServices).flat().map(([name])=>name));
const featuredRegionIds = ['moscow-city','tatarstan','petersburg','bashkortostan','chechnya','dagestan','ingushetia','kabardino-balkaria','karachay-cherkessia','adygea','north-ossetia'];
const regions = [...context.window.guideRegions].sort((a,b) => {
  const rank = id => featuredRegionIds.includes(id) ? featuredRegionIds.indexOf(id) : featuredRegionIds.length;
  return rank(a.id)-rank(b.id);
});
const visaCountries = context.window.guideVisaCountries;
const rentPrices = context.window.guideRentPrices;
const groups = [
  { slug: 'arrival', title: ['Приезд и первые шаги', 'الوصول والخطوات الأولى'], ids: ['visa'] },
  { slug: 'documents', title: ['Документы и миграция', 'الوثائق والهجرة'], ids: ['documents'] },
  { slug: 'education', title: ['Образование', 'التعليم'], ids: ['education', 'community'] },
  { slug: 'housing', title: ['Жильё', 'السكن'], ids: ['housing'] },
  { slug: 'career', title: ['Работа и карьера', 'العمل والمسار المهني'], ids: ['work', 'jobs'] },
  { slug: 'finance', title: ['Банки и финансы', 'البنوك والشؤون المالية'], ids: ['money'] },
  { slug: 'mobile', title: ['Связь и интернет', 'الاتصالات والإنترنت'], ids: ['mobile'] },
  { slug: 'transport', title: ['Транспорт', 'النقل'], ids: ['transport', 'taxi', 'scooters'] },
  { slug: 'food', title: ['Питание и доставка продуктов', 'الطعام وتوصيل المواد الغذائية'], ids: ['delivery', 'halal', 'student-food'] },
  { slug: 'shopping', title: ['Покупки и маркетплейсы', 'التسوق والأسواق الإلكترونية'], ids: ['marketplaces'] },
  { slug: 'daily', title: ['Полезные сервисы', 'الخدمات المفيدة'], ids: ['apps'] },
  { slug: 'health', title: ['Здоровье', 'الصحة'], ids: ['health', 'safety'] },
  { slug: 'culture', title: ['Культура и молитвенные пространства', 'الثقافة وأماكن الصلاة'], ids: ['culture', 'mosques'] },
  { slug: 'emergency', title: ['Экстренная помощь', 'المساعدة في حالات الطوارئ'], ids: ['emergency'] }
];
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const summary = value => String(value).replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[#*|`]/g,' ').replace(/\s+/g,' ').trim().slice(0,155);
const searchTerms = value => [...new Set(String(value).replace(/https?:\/\/[^\s)]+/g,' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(word=>word.length>2))].join(' ');
const footerFlags = `<img src="russia-flag.svg" alt="Россия / روسيا">${visaCountries.map(([ru,ar,,flag])=>`<img src="flags/${flag}.svg" alt="${escape(ru)} / ${escape(ar)}" loading="lazy">`).join('')}`;
const inline = value => escape(value)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code>$1</code>');
function body(markdown, formatted) {
  if (!formatted) return `<p>${escape(markdown)}</p>`;
  return markdown.split(/\r?\n\r?\n/).map(block => {
    if (block.startsWith('### ')) return `<h2>${inline(block.slice(4))}</h2>`;
    if (block.startsWith('| ')) {
      const rows = block.split('\n').filter((_, i) => i !== 1).map((line, i) => `<tr>${line.split('|').slice(1, -1).map(cell => `<${i ? 'td' : 'th'}>${inline(cell.trim())}</${i ? 'td' : 'th'}>`).join('')}</tr>`);
      return `<div class="table-wrap"><table><thead>${rows[0]}</thead><tbody>${rows.slice(1).join('')}</tbody></table></div>`;
    }
    const list = /^\d+\. /.test(block) ? 'ol' : block.startsWith('- ') ? 'ul' : null;
    if (list) return `<${list}>${block.split('\n').map(line => `<li>${inline(line.replace(/^(?:\d+\.|-) /, ''))}</li>`).join('')}</${list}>`;
    return `<p>${inline(block)}</p>`;
  }).join('\n');
}
const titleOf = (topic, lang) => topic[lang][0];
const groupOf = id => groups.find(group => group.ids.includes(id));
const linkOf = id => {
  const group = groupOf(id);
  if (!group) throw new Error(`No category for ${id}`);
  return `${group.slug}/${id}/`;
};
const bilingual = (ru, ar, tag = 'span') => `<${tag} data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</${tag}>`;
function page({ title, description, depth, content, pagePath }) {
  const up = '../'.repeat(depth);
  const canonical = `https://l3rez133758.github.io/dalil3arabi/${pagePath}`;
  return `<!doctype html>
<html lang="ru" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Россия рядом | روسيا معك</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${canonical}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${up}style.css"><link rel="stylesheet" href="${up}portal.css?v=${assetVersion}">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('guide-theme')||((matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light');document.documentElement.lang=localStorage.getItem('guide-language')==='ar'?'ar':'ru';document.documentElement.dir=document.documentElement.lang==='ar'?'rtl':'ltr'}catch{}</script>
<script defer src="${up}portal.js?v=${assetVersion}"></script></head>
<body><a class="skip" href="#main">${bilingual('Перейти к содержанию','انتقل إلى المحتوى')}</a><header class="site-header"><div class="wrap portal-header">
<a class="wordmark" href="${up}">Россия рядом <span lang="ar">/ روسيا معك</span></a><nav aria-label="Навигация"><a href="${up}">${bilingual('Главная','الرئيسية')}</a><a href="${up}regions/">${bilingual('Регионы','المناطق')}</a><a href="${up}maps/">${bilingual('Карты','الخرائط')}</a><a href="${up}faq/">${bilingual('Вопросы','الأسئلة')}</a><a href="${up}support/">${bilingual('Поддержка','الدعم')}</a><a href="${up}emergency/emergency/">112</a></nav>
<div class="portal-controls"><button type="button" id="portal-language" aria-label="Сменить язык">العربية</button><button type="button" id="portal-theme" aria-label="Сменить тему">◐</button></div></div></header>
<main class="wrap portal-main" id="main">${content}</main><footer class="site-footer"><div class="wrap portal-footer"><span>Россия рядом · روسيا معك</span><span>${bilingual('Справочник для арабоязычных студентов по всей России','دليل للطلاب الناطقين بالعربية في جميع أنحاء روسيا')}</span><a href="${up}about/">${bilingual('О проекте','عن المشروع')}</a><a href="mailto:rusiam3ak@gmail.com">rusiam3ak@gmail.com</a></div><p class="wrap portal-disclaimer">${bilingual('Материалы носят справочный характер. Проверяйте действующие правила и условия в официальных источниках перед принятием решения.','المواد للإرشاد العام. تحقّق من القواعد والشروط الحالية لدى المصادر الرسمية قبل اتخاذ القرار.')}</p><div class="wrap portal-footer-flags">${footerFlags.replaceAll('src="','src="'+up)}</div><div class="wrap portal-partner"><img src="${up}presidential-academy.png" alt="Президентская академия" loading="lazy"></div></footer></body></html>`;
}
function write(route, html) {
  const directory = path.join(root, route);
  fs.mkdirSync(directory, { recursive: true });
  const externalInNewTab = html.replace(/<a\b([^>]*)>/g, (match, attrs) => {
    if (!/\bhref="https?:\/\//i.test(attrs) || /\btarget=/.test(attrs)) return match;
    return `<a${attrs} target="_blank"${/\brel=/.test(attrs)?'':' rel="noopener noreferrer"'}>`;
  });
  fs.writeFileSync(path.join(directory, 'index.html'), externalInNewTab);
}
function articleOnCategory(group,id) {
  const html=fs.readFileSync(path.join(root,group.slug,id,'index.html'),'utf8');
  const article=html.match(/<article class="portal-article">([\s\S]*?)<\/article>/)?.[1];
  if (!article) throw new Error(`Article markup missing: ${id}`);
  const withoutRelated=article.replace(/<nav class="related">[\s\S]*?<\/nav>/,'');
  const withSectionTitle=withoutRelated.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/, '<h2$1>$2</h2>');
  const rebased=withSectionTitle.replace(/\b(href|src)="(\.\.\/[^\"]*)"/g, (_match,attr,value) => {
    const target=new URL(value,`https://example.invalid/${group.slug}/${id}/`);
    const relative=path.posix.relative(`${group.slug}/`,target.pathname.slice(1));
    return `${attr}="${relative}${value.endsWith('/')&&!relative.endsWith('/')?'/':''}"`;
  });
  return `<section class="portal-topic" id="${escape(id)}">${rebased}</section>`;
}
for (const group of groups) {
  for (const id of group.ids) {
    const topic = topics.find(item => item.id === id);
    const visaTable = id === 'visa' ? `<h2>${bilingual('Условия краткого въезда по гражданству','شروط الزيارة القصيرة بحسب الجنسية')}</h2><p>${bilingual('Для учёбы порядок въезда и визу уточняйте отдельно в консульстве и вузе.','للإقامة من أجل الدراسة تحقّق من إجراءات الدخول والتأشيرة لدى القنصلية والجامعة.')}</p><div class="table-wrap"><table><thead><tr><th>${bilingual('Страна','الدولة')}</th><th>${bilingual('Краткий въезд','الزيارة القصيرة')}</th></tr></thead><tbody>${visaCountries.map(([ru,ar,status,flag]) => `<tr><td><img class="country-flag" src="../../flags/${flag}.svg" alt=""> ${bilingual(ru,ar)}</td><td>${bilingual(({regular:'Обычная виза',electronic:'Уточните право на электронную визу',free30:'Без визы до 30 дней при условиях соглашения',free90:'Без визы до 90 дней при условиях соглашения',oman:'Без визы до 30 дней за поездку при условиях соглашения',palestine:'Уточните тип проездного документа и визу'}[status]||'Уточните условия в консульстве'),({regular:'تأشيرة عادية',electronic:'تحقّق من أهلية التأشيرة الإلكترونية',free30:'دون تأشيرة حتى 30 يومًا وفق شروط الاتفاق',free90:'دون تأشيرة حتى 90 يومًا وفق شروط الاتفاق',oman:'دون تأشيرة حتى 30 يومًا للزيارة وفق الشروط',palestine:'تحقّق من وثيقة السفر والتأشيرة'}[status]||'تحقّق من الشروط لدى القنصلية'))}</td></tr>`).join('')}</tbody></table></div>` : '';
    const rentTable = id === 'housing' ? `<h2>${bilingual('Ориентиры аренды по городам','أسعار تقريبية للإيجار حسب المدينة')}</h2><p>${bilingual('Средние ставки из объявлений за разные месяцы 2026 года; фактическая цена зависит от района, состояния и условий договора.','متوسطات إعلانات من أشهر مختلفة في 2026؛ يختلف السعر الفعلي بحسب الحي والحالة وشروط العقد.')}</p><div class="table-wrap"><table><thead><tr><th>${bilingual('Город','المدينة')}</th><th>${bilingual('Комната, ₽/мес.','غرفة، روبل/شهر')}</th><th>${bilingual('Студия, ₽/мес.','استوديو، روبل/شهر')}</th><th>${bilingual('1-комн., ₽/мес.','شقة بغرفة، روبل/شهر')}</th></tr></thead><tbody>${rentPrices.cities.map(([ru,ar,room,studio,one]) => `<tr><td>${bilingual(ru,ar)}</td><td>${room??'—'}</td><td>${studio??'—'}</td><td>${one??'—'}</td></tr>`).join('')}</tbody></table></div><p>${rentPrices.sources.map((url,i)=>`<a href="${escape(url)}">${bilingual('Источник','المصدر')} ${i+1}</a>`).join(' · ')}</p>` : '';
    const mapLink = ['food','culture','health','finance'].includes(group.slug) ? `<p><a href="../../maps/">${bilingual('Найти места на Яндекс Картах','ابحث عن الأماكن في خرائط ياندكس')}</a></p>` : '';
    const serviceCards = id === 'delivery' ? Object.entries(foodServices).map(([kind,items])=>`<h2>${bilingual(kind==='groceries'?'Продукты и супермаркеты':'Готовая еда',kind==='groceries'?'البقالة والسوبرماركت':'الوجبات الجاهزة')}</h2><div class="portal-grid service-grid">${items.map(([name,url])=>`<a class="portal-card service-card" href="${escape(url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(name)}</strong><small>${bilingual(kind==='groceries'?'Продукты и магазины':'Рестораны и блюда',kind==='groceries'?'منتجات ومتاجر':'مطاعم ووجبات')}</small><span>${bilingual('Официальный сайт','الموقع الرسمي')}</span></a>`).join('')}</div>`).join('')+`<p>${bilingual('Доступность, ассортимент, оплата и условия доставки зависят от города, адреса и времени. Проверьте их на официальном сайте перед заказом.','يختلف التوفر والتشكيلة والدفع وشروط التوصيل بحسب المدينة والعنوان والوقت. راجع الموقع الرسمي قبل الطلب.')}</p>` : '';
    const emergencyBlock = id === 'emergency' ? `<div class="emergency-callout"><a href="tel:112">${bilingual('Позвонить 112','اتصل على 112')}</a><p>${bilingual('Сообщите, что произошло, точный адрес и есть ли пострадавшие. Отвечайте на вопросы диспетчера и завершайте звонок только после его указания.','اذكر ما حدث والعنوان الدقيق وما إذا كان هناك مصابون. أجب عن أسئلة الموظف ولا تُنهِ المكالمة قبل أن يخبرك بذلك.')}</p><div class="emergency-numbers"><a href="tel:101">101 — ${bilingual('пожарные','الإطفاء')}</a><a href="tel:102">102 — ${bilingual('полиция','الشرطة')}</a><a href="tel:103">103 — ${bilingual('скорая помощь','الإسعاف')}</a><a href="tel:104">104 — ${bilingual('газовая служба','طوارئ الغاز')}</a></div><p>${bilingual('Фразы для звонка: «Мне нужна помощь»; «Адрес: …»; «Есть пострадавшие».','عبارات للمكالمة: «Мне нужна помощь» أي أحتاج إلى مساعدة؛ «Адрес: …» أي العنوان؛ «Есть пострадавшие» أي يوجد مصابون.')}</p><p><a href="https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/kak-pravilno-vyzvat-skoruyu_5">${bilingual('Рекомендации МЧС России','إرشادات وزارة الطوارئ الروسية')}</a></p></div>` : '';
    const article = `<nav class="crumbs"><a href="../../">${bilingual('Главная','الرئيسية')}</a> / <a href="../">${bilingual(...group.title)}</a></nav><article class="portal-article">
<h1 data-ru="${escape(topic.ru[0])}" data-ar="${escape(topic.ar[0])}">${escape(topic.ru[0])}</h1>
${emergencyBlock}
<div data-language="ru">${body(topic.ru[1], topic.format === 'markdown')}</div><div data-language="ar" hidden>${body(topic.ar[1], topic.format === 'markdown')}</div>
${visaTable}${rentTable}${serviceCards}${mapLink}
${topic.action && id !== 'emergency' ? `<a class="primary" href="${escape(topic.action[2])}">${bilingual(topic.action[0],topic.action[1])}</a>` : ''}
<nav class="related"><p>${bilingual('Другие материалы раздела','مواد أخرى في القسم')}</p>${group.ids.filter(other => other !== id).map(other => { const found = topics.find(item => item.id === other); return `<a href="../${other}/">${bilingual(found.ru[0],found.ar[0])}</a>`; }).join('')}</nav></article>`;
    write(`${group.slug}/${id}`, page({ title: topic.ru[0], description: summary(topic.ru[1]), depth: 2, pagePath: linkOf(id), content: article }));
  }
  const contents=group.ids.length>1?`<nav class="topic-jumps" aria-label="${escape(group.title[0])}">${group.ids.map(id=>{const topic=topics.find(item=>item.id===id);return `<a href="#${escape(id)}">${bilingual(topic.ru[0],topic.ar[0])}</a>`}).join('')}</nav>`:'';
  const category=`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1 data-ru="${escape(group.title[0])}" data-ar="${escape(group.title[1])}">${escape(group.title[0])}</h1>${contents}${group.ids.map(id=>articleOnCategory(group,id)).join('')}`;
  write(group.slug, page({ title: group.title[0], description: group.title[0], depth: 1, pagePath: `${group.slug}/`, content: category }));
}
const homeCards = groups.map(group => `<a class="portal-card" href="${group.slug}/"><strong>${bilingual(...group.title)}</strong></a>`).join('');
const featuredRegionNames = {
  'moscow-city':['Москва','موسكو'],'tatarstan':['Казань · Татарстан','قازان · تتارستان'],
  'petersburg':['Санкт-Петербург','سانت بطرسبرغ'],'bashkortostan':['Уфа · Башкортостан','أوفا · باشكورتوستان'],
  'chechnya':['Грозный · Чечня','غروزني · الشيشان'],'dagestan':['Махачкала · Дагестан','محج قلعة · داغستان']
};
const regionOptions = regions.map(item => {const [ru,ar]=featuredRegionNames[item.id]||item.name;return `<option value="${escape(item.id)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</option>`}).join('');
const popularCities = [['Москва','موسكو'],['Казань','قازان'],['Санкт-Петербург','سانت بطرسبرغ'],['Уфа','أوفا'],['Грозный','غروزني'],['Махачкала','محج قلعة'],['Назрань','نازران'],['Нальчик','نالتشيك'],['Черкесск','تشيركيسك'],['Майкоп','مايكوب'],['Владикавказ','فلاديقوقاز']];
const cityOptions=popularCities.map(([ru,ar])=>`<option value="${escape(ru)}" label="${escape(ar)}"></option>`).join('');
const home = `<section class="portal-hero"><div class="portal-hero-copy"><div class="hero-flags"><img src="russia-flag.svg" alt=""><img src="arab-league.svg" alt="">${bilingual('Россия × Арабский мир','روسيا × العالم العربي')}</div><p class="eyebrow">${bilingual('Практический справочник','دليل عملي')}</p><h1>${bilingual('Жизнь и учёба в России','الحياة والدراسة في روسيا')}</h1><p>${bilingual('Проверенные отправные точки для арабоязычных студентов в любом регионе России: от въезда и жилья до учёбы и повседневной жизни.','نقاط بداية واضحة للطلاب الناطقين بالعربية في جميع مناطق روسيا: من الدخول والسكن إلى الدراسة والحياة اليومية.')}</p><form id="portal-search" role="search" action="search/"><label for="portal-query">${bilingual('Что вы хотите узнать?','ماذا تريد أن تعرف؟')}</label><div class="portal-search-row"><input id="portal-query" name="q" type="search" autocomplete="off" placeholder="Документы, жильё, халяль…"><button type="submit">${bilingual('Найти','بحث')}</button></div><div id="portal-suggestions" class="portal-suggestions" hidden></div></form></div><div class="portal-hero-art"><img src="hero-campus.jpg" alt="" width="1536" height="1024"><div class="hero-art-caption">Россия рядом <span lang="ar">· روسيا معك</span></div></div></section>
<section class="portal-section"><div class="section-heading"><p class="eyebrow">${bilingual('Темы','المواضيع')}</p><h2>${bilingual('Найдите нужный раздел','ابحث عن القسم المناسب')}</h2></div><div class="portal-grid">${homeCards}</div></section>
<section class="portal-section portal-quick"><div><p class="eyebrow">${bilingual('Начните здесь','ابدأ هنا')}</p><h2>${bilingual('Первые важные шаги','الخطوات الأولى المهمة')}</h2><p>${bilingual('Короткий маршрут от подготовки поездки до первых дней после прибытия.','مسار مختصر من الاستعداد للسفر حتى الأيام الأولى بعد الوصول.')}</p></div><div class="quick-links"><a href="arrival/visa/">${bilingual('Проверить въезд и визу','تحقّق من الدخول والتأشيرة')}</a><a href="housing/housing/">${bilingual('Найти жильё','ابحث عن سكن')}</a><a href="documents/documents/">${bilingual('Разобраться с документами','افهم إجراءات الوثائق')}</a><a href="finance/money/">${bilingual('Подготовить оплату','جهّز وسائل الدفع')}</a></div></section>
<section class="portal-section portal-region"><div><p class="eyebrow">${bilingual('Вся Россия','جميع أنحاء روسيا')}</p><h2>${bilingual('Выберите свой регион','اختر منطقتك')}</h2><p>${bilingual('Местные источники, кассы обмена и полезные учреждения.','مصادر محلية ومكاتب صرف ومؤسسات مفيدة.')}</p></div><div><label for="portal-region">${bilingual('Регион','المنطقة')}</label><select id="portal-region"><option value="">${bilingual('Выберите регион','اختر المنطقة')}</option>${regionOptions}</select><a class="text-link" href="regions/">${bilingual('Все регионы','جميع المناطق')}</a></div></section>
<section class="portal-section emergency-prompt"><strong>112</strong><div><h2>${bilingual('Нужна срочная помощь?','هل تحتاج إلى مساعدة عاجلة؟')}</h2><p>${bilingual('Экстренные номера и короткие инструкции на двух языках.','أرقام الطوارئ وتعليمات قصيرة باللغتين.')}</p></div><a class="primary" href="emergency/emergency/">${bilingual('Открыть помощь','افتح صفحة الطوارئ')}</a></section><section class="portal-section portal-about"><div><p class="eyebrow">${bilingual('О проекте','عن المشروع')}</p><h2>${bilingual('Помогаем освоиться в России','نساعدك على التأقلم في روسيا')}</h2><p>${bilingual('Справочник создан для арабоязычных студентов любых вузов и регионов России. Мы собираем практические инструкции и ссылки на первичные источники.','أُعدّ هذا الدليل للطلاب الناطقين بالعربية في مختلف جامعات ومناطق روسيا. نجمع إرشادات عملية وروابط إلى المصادر الأصلية.')}</p></div><a href="about/">${bilingual('Подробнее о проекте','المزيد عن المشروع')}</a></section>`;
fs.writeFileSync(path.join(root,'index.html'), page({title:'Главная',description:'Практический справочник для арабоязычных студентов по всей России',depth:0,pagePath:'',content:home}));

const support = `<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><section class="support-panel"><div class="support-icon" aria-hidden="true">✉</div><h1>${bilingual('Мы всегда готовы вам помочь','نحن دائمًا على استعداد لمساعدتكم')}</h1><p data-language="ru">Если у вас возникли вопросы, связанные с обучением, проживанием или адаптацией в России, вы всегда можете обратиться к нам за консультацией по указанному адресу электронной почты.</p><p data-language="ar" hidden>إذا كانت لديكم أي استفسارات تتعلق بالدراسة أو الإقامة أو التأقلم مع الحياة في روسيا، يمكنكم دائمًا التواصل معنا للحصول على الاستشارة عبر البريد الإلكتروني الموضح أدناه.</p><p data-language="ru">Мы ценим ваше время и стремимся предоставлять точные, понятные и содержательные ответы.</p><p data-language="ar" hidden>نحن نقدّر وقتكم ونسعى إلى تقديم إجابات دقيقة وواضحة وشاملة.</p><p class="support-email"><a href="mailto:rusiam3ak@gmail.com" dir="ltr">rusiam3ak@gmail.com</a></p><div class="support-actions"><a class="primary" href="mailto:rusiam3ak@gmail.com">${bilingual('Написать нам','راسلونا')}</a><button type="button" id="copy-email">${bilingual('Скопировать адрес','نسخ العنوان')}</button></div><p id="copy-status" role="status"></p></section>`;
write('support',page({title:'Поддержка',description:'Свяжитесь с проектом Россия рядом',depth:1,pagePath:'support/',content:support}));
write('about',page({title:'О проекте',description:'Россия рядом — справочник для арабоязычных студентов по всей России',depth:1,pagePath:'about/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><article class="portal-article"><h1>${bilingual('О проекте','عن المشروع')}</h1><p data-language="ru">«Россия рядом» — двуязычный информационный справочник для арабоязычных студентов по всей России. Он помогает найти отправную точку по вопросам въезда, документов, учёбы, жилья, работы, здоровья и повседневной жизни. Сведения по регионам дополняют общие инструкции.</p><p data-language="ar" hidden>«روسيا معك» دليل معلوماتي ثنائي اللغة للطلاب الناطقين بالعربية في جميع أنحاء روسيا. يساعدك على البدء في مسائل الدخول والوثائق والدراسة والسكن والعمل والصحة والحياة اليومية. وتُكمّل المعلومات المحلية الإرشادات العامة.</p><p data-language="ru">Мы стремимся опираться на официальные и проверяемые источники. Правила и условия могут меняться; перед важным решением проверьте актуальную информацию в соответствующем учреждении.</p><p data-language="ar" hidden>نسعى إلى الاستناد إلى مصادر رسمية قابلة للتحقق. قد تتغير القواعد والشروط؛ تحقّق من المعلومات الحالية لدى الجهة المختصة قبل اتخاذ قرار مهم.</p><p><a href="../support/">${bilingual('Связаться с проектом','تواصل معنا')}</a></p></article>`}));

const faq = context.window.guideContent.faq;
const faqRows = faq.ru.map(([question,answer],i) => `<details><summary>${bilingual(question,faq.ar[i][0])}</summary><p data-language="ru">${escape(answer)}</p><p data-language="ar" hidden>${escape(faq.ar[i][1])}</p></details>`).join('');
write('faq',page({title:'Вопросы и ответы',description:'Частые вопросы студентов о жизни в России',depth:1,pagePath:'faq/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Вопросы и ответы','الأسئلة والأجوبة')}</h1><div class="faq-list">${faqRows}</div>`}));

const regionCards = regions.map(item => {const label=featuredRegionNames[item.id]||item.name;return `<a class="portal-card" href="${item.id}/" data-search="${escape([...item.name,...label].join(' '))}"><strong>${bilingual(...label)}</strong><span class="card-arrow" aria-hidden="true">↗</span></a>`}).join('');
write('regions',page({title:'Регионы России',description:'Местная информация по регионам России',depth:1,pagePath:'regions/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Регионы России','مناطق روسيا')}</h1><p>${bilingual('Выберите город или регион, чтобы открыть местные справочные ссылки и доступные сведения об обмене наличных.','اختر مدينة أو منطقة للاطلاع على المصادر المحلية والمعلومات المتاحة عن صرف النقد.')}</p><label class="region-search-label" for="region-query">${bilingual('Найти город или регион','ابحث عن مدينة أو منطقة')}</label><input id="region-query" type="search" autocomplete="off" placeholder="Москва, Казань, Уфа…"><div class="portal-grid region-grid">${regionCards}</div><p id="region-empty" hidden>${bilingual('Ничего не найдено. Попробуйте другое название.','لا توجد نتائج. جرّب اسمًا آخر.')}</p>`}));
for(const item of regions){
  const links=(item.links||[]).map(([ru,ar,url])=>`<li><a href="${escape(url)}">${bilingual(ru,ar)}</a></li>`).join('');
  const cash=(item.cash||[]).map(entry=>`<div class="regional-office"><h3>${bilingual(...entry.name)}</h3><p>${bilingual(entry.address,entry.addressAr||entry.address)}</p><p><a href="${escape(entry.bank)}">${bilingual('Сайт банка','موقع البنك')}</a> · <a href="${escape(entry.map)}">${bilingual('Открыть в Яндекс Картах','افتح في خرائط ياندكس')}</a></p></div>`).join('');
  const content=`<nav class="crumbs"><a href="../../">${bilingual('Главная','الرئيسية')}</a> / <a href="../">${bilingual('Регионы','المناطق')}</a></nav><h1>${bilingual(...item.name)}</h1><p>${bilingual('Сверяйте часы работы, наличие услуги и текущие условия перед визитом.','تحقّق من ساعات العمل وتوفر الخدمة والشروط الحالية قبل الزيارة.')}</p><h2>${bilingual('Местные источники','مصادر محلية')}</h2><ul class="regional-links">${links}</ul><h2>${bilingual('Обмен наличных','صرف النقد')}</h2>${cash||`<p>${bilingual('Проверенных карточек касс пока нет.','لا تتوفر بيانات مؤكدة عن مكاتب الصرف حاليًا.')}</p>`}`;
  write(`regions/${item.id}`,page({title:item.name[0],description:`Справочная информация: ${item.name[0]}`,depth:2,pagePath:`regions/${item.id}/`,content}));
}

const searchIndex = topics.map(topic=>({title:topic.ru[0],titleAr:topic.ar[0],description:summary(topic.ru[1]),descriptionAr:summary(topic.ar[1]),text:searchTerms(topic.ru[1]),textAr:searchTerms(topic.ar[1]),keys:topic.keys||[],category:groupOf(topic.id).title,url:linkOf(topic.id)}));
fs.writeFileSync(path.join(root,'search-index.json'),JSON.stringify(searchIndex));
write('search',page({title:'Поиск',description:'Поиск по справочнику Россия рядом',depth:1,pagePath:'search/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Поиск по справочнику','البحث في الدليل')}</h1><form id="portal-search" role="search"><label for="portal-query">${bilingual('Ваш вопрос','سؤالك')}</label><div class="portal-search-row"><input id="portal-query" type="search" autocomplete="off"><button type="submit">${bilingual('Найти','بحث')}</button></div></form><div id="portal-results" aria-live="polite"></div>`}));
const mapCategories=[['Халяльные рестораны','مطاعم حلال','халяльный ресторан'],['Халяльные магазины','متاجر حلال','халяльный магазин'],['Арабские продукты','منتجات عربية','арабский продуктовый магазин'],['Супермаркеты','سوبرماركت','супермаркет'],['Студенческие столовые','مطاعم الطلاب','студенческая столовая'],['Мечети','المساجد','мечеть'],['Молитвенные комнаты','غرف الصلاة','молитвенная комната'],['Аптеки','الصيدليات','аптека'],['Больницы','المستشفيات','больница'],['Банки и банкоматы','البنوك والصرافات','банк банкомат'],['Университеты','الجامعات','университет']];
write('maps',page({title:'Поиск мест на карте',description:'Ищите полезные места в Яндекс Картах по своему региону',depth:1,pagePath:'maps/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Поиск мест на карте','البحث عن أماكن على الخريطة')}</h1><p>${bilingual('Выберите регион или впишите город, затем категорию. Поиск откроется в Яндекс Картах. Сведения о заведениях и халяльной сертификации уточняйте на месте.','اختر منطقة أو اكتب مدينة، ثم اختر الفئة. ستفتح نتائج البحث في خرائط ياندكس. تحقّق من معلومات الأماكن وشهادات الحلال بنفسك.')}</p><div class="map-form"><label for="map-region">${bilingual('Регион','المنطقة')}</label><select id="map-region"><option value="">${bilingual('Вся Россия','جميع أنحاء روسيا')}</option>${regionOptions}</select><label for="map-city">${bilingual('Город','المدينة')}</label><input id="map-city" type="search" list="map-city-list" maxlength="80" autocomplete="off" placeholder="Москва"><datalist id="map-city-list">${cityOptions}</datalist><p class="map-city-hint">${bilingual('Начните вводить город или выберите его из списка. Сначала показаны Москва, Казань, Санкт-Петербург, Уфа и города республик.','ابدأ بكتابة المدينة أو اخترها من القائمة. تظهر موسكو وقازان وسانت بطرسبرغ وأوفا ومدن الجمهوريات أولاً.')}</p><label for="map-category">${bilingual('Что ищете?','ما الذي تبحث عنه؟')}</label><select id="map-category">${mapCategories.map(([ru,ar,query])=>`<option value="${escape(query)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</option>`).join('')}</select><a id="map-open" class="primary" href="https://yandex.ru/maps/?text=%D0%BC%D0%B5%D1%87%D0%B5%D1%82%D1%8C" target="_blank" rel="noopener noreferrer">${bilingual('Открыть в Яндекс Картах','افتح في خرائط ياندكس')}</a></div><p>${bilingual('Для динамического встроенного поиска Яндекс Карт нужен API-ключ. Эта страница использует официальные поисковые ссылки без ключа и без платного тарифа.','يتطلب البحث الديناميكي المضمّن مفتاح API لخرائط ياندكس. تستخدم هذه الصفحة روابط البحث الرسمية دون مفتاح أو خدمة مدفوعة.')}</p>`}));
const urls=['',...groups.map(g=>`${g.slug}/`),...topics.map(t=>linkOf(t.id)),'regions/',...regions.map(r=>`regions/${r.id}/`),'faq/','support/','search/','maps/','about/'];
fs.writeFileSync(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>https://l3rez133758.github.io/dalil3arabi/${url}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(root,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: https://l3rez133758.github.io/dalil3arabi/sitemap.xml\n');
console.log(`Generated home, ${groups.length} categories, ${topics.length} articles, ${regions.length} regions and support/search/FAQ pages`);
