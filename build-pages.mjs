import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { cover } from './artwork.mjs';
import { extras, foodServices } from './portal-extra.mjs';
import { renderMapPage } from './map-page.mjs';
import { renderRegionPage } from './regional-page.mjs';
import { generateArabicPages } from './generate-ar.mjs';
import { faqExtra, faqProject } from './faq-extra.mjs';
import { embassyRoute, embassyTitle, renderEmbassies, embassySearchMissions } from './embassy-directory.mjs';
import { phraseGroups } from './phrasebook.mjs';
import { articleReviews, standaloneArticleSummaries } from './article-review.mjs';
import { legacyArticlePage, legacyArticleRoutes, legacyDistPage, legacyDistRoutes } from './portal-compat.mjs';
import { lastContentUpdate, formatReleaseDate } from './site-release.mjs';

const root = path.resolve(process.env.PORTAL_OUTPUT_ROOT || '.');
const assetVersion=createHash('sha256').update(fs.readFileSync(path.join(root,'portal.css'))).update(fs.readFileSync(path.join(root,'portal.js'))).digest('hex').slice(0,12);
const context = vm.createContext({ window: {} });
for (const file of ['content.js', 'arrival-housing.js', 'arabic-copy.js', 'mosques.js', 'regions.js', 'region-directory.js', 'regional-profiles.js', 'rent-prices.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

const topics = [...context.window.guideContent.topics, ...extras.map(item => ({ ...item, format: 'markdown' }))];
topics.find(item=>item.id==='delivery').keys.push(...Object.values(foodServices).flat().map(([name])=>name));
const featuredRegionIds = ['moscow-city','tatarstan','petersburg','bashkortostan','chechnya','dagestan','ingushetia','kabardino-balkaria','karachay-cherkessia','adygea','north-ossetia'];
const regions = context.window.guideRegions.filter(item => item.id !== 'sevastopol').sort((a,b) => {
  const rank = id => featuredRegionIds.includes(id) ? featuredRegionIds.indexOf(id) : featuredRegionIds.length;
  return rank(a.id)-rank(b.id);
});
const visaCountries = context.window.guideVisaCountries;
const visaTerms = context.window.guideVisaTerms;
const rentPrices = context.window.guideRentPrices;
const regionalProfiles = context.window.guideRegionalProfiles;
const SITE_URL = 'https://dalilrussia.com';
const SOCIAL_IMAGE_URL = `${SITE_URL}/social-preview.png`;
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
const topicIcons = {
  embassies: '<path d="M4 21h16M6 20v-9h12v9M4 11l8-4 8 4M9 14v4m6-4v4M12 7V2l6 1-6 2"/>',
  arrival: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M5 12h14M11 11v2h2v-2"/>',
  documents: '<path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h4M9 12h6M9 16h6"/>',
  education: '<path d="m2 9 10-5 10 5-10 5L2 9ZM6 11v6c4 3 8 3 12 0v-6M22 9v7"/>',
  housing: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9ZM9 21v-7h6v7"/>',
  career: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c5 3 13 3 18 0M11 14h2"/>',
  finance: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M7 16h4"/>',
  mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  transport: '<rect x="5" y="3" width="14" height="16" rx="2"/><path d="M5 12h14M8 16h2m4 0h2M8 19v2m8-2v2M8 7h8"/>',
  food: '<path d="M3 12h18c0 5-4 9-9 9s-9-4-9-9ZM5 9h14M8 4v3m4-4v4m4-3v3"/>',
  shopping: '<path d="M5 8h14l1 13H4L5 8ZM9 9V6a3 3 0 0 1 6 0v3"/>',
  daily: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7m-3.5-3.5h7"/>',
  health: '<path d="M20.8 5.6a5.3 5.3 0 0 0-7.5 0L12 6.9l-1.3-1.3a5.3 5.3 0 0 0-7.5 7.5L12 22l8.8-8.9a5.3 5.3 0 0 0 0-7.5ZM12 10v7m-3.5-3.5h7"/>',
  culture: '<path d="M4 21V10l8-6 8 6v11H4ZM9 21v-6a3 3 0 0 1 6 0v6M2 21h20M12 2v2"/>',
  emergency: '<path d="M12 3a5 5 0 0 0-5 5v3c0 2-1 4-3 6h16c-2-2-3-4-3-6V8a5 5 0 0 0-5-5ZM9 20h6M12 6v5m-2.5-2.5h5"/>',
  phrases: '<path d="M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5"/>'
};
const topicIcon = slug => `<svg class="topic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${topicIcons[slug]}</svg>`;
const categoryIcons = {
  arrivalStudy: '<path d="M12 5c-2.5-1.6-5.5-1.8-9-1v15c3.5-.8 6.5-.6 9 1 2.5-1.6 5.5-1.8 9-1V4c-3.5-.8-6.5-.6-9 1ZM12 5v15"/><path d="m15 10 2 2 3-3"/>',
  life: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6ZM9 4v14m6-12v14"/><path d="M13 11a2 2 0 1 1 4 0c0 1.4-2 3.5-2 3.5S13 12.4 13 11Z"/>',
  moneyWork: '<path d="M3 20h18M5 17v-5h4v5m2 0V8h4v9m2 0V5h4v12"/><circle cx="5" cy="5" r="2"/>',
  cultureTraditions: '<path d="M12 4c2.5 0 4 2.5 4 5 2.5 0 5 1.5 5 4s-2.5 4-5 4c0 2.5-1.5 5-4 5s-4-2.5-4-5c-2.5 0-5-1.5-5-4s2.5-4 5-4c0-2.5 1.5-5 4-5Z"/><circle cx="12" cy="13" r="2"/>',
  healthSafety: '<path d="M12 2 4 5v6c0 5 3.2 8.6 8 11 4.8-2.4 8-6 8-11V5l-8-3Z"/><path d="M12 7v9m-4.5-4.5h9"/>'
};
const categoryIcon = name => `<svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${categoryIcons[name]}</svg>`;
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const summary = value => String(value).replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[#*|`]/g,' ').replace(/\s+/g,' ').trim().slice(0,155);
const searchTerms = value => [...new Set(String(value).replace(/https?:\/\/[^\s)]+/g,' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(word=>word.length>2))].join(' ');
const footerFlags = `<img src="russia-flag.svg" alt="Россия / روسيا">${visaCountries.map(([ru,ar,,flag])=>`<img src="flags/${flag}.svg" alt="${escape(ru)} / ${escape(ar)}" loading="lazy">`).join('')}`;
const inline = value => escape(value)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
  .replace(/\[([^\]]+)\]\((\.\.\/\.\.\/[a-z][a-z0-9/-]*\/(?:#[a-z0-9-]+)?)\)/g, '<a href="$2">$1</a>')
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
  return id === group.slug || (group.ids.length === 1 && !Object.hasOwn(standaloneArticleSummaries,id))
    ? `${group.slug}/`
    : `${group.slug}/${id}/`;
};
const bilingual = (ru, ar, tag = 'span') => `<${tag} data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</${tag}>`;
const russianPhrases = html => html.split(/(<[^>]+>)/g).map(part => part.startsWith('<') ? part : part.replace(/«([^»]*[А-Яа-яЁё][^»]*)»/g, (_match, phrase) => `<span class="ru-phrase" lang="ru" dir="ltr"><bdi>«${phrase}»</bdi><button type="button" class="copy-phrase" aria-label="نسخ العبارة الروسية" data-phrase="${escape(phrase)}">نسخ</button></span>`)).join('');
const emergencyByTopic = {
  health: [[103,'Скорая помощь','الإسعاف'],[112,'Единая служба спасения','خدمة الطوارئ الموحدة']],
  safety: [[102,'Полиция','الشرطة'],[112,'Единая служба спасения','خدمة الطوارئ الموحدة']]
};
const currencyExchangeMapCategory = ['Обмен валюты','صرف العملات','обмен валюты'];
const articleMapCategories = {
  health: [['Больницы и клиники','المستشفيات والعيادات','больница'],['Аптеки','الصيدليات','аптека']],
  safety: [['Отделы полиции','أقسام الشرطة','отдел полиции'],['Юридическая помощь','مساعدة قانونية','юридическая консультация']],
  education: [['Университеты','الجامعات','университет']],
  housing: [['Общежития','السكنات الجامعية','студенческое общежитие'],['Аренда жилья','إيجار السكن','аренда квартиры']],
  money: [['Банки и банкоматы','البنوك والصرافات','банк банкомат'],currencyExchangeMapCategory],
  delivery: [['Продуктовые магазины','متاجر المواد الغذائية','супермаркет'],['Халяльные рестораны','مطاعم حلال','халяльный ресторан']],
  halal: [['Халяльные рестораны','مطاعم حلال','халяльный ресторан'],['Халяльные магазины','متاجر حلال','халяльный магазин']],
  'student-food': [['Студенческие столовые','مطاعم الطلاب','студенческая столовая'],['Продуктовые магазины','متاجر المواد الغذائية','супермаркет']],
  culture: [['Мечети и молитвенные комнаты','المساجد وغرف الصلاة','мечеть']],
  mosques: [['Мечети и молитвенные комнаты','المساجد وغرف الصلاة','мечеть']],
  documents: [['Миграционные подразделения МВД','إدارات الهجرة','отдел по вопросам миграции МВД'],['МФЦ «Мои документы»','مراكز الخدمات МФЦ','МФЦ мои документы']],
  visa: [['Миграционные подразделения МВД','إدارات الهجرة','отдел по вопросам миграции МВД'],['МФЦ «Мои документы»','مراكز الخدمات МФЦ','МФЦ мои документы']]
};
const relatedIds = {
  visa:['documents','housing'],documents:['visa','mobile'],education:['community','housing'],community:['education','work'],housing:['documents','money'],
  work:['jobs','documents'],jobs:['work','education'],money:['housing','mobile'],mobile:['documents','money'],transport:['taxi','scooters'],taxi:['transport','mobile'],scooters:['transport','safety'],
  delivery:['halal','student-food'],halal:['delivery','mosques'], 'student-food':['delivery','halal'],marketplaces:['delivery','money'],apps:['mobile','transport'],
  health:['safety','documents'],safety:['emergency','health'],culture:['mosques','halal'],mosques:['culture','halal'],emergency:['health','safety']
};
function page({ title, description, depth, content, pagePath, faqEntries=[] }) {
  const up = '../'.repeat(depth);
  const canonical = `${SITE_URL}/${pagePath}`;
  const displayTitle = pagePath === '' ? 'Россия рядом — путеводитель по учёбе и жизни в России' : `${title} · Россия рядом | روسيا معك`;
  const tabTitle = pagePath === '' ? 'Россия рядом' : displayTitle;
  const webPage={ '@type':faqEntries.length?'FAQPage':'WebPage', '@id':`${canonical}#webpage`,name:title,description,url:canonical,inLanguage:'ru',isPartOf:{'@id':`${SITE_URL}/#website`} };
  if(faqEntries.length)webPage.mainEntity=faqEntries.map(item=>({'@type':'Question',name:item.ru[0],acceptedAnswer:{'@type':'Answer',text:item.ru[1]}}));
  const graph=[webPage];
  if(pagePath==='')graph.push({'@type':'WebSite','@id':`${SITE_URL}/#website`,name:'Россия рядом | روسيا معك',alternateName:'Dalil Russia',url:`${SITE_URL}/`,inLanguage:['ru','ar']},{'@type':'Organization',name:'Dalil Russia',url:`${SITE_URL}/`,email:'info@dalilrussia.com'});
  if(pagePath.startsWith('regions/')||groups.some(group=>pagePath===`${group.slug}/`||pagePath.startsWith(`${group.slug}/`)))graph.push({'@type':'Article',headline:title,description,inLanguage:'ru',mainEntityOfPage:{'@id':webPage['@id']}});
  const schema=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="ru" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(tabTitle)}</title><meta name="description" content="${escape(description)}">${pagePath === 'search/' ? '<meta name="robots" content="noindex,follow">' : ''}
<link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="ru" href="${canonical}"><link rel="alternate" hreflang="ar" href="${SITE_URL}/ar/${pagePath}"><link rel="alternate" hreflang="x-default" href="${canonical}"><meta property="og:type" content="website"><meta property="og:site_name" content="Россия рядом | روسيا معك"><meta property="og:title" content="${escape(displayTitle)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${SOCIAL_IMAGE_URL}"><meta property="og:image:secure_url" content="${SOCIAL_IMAGE_URL}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="2400"><meta property="og:image:height" content="1260"><meta property="og:image:alt" content="Россия рядом · روسيا معك · Dalil Russia · دليل روسيا"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escape(displayTitle)}"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="${SOCIAL_IMAGE_URL}"><script type="application/ld+json">${schema}</script>
${pagePath === '' ? `<link rel="icon" href="${up}favicon.svg?v=2" type="image/svg+xml"><link rel="icon" href="${up}favicon-120.png?v=2" type="image/png" sizes="120x120"><link rel="apple-touch-icon" href="${up}apple-touch-icon.png?v=2" sizes="180x180">` : `<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">`}<link rel="stylesheet" href="${up}style.css"><link rel="stylesheet" href="${up}portal.css?v=${assetVersion}">${content.includes('<picture class="editorial-art ') ? `<link rel="stylesheet" href="${up}section-art/artwork.css">` : ''}
<script>try{document.documentElement.dataset.theme=localStorage.getItem('guide-theme')||((matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light')}catch{}</script>
<script defer src="${up}portal.js?v=${assetVersion}"></script>${pagePath===''?'<script src="intro-loader.js?v=5"></script>':''}</head>
<body><a class="skip" href="#main">${bilingual('Перейти к содержанию','انتقل إلى المحتوى')}</a><header class="site-header"><div class="wrap portal-header">
<a class="wordmark" href="${up}">Россия рядом <span lang="ar">/ روسيا معك</span></a><nav aria-label="Навигация"><a href="${up}"${pagePath===''?' aria-current="page"':''}>${bilingual('Главная','الرئيسية')}</a><a href="${up}regions/"${pagePath.startsWith('regions/')?' aria-current="page"':''}>${bilingual('Регионы','المناطق')}</a><a href="${up}maps/"${pagePath==='maps/'?' aria-current="page"':''}>${bilingual('Карты','الخرائط')}</a><a href="${up}faq/"${pagePath==='faq/'?' aria-current="page"':''}>${bilingual('Вопросы','الأسئلة')}</a><a href="${up}support/"${pagePath==='support/'?' aria-current="page"':''}>${bilingual('Поддержка','الدعم')}</a><a class="emergency-nav" href="${up}emergency/"${pagePath.startsWith('emergency/')?' aria-current="page"':''}>${bilingual('Экстренная помощь','الطوارئ')}</a></nav>
<div class="portal-controls"><a id="portal-language" href="/ar/${pagePath}" aria-label="Сменить язык">العربية</a><button type="button" id="portal-theme" aria-label="Сменить тему">◐</button></div></div></header>
<main class="wrap portal-main" id="main">${content}</main><footer class="site-footer" id="site-footer"><div class="wrap footer-sheet"><div class="footer-directory">
  <div class="footer-identity"><img src="${up}favicon.svg" width="48" height="48" alt=""><div><p class="footer-brand"><bdi lang="ru">Россия рядом</bdi><span aria-hidden="true">|</span><bdi lang="ar">روسيا معك</bdi></p>
  <p>${bilingual('Справочник для арабоязычных студентов по всей России','دليل للطلاب الناطقين بالعربية في جميع أنحاء روسيا')}</p></div></div>
  <section>${bilingual('О проекте','عن المشروع','h2')}<ul>
  <li><a href="${up}about/">${bilingual('О нас','من نحن')}</a></li>
  <li><a href="${up}support/">${bilingual('Связаться с нами','تواصل معنا')}</a></li>
  <li><a class="report-error" href="${up}support/?topic=site-error">${bilingual('Сообщить об ошибке','الإبلاغ عن خطأ')}</a></li>
  <li><a href="${up}support/"><bdi dir="ltr">info@dalilrussia.com</bdi></a></li></ul></section>
  <section>${bilingual('Правовая информация','معلومات قانونية','h2')}<ul><li><a href="/section-art/CREDITS.txt">${bilingual('Источники иллюстраций','مصادر الصور')}</a></li></ul></section>
</div></div><div class="wrap footer-notes"><p class="portal-disclaimer">${bilingual('Материалы носят справочный характер. Проверяйте действующие правила и условия в официальных источниках перед принятием решения.','المواد للإرشاد العام. تحقّق من القواعد والشروط الحالية لدى المصادر الرسمية قبل اتخاذ القرار.')}</p><p class="portal-copyright">${bilingual('© 2026 Dalil Russia. Права на оригинальные материалы проекта защищены; права на сторонние материалы принадлежат их правообладателям.','© 2026 Dalil Russia. حقوق المواد الأصلية للمشروع محفوظة، وحقوق مواد الجهات الأخرى محفوظة لأصحابها.')}</p><div class="portal-footer-flags">${footerFlags.replaceAll('src="','src="'+up)}</div><p class="portal-authorship">${bilingual('Сайт создали студенты Президентской академии (РАНХиГС) в рамках модуля «Обучение служением».','أنشأ هذا الموقع طلاب الأكاديمية الرئاسية الروسية (RANEPA) ضمن وحدة «التعلّم من خلال خدمة المجتمع».')}</p></div></footer><button id="back-to-top" class="back-to-top" type="button" aria-label="Наверх" title="Наверх" aria-hidden="true" tabindex="-1"><span aria-hidden="true">↑</span></button></body></html>`;
}
function write(route, html) {
  const directory = path.join(root, route);
  fs.mkdirSync(directory, { recursive: true });
  const externalInNewTab = html.replace(/<a\b([^>]*)>/g, (match, attrs) => {
    if (!/\bhref="https?:\/\//i.test(attrs) || /\btarget=/.test(attrs)) return match;
    return `<a${attrs} target="_blank"${/\brel=/.test(attrs)?'':' rel="noopener noreferrer"'}>`;
  });
  const withImageSizes=externalInNewTab.replace(/<img\b([^>]*?)>/g,(match,attrs)=>{
    if(/\bwidth=/.test(attrs)&&/\bheight=/.test(attrs))return match;
    const name=attrs.match(/\bsrc="([^"]+)"/)?.[1]||'';
    const [width,height]=/hero-campus/.test(name)?[1536,1024]:/section-art/.test(name)?[1200,800]:[34,23];
    return `<img${attrs} width="${width}" height="${height}">`;
  });
  fs.writeFileSync(path.join(directory, 'index.html'), withImageSizes);
}
function articleOnCategory(group,id,html) {
  const overview=standaloneArticleSummaries[id];
  if (overview && linkOf(id) !== `${group.slug}/`) {
    const topic=topics.find(item=>item.id===id);
    return `<section class="portal-topic portal-article" id="${escape(id)}"><h2>${bilingual(topic.ru[0],topic.ar[0])}</h2><p>${bilingual(...overview)}</p><p><a href="${id}/">${bilingual('Читать инструкцию','اقرأ الدليل')}</a></p></section>`;
  }
  const article=html.match(/<article class="portal-article">([\s\S]*?)<\/article>/)?.[1];
  if (!article) throw new Error(`Article markup missing: ${id}`);
  const withSectionTitle=article.replace(/<h1([^>]*)>([\s\S]*?)<\/h1>/, id === 'emergency' ? '' : '<h2$1>$2</h2>');
  const rebased=withSectionTitle.replace(/\b(href|src)="(\.\.\/[^\"]*)"/g, (_match,attr,value) => {
    const target=new URL(value,`https://example.invalid/${group.slug}/${id}/`);
    const relative=path.posix.relative(`${group.slug}/`,target.pathname.slice(1));
    return `${attr}="${relative}${target.pathname.endsWith('/')&&!relative.endsWith('/')?'/':''}${target.search}${target.hash}"`;
  });
  return `<section class="portal-topic"${id === 'emergency' ? '' : ` id="${escape(id)}"`}>${rebased}</section>`;
}
// Render matching anchored sections once so deep links work in either language.
function articleBody(topic) {
  const formatted = topic.format === 'markdown';
  const sections = text => formatted ? text.split(/\n\n(?=### [^\n]+ \{#[a-z0-9-]+\}(?:\n|$))/) : [text];
  const ru = sections(topic.ru[1]), ar = sections(topic.ar[1]);
  if (ru.length !== ar.length) throw new Error('Unpaired sections: ' + topic.id);
  const marker = /^(### [^\n]+) \{#([a-z0-9-]+)\}(?=\n|$)/;
  return ru.map((part, i) => {
    const id = part.match(marker)?.[2];
    if (id !== ar[i].match(marker)?.[2]) throw new Error('Unpaired anchor: ' + topic.id);
    const html = `<div data-language="ru">${body(part.replace(marker, '$1'), formatted)}</div><div data-language="ar" hidden>${russianPhrases(body(ar[i].replace(marker, '$1'), formatted))}</div>`;
    return id ? `<section id="${id}">${html}</section>` : html;
  }).join('');
}
function reviewSection(id) {
  const review=articleReviews[id];
  if (!review) return '';
  const date=review.date.split('-').reverse().join('.');
  return `<section class="regional-sources"><h2>${bilingual('Источники и дата проверки','المصادر وتاريخ التحقق')}</h2><p>${bilingual('Проверено','تاريخ التحقق')} <time datetime="${review.date}">${date}</time></p><ul>${review.sources.map(([url,ru,ar])=>`<li><a href="${escape(url)}">${bilingual(ru,ar)}</a></li>`).join('')}</ul></section>`;
}
const articleNotices={
  visa:['Условия въезда и учебной визы зависят от гражданства, документа, цели и срока поездки. Перед покупкой билета проверьте требования в консульстве России и принимающем вузе. Сайт не оформляет визы.','تختلف شروط الدخول وتأشيرة الدراسة بحسب الجنسية ووثيقة السفر والغرض من الرحلة ومدتها. تحقّق من المتطلبات لدى القنصلية الروسية والجامعة المستقبِلة قبل شراء التذكرة. الموقع لا يصدر التأشيرات.'],
  documents:['Сроки и перечень процедур зависят от вашего статуса и могут измениться. Сверяйте их с подразделением МВД, принимающей стороной и международным отделом вуза; этот материал не заменяет индивидуальную юридическую консультацию.','تختلف المواعيد والإجراءات بحسب وضعك القانوني وقد تتغير. تحقّق منها لدى إدارة الهجرة والجهة المستقبِلة والمكتب الدولي في جامعتك؛ ولا يغني هذا الدليل عن استشارة قانونية لحالتك.'],
  work:['Право на работу зависит от основания пребывания, формы и программы обучения. До заключения договора проверьте условия в вузе и у работодателя; справочник не подтверждает ваше индивидуальное право на работу.','يعتمد حق العمل على أساس إقامتك ونوع دراستك وبرنامجها. تحقّق من الشروط لدى جامعتك وصاحب العمل قبل توقيع العقد؛ ولا يؤكد هذا الدليل أهليتك الفردية للعمل.'],
  mobile:['Порядок оформления SIM-карты для иностранного гражданина зависит от действующих правил идентификации. Уточните список документов и шаги у оператора связи перед визитом.','تعتمد إجراءات إصدار شريحة الهاتف للأجنبي على قواعد التحقق من الهوية السارية. تأكد من الوثائق والخطوات المطلوبة لدى شركة الاتصالات قبل زيارتها.'],
  health:['Информация помогает сориентироваться в медицинских услугах и не заменяет осмотр врача. Покрытие и стоимость лечения зависят от полиса и условий клиники; при угрозе жизни звоните 103 или 112.','تساعدك المعلومات على الوصول إلى الخدمات الطبية ولا تحل محل فحص الطبيب. تعتمد التغطية والتكلفة على وثيقة التأمين وشروط العيادة؛ وعند وجود خطر على الحياة اتصل بالرقم 103 أو 112.'],
  money:['Условия открытия счёта, переводов и обмена валюты зависят от банка, страны и действующих ограничений. Проверяйте тарифы, курс и доступность операции в банке до её совершения.','تختلف شروط فتح الحساب والتحويل وصرف العملات بحسب البنك والبلد والقيود السارية. تحقّق من الرسوم وسعر الصرف وإتاحة العملية لدى البنك قبل تنفيذها.'],
  housing:['Цены в объявлениях и таблицах — ориентиры, а не предложение аренды или гарантия стоимости. До оплаты проверьте собственника, документы на жильё и условия письменного договора.','الأسعار في الإعلانات والجداول تقديرية وليست عرضًا للإيجار أو ضمانًا للسعر. تحقّق من المالك ووثائق السكن وشروط العقد المكتوب قبل الدفع.']
};
const emergencyBlock = `<div class="emergency-callout" id="emergency"><a href="tel:112">${bilingual('Позвонить 112','اتصل على 112')}</a><p>${bilingual('Сообщите, что произошло, точный адрес и есть ли пострадавшие. Отвечайте на вопросы диспетчера и завершайте звонок только после его указания.','اذكر ما حدث والعنوان الدقيق وما إذا كان هناك مصابون. أجب عن أسئلة الموظف ولا تُنهِ المكالمة قبل أن يخبرك بذلك.')}</p><div class="emergency-numbers"><a href="tel:101">101 — ${bilingual('пожарные','الإطفاء')}</a><a href="tel:102">102 — ${bilingual('полиция','الشرطة')}</a><a href="tel:103">103 — ${bilingual('скорая помощь','الإسعاف')}</a><a href="tel:104">104 — ${bilingual('газовая служба','طوارئ الغاز')}</a></div><p>${bilingual('Фразы для звонка: «Мне нужна помощь»; «Адрес: …»; «Есть пострадавшие».','عبارات للمكالمة: «Мне нужна помощь» أي أحتاج إلى مساعدة؛ «Адрес: …» أي العنوان؛ «Есть пострадавшие» أي يوجد مصابون.')}</p><p><a href="https://mchs.gov.ru/deyatelnost/bezopasnost-grazhdan/kak-pravilno-vyzvat-skoruyu_5">${bilingual('Рекомендации МЧС России','إرشادات وزارة الطوارئ الروسية')}</a></p></div>`;
for (const group of groups) {
  const categoryArticles = [];
  for (const id of group.ids) {
    const topic = topics.find(item => item.id === id);
    const visaTable = id === 'visa' ? `<h2>${bilingual('Условия краткого въезда по гражданству','شروط الزيارة القصيرة بحسب الجنسية')}</h2><p>${bilingual('В таблице приведены условия для обычных паспортов. При повторном въезде учитывайте дни предыдущих безвизовых поездок в пределах указанного периода. Выезд не обнуляет суммарный лимит. Для учёбы уточните порядок въезда и визу в консульстве и вузе.','يوضّح الجدول الشروط لحاملي جوازات السفر العادية. عند تكرار الدخول، احسب أيام الزيارات السابقة دون تأشيرة ضمن الفترة المحدّدة. مغادرة روسيا لا تعيد احتساب الحدّ الإجمالي من الصفر. للدراسة، تحقّق من إجراءات الدخول والتأشيرة لدى القنصلية والجامعة.')}</p><div class="table-wrap"><table><thead><tr><th>${bilingual('Страна','الدولة')}</th><th>${bilingual('Краткий въезд','الزيارة القصيرة')}</th></tr></thead><tbody>${visaCountries.map(([ru,ar,status,flag]) => `<tr><td><img class="country-flag" src="../../flags/${flag}.svg" alt=""> ${bilingual(ru,ar)}</td><td>${bilingual(...visaTerms[status])}</td></tr>`).join('')}</tbody></table></div>` : '';
    const rentTable = id === 'housing' ? `<h2>${bilingual('Ориентиры аренды по городам','أسعار تقريبية للإيجار حسب المدينة')}</h2><p>${bilingual('Средние ставки из объявлений за разные месяцы 2026 года. В выборку квартир до 32 м² входят студии и небольшие однокомнатные квартиры. Фактическая цена зависит от района, состояния и условий договора.','هذه متوسطات الإيجار في إعلانات منشورة في أشهر مختلفة من 2026. تشمل عينة الشقق حتى 32 م² الاستوديوهات والشقق الصغيرة ذات الغرفة الواحدة. يختلف السعر الفعلي بحسب الحي والحالة وشروط العقد.')}</p><div class="table-wrap"><table><thead><tr><th>${bilingual('Город','المدينة')}</th><th>${bilingual('Комната, ₽/мес.','غرفة، روبل/شهر')}</th><th>${bilingual(`${rentPrices.smallApartment.label[0]}, ₽/мес.`,`${rentPrices.smallApartment.label[1]}، روبل/شهر`)}<br><small>${bilingual(...rentPrices.smallApartment.sampleMonth)}</small></th><th>${bilingual('1-комн., ₽/мес.','شقة بغرفة، روبل/شهر')}</th></tr></thead><tbody>${rentPrices.cities.map(([ru,ar,room,smallApartment,one]) => `<tr><td>${bilingual(ru,ar)}</td><td>${room??'—'}</td><td>${smallApartment??'—'}</td><td>${one??'—'}</td></tr>`).join('')}</tbody></table></div><p>${rentPrices.sources.map((url,i)=>`<a href="${escape(url)}">${bilingual('Источник','المصدر')} ${i+1}</a>`).join(' · ')}</p>` : '';
    const mapLink = articleMapCategories[id] ? `<nav class="article-maps" aria-label="${escape(group.title[0])}"><h2>${bilingual('Полезные места на карте','أماكن مفيدة على الخريطة')}</h2>${articleMapCategories[id].map(([ru,ar,query])=>`<a data-map-category="${escape(query)}" href="../../maps/?category=${encodeURIComponent(query)}">${bilingual(ru,ar)}</a>`).join('')}</nav>` : '';
    const serviceCards = id === 'delivery' ? Object.entries(foodServices).map(([kind,items])=>`<h2>${bilingual(kind==='groceries'?'Продукты и супермаркеты':'Готовая еда',kind==='groceries'?'البقالة والسوبرماركت':'الوجبات الجاهزة')}</h2><div class="portal-grid service-grid">${items.map(([name,url])=>`<a class="portal-card service-card" href="${escape(url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(name)}</strong><small>${bilingual(kind==='groceries'?'Продукты и магазины':'Рестораны и блюда',kind==='groceries'?'منتجات ومتاجر':'مطاعم ووجبات')}</small><span>${bilingual('Официальный сайт','الموقع الرسمي')}</span></a>`).join('')}</div>`).join('')+`<p>${bilingual('Доступность, ассортимент, оплата и условия доставки зависят от города, адреса и времени. Проверьте их на официальном сайте перед заказом.','يختلف التوفر والتشكيلة والدفع وشروط التوصيل بحسب المدينة والعنوان والوقت. راجع الموقع الرسمي قبل الطلب.')}</p>` : '';
    const contextNumbers = emergencyByTopic[id] ? `<aside class="article-emergency"><strong>${bilingual('Если нужна срочная помощь','إذا احتجت إلى مساعدة عاجلة')}</strong><div>${emergencyByTopic[id].map(([number,ru,ar])=>`<a href="tel:${number}">${number} · ${bilingual(ru,ar)}</a>`).join('')}</div></aside>` : '';
    const scopeNotice=articleNotices[id]?`<aside class="article-scope-note">${bilingual(...articleNotices[id])}</aside>`:'';
    const related = (relatedIds[id]||[]).map(other=>topics.find(item=>item.id===other)).filter(Boolean);
    const article = `<nav class="crumbs"><a href="../../">${bilingual('Главная','الرئيسية')}</a> / <a href="../">${bilingual(...group.title)}</a></nav><article class="portal-article">
<h1 data-ru="${escape(topic.ru[0])}" data-ar="${escape(topic.ar[0])}">${escape(topic.ru[0])}</h1>
${contextNumbers}${scopeNotice}${id === 'emergency' || id === 'documents' ? `<p><a href="../../${embassyRoute}">${bilingual('Потеряли паспорт? Найдите консульство своей страны','فقدت جواز سفرك؟ اعثر على قنصلية بلدك')}</a></p>` : ''}
${articleBody(topic)}
${id === 'culture' ? `<p class="phrasebook-article-link"><a href="../../phrases/">${bilingual('Базовые фразы на русском для первых дней','عبارات روسية أساسية للأيام الأولى')}</a></p>` : ''}
${visaTable}${rentTable}${serviceCards}${mapLink}
${reviewSection(id)}
${topic.action && id !== 'emergency' ? `<a class="primary" href="${escape(topic.action[2])}">${bilingual(topic.action[0],topic.action[1])}</a>` : ''}
<nav class="related"><p>${bilingual('По теме','مواد ذات صلة')}</p>${related.map(found=>`<a href="../../${linkOf(found.id)}">${bilingual(found.ru[0],found.ar[0])}</a>`).join('')}</nav>
<p class="article-support"><a href="../../support/">${bilingual('Не нашли ответ на свой вопрос? Мы всегда готовы помочь.','لم تجد إجابة عن سؤالك؟ نحن دائمًا على استعداد لمساعدتك.')}</a></p></article>`;
    const articlePath=linkOf(id);
    if (articlePath !== `${group.slug}/`) {
      write(articlePath, page({ title: topic.ru[0], description: summary(topic.ru[1]), depth: 2, pagePath: articlePath, content: article }));
    }
    categoryArticles.push(articleOnCategory(group,id,article));
  }
  const contents=group.ids.length>1?`<nav class="topic-jumps" aria-label="${escape(group.title[0])}">${group.ids.map(id=>{const topic=topics.find(item=>item.id===id);return `<a href="#${escape(id)}">${bilingual(topic.ru[0],topic.ar[0])}</a>`}).join('')}</nav>`:'';
  const category=`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><div class="category-intro${group.slug === 'emergency' ? ' category-intro--emergency' : ''}"><h1 data-ru="${escape(group.title[0])}" data-ar="${escape(group.title[1])}">${escape(group.title[0])}</h1>${group.slug === 'emergency' ? emergencyBlock : ''}${cover(group.slug, 'topic', `../section-art/${group.slug}.jpg`)}</div>${contents}${categoryArticles.join('')}`;
  write(group.slug, page({ title: group.title[0], description: `${group.title[0]} для арабоязычных студентов в России. Практические инструкции и проверяемые справочные ссылки.`, depth: 1, pagePath: `${group.slug}/`, content: category }));
}
const homeTopicGroups = [
  { title: ['Приезд и образование','القدوم والتعليم'], icon: 'arrivalStudy', slugs: ['arrival','documents','embassies','education'] },
  { title: ['Жизнь в России','الحياة في روسيا'], icon: 'life', slugs: ['housing','transport','food','mobile','daily'] },
  { title: ['Финансы и работа','المال والعمل'], icon: 'moneyWork', slugs: ['finance','career','shopping'] },
  { title: ['Культура и традиции','الثقافة والتقاليد'], icon: 'cultureTraditions', slugs: ['culture','phrases'] },
  { title: ['Здоровье и безопасность','الصحة والسلامة'], icon: 'healthSafety', slugs: ['health','emergency'] }
];
const homeTopicRow = slug => {
  if (slug === 'embassies') return `<li><a class="home-topic-link" href="${embassyRoute}">${topicIcon('embassies')}<span>${bilingual(...embassyTitle)}</span></a></li>`;
  if (slug === 'phrases') return `<li><a class="home-topic-link" href="phrases/">${topicIcon('phrases')}<span>${bilingual('Базовые фразы на русском','عبارات روسية أساسية')}</span></a></li>`;
  const group = groups.find(item => item.slug === slug);
  if (!group) throw new Error(`Unknown homepage topic: ${slug}`);
  const destination = group.ids.length === 1 ? linkOf(group.ids[0]) : `${group.slug}/`;
  return `<li><a class="home-topic-link" href="${destination}">${topicIcon(group.slug)}<span>${bilingual(...group.title)}</span></a></li>`;
};
const homeCards = homeTopicGroups.map(({ title, icon, slugs }, index) => `<details class="home-topic-category" name="home-topic-group"><summary class="home-topic-heading">${categoryIcon(icon)}<h3 id="home-topic-category-${index + 1}">${bilingual(...title)}</h3><svg class="home-topic-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></summary><ul class="home-topic-links" aria-labelledby="home-topic-category-${index + 1}">${slugs.map(homeTopicRow).join('')}</ul></details>`).join('');
const featuredRegionNames = {
  'moscow-city':['Москва','موسكو'],'tatarstan':['Казань · Татарстан','قازان · تتارستان'],
  'petersburg':['Санкт-Петербург','سانت بطرسبرغ'],'bashkortostan':['Уфа · Башкортостан','أوفا · باشكورتوستان'],
  'chechnya':['Грозный · Чечня','غروزني · الشيشان'],'dagestan':['Махачкала · Дагестан','محج قلعة · داغستان']
};
const regionOptions = regions.map(item => {const [ru,ar]=featuredRegionNames[item.id]||item.name;return `<option value="${escape(item.id)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}" data-city="${escape(item.city[0])}" data-city-ar="${escape(item.city[1])}">${escape(ru)}</option>`}).join('');
const home = (indexUrl) => `<section class="portal-hero"><div class="portal-hero-copy"><div class="hero-flags"><img src="russia-flag.svg" alt=""><img src="arab-league.svg" alt="">${bilingual('Россия × Арабский мир','روسيا × العالم العربي')}</div><p class="eyebrow">${bilingual('Практический справочник','دليل عملي')}</p><h1>${bilingual('Жизнь и учёба в России','الحياة والدراسة في روسيا')}</h1><p>${bilingual('Практические отправные точки для арабоязычных студентов в любом регионе России: от въезда и жилья до учёбы и повседневной жизни.','نقاط بداية واضحة للطلاب الناطقين بالعربية في جميع مناطق روسيا: من الدخول والسكن إلى الدراسة والحياة اليومية.')}</p><form id="portal-search" role="search" action="search/" data-search-index-url="${indexUrl}"><label for="portal-query">${bilingual('Что вы хотите узнать?','ماذا تريد أن تعرف؟')}</label><div class="portal-search-row"><input id="portal-query" name="q" type="search" autocomplete="off" placeholder="Документы, жильё, халяль…"><button type="submit">${bilingual('Найти','بحث')}</button></div><div id="portal-suggestions" class="portal-suggestions" hidden></div></form></div><div class="portal-hero-art">${cover('home', 'hero', 'hero-campus.jpg')}<div class="hero-art-caption">Россия рядом <span lang="ar">· روسيا معك</span></div></div><p class="homepage-updated">${bilingual('Обновление сайта:','تحديث الموقع:')} <time datetime="${lastContentUpdate}">${bilingual(...formatReleaseDate(lastContentUpdate))}</time></p></section>
<section id="topics" class="portal-section"><div class="section-heading"><h2>${bilingual('Найдите нужный раздел','ابحث عن القسم المناسب')}</h2></div><div class="home-topic-categories">${homeCards}</div></section>
<section class="portal-section portal-quick"><div><p class="eyebrow">${bilingual('Начните здесь','ابدأ هنا')}</p><h2>${bilingual('Первые важные шаги','الخطوات الأولى المهمة')}</h2><p>${bilingual('Короткий маршрут от подготовки поездки до первых дней после прибытия.','مسار مختصر من الاستعداد للسفر حتى الأيام الأولى بعد الوصول.')}</p></div><div class="quick-links"><a href="arrival/visa/">${bilingual('Проверить въезд и визу','تحقّق من الدخول والتأشيرة')}</a><a href="housing/">${bilingual('Найти жильё','ابحث عن سكن')}</a><a href="documents/">${bilingual('Разобраться с документами','افهم إجراءات الوثائق')}</a><a href="finance/money/">${bilingual('Подготовить оплату','جهّز وسائل الدفع')}</a></div></section>
<section class="portal-section portal-region"><div><p class="eyebrow">${bilingual('Вся Россия','جميع أنحاء روسيا')}</p><h2>${bilingual('Выберите свой регион','اختر منطقتك')}</h2><p>${bilingual('Местные источники, кассы обмена и полезные учреждения.','مصادر محلية ومكاتب صرف ومؤسسات مفيدة.')}</p></div><div><label for="portal-region-query">${bilingual('Найти регион','ابحث عن منطقة')}</label><div class="region-combobox"><input id="portal-region-query" type="search" autocomplete="off" placeholder="Москва, Казань…" role="combobox" aria-autocomplete="list" aria-controls="portal-region-suggestions" aria-expanded="false"><div id="portal-region-suggestions" class="region-suggestions" role="listbox" hidden></div></div><select id="portal-region" hidden aria-hidden="true" tabindex="-1"><option value="" data-ru="Выберите регион" data-ar="اختر المنطقة">Выберите регион</option>${regionOptions}</select><a class="text-link" href="regions/">${bilingual('Все регионы','جميع المناطق')}</a><noscript><ul>${regions.map(item=>`<li><a href="regions/${item.id}/">${escape(item.name[0])} / ${escape(item.name[1])}</a></li>`).join('')}</ul></noscript></div></section>
<section class="portal-section emergency-prompt"><a class="emergency-number" href="tel:112">112</a><div><h2>${bilingual('Нужна срочная помощь?','هل تحتاج إلى مساعدة عاجلة؟')}</h2><p>${bilingual('Экстренные номера и короткие инструкции на двух языках.','أرقام الطوارئ وتعليمات قصيرة باللغتين.')}</p></div><a class="primary" href="emergency/">${bilingual('Открыть помощь','افتح صفحة الطوارئ')}</a></section><section class="portal-section portal-about"><div><p class="eyebrow">${bilingual('О проекте','عن المشروع')}</p><h2>${bilingual('Помогаем освоиться в России','نساعدك على التأقلم في روسيا')}</h2><p>${bilingual('Справочник создан для арабоязычных студентов любых вузов и регионов России. Мы собираем практические инструкции и ссылки на первичные источники.','أُعدّ هذا الدليل للطلاب الناطقين بالعربية في مختلف جامعات ومناطق روسيا. نجمع إرشادات عملية وروابط إلى المصادر الأصلية.')}</p></div><a href="about/">${bilingual('Подробнее о проекте','المزيد عن المشروع')}</a></section>`;

const support = `<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><section class="support-panel"><div class="support-icon" aria-hidden="true">✉</div><h1>${bilingual('Мы всегда готовы вам помочь','نحن دائمًا على استعداد لمساعدتكم')}</h1><p data-language="ru">Если у вас возникли вопросы, связанные с обучением, проживанием или адаптацией в России, вы всегда можете обратиться к нам за справочной помощью по указанному адресу электронной почты.</p><p data-language="ar" hidden>إذا كانت لديكم أي استفسارات تتعلق بالدراسة أو الإقامة أو التأقلم مع الحياة في روسيا، يمكنكم دائمًا التواصل معنا للحصول على إرشاد معلوماتي عبر البريد الإلكتروني الموضح أدناه.</p><p data-language="ru">Мы ценим ваше время и стремимся предоставлять точные, понятные и содержательные ответы.</p><p data-language="ru">Если вопрос срочный или требует официального решения, обращайтесь непосредственно в компетентное учреждение.</p><p data-language="ar" hidden>نحن نقدّر وقتكم ونسعى إلى تقديم إجابات دقيقة وواضحة وشاملة.</p><p data-language="ar" hidden>إذا كانت المسألة عاجلة أو تتطلب قرارًا رسميًا، فتواصل مباشرة مع الجهة المختصة.</p><p class="article-scope-note" id="support-warning">${bilingual('Достаточно кратко описать вопрос. Пожалуйста, не отправляйте по почте паспорта, визы, медицинские документы, банковские данные и другие конфиденциальные сведения.','يكفي أن تصفوا سؤالكم باختصار. يُرجى عدم إرسال جوازات السفر أو التأشيرات أو الوثائق الطبية أو البيانات المصرفية أو أي معلومات سرّية أخرى عبر البريد الإلكتروني.')}</p><p class="support-email"><bdi dir="ltr">info@dalilrussia.com</bdi></p><div class="support-actions"><button class="primary" type="button" id="compose-support" disabled>${bilingual('Написать нам','راسلونا')}</button><button type="button" id="copy-email">${bilingual('Скопировать адрес','نسخ العنوان')}</button></div><p id="copy-status" role="status"></p></section>`;
write('support',page({title:'Поддержка',description:'Свяжитесь с проектом Россия рядом',depth:1,pagePath:'support/',content:support}));
write('about',page({title:'О проекте',description:'Россия рядом — справочник для арабоязычных студентов по всей России',depth:1,pagePath:'about/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><article class="portal-article"><h1>${bilingual('О проекте','عن المشروع')}</h1><p data-language="ru">«Россия рядом» — двуязычный информационный справочник для арабоязычных студентов по всей России. Он помогает найти отправную точку по вопросам въезда, документов, учёбы, жилья, работы, здоровья и повседневной жизни. Сведения по регионам дополняют общие инструкции. Проект также известен как Dalil Russia.</p><p data-language="ar" hidden>«روسيا معك» دليل معلوماتي ثنائي اللغة للطلاب الناطقين بالعربية في جميع أنحاء روسيا. يساعدك على البدء في مسائل الدخول والوثائق والدراسة والسكن والعمل والصحة والحياة اليومية. وتُكمّل المعلومات المحلية الإرشادات العامة. ويُعرف المشروع أيضًا باسم Dalil Russia.</p><p>${bilingual('Этот сайт на безвозмездной основе создали студенты Президентской академии (РАНХиГС) в рамках общественного проекта «Обучение служением» (модуль «Обучение служением»), чтобы помочь друзьям из арабского мира подготовиться к учёбе и освоиться в России.','أنشأ طلاب الأكاديمية الرئاسية الروسية للاقتصاد الوطني والإدارة العامة هذا الموقع من دون مقابل ضمن المشروع المجتمعي «التعلّم من خلال خدمة المجتمع» (وحدة «التعلّم من خلال خدمة المجتمع»)، لمساعدة أصدقائنا من العالم العربي على الاستعداد للدراسة والتأقلم مع الحياة في روسيا.')}</p><p data-language="ru">Мы стремимся опираться на официальные и проверяемые источники. Правила и условия могут меняться; перед важным решением проверьте актуальную информацию в соответствующем учреждении.</p><p data-language="ru">Сайт не является государственным сервисом, не оформляет документы и не заменяет индивидуальную юридическую, медицинскую или финансовую консультацию.</p><p data-language="ar" hidden>نسعى إلى الاستناد إلى مصادر رسمية قابلة للتحقق. قد تتغير القواعد والشروط؛ تحقّق من المعلومات الحالية لدى الجهة المختصة قبل اتخاذ قرار مهم.</p><p data-language="ar" hidden>هذا الموقع ليس خدمة حكومية، ولا يصدر الوثائق، ولا يغني عن استشارة قانونية أو طبية أو مالية تتعلق بحالتك.</p><p><a href="../support/">${bilingual('Связаться с проектом','تواصل معنا')}</a></p></article>`}));

const faq = context.window.guideContent.faq;
const originalFaqLinks=['documents/#arrival-notice','health/','housing/','regions/'];
const renderFaq=(item)=>`<details><summary>${bilingual(item.ru[0],item.ar[0])}</summary><div class="faq-answer"><p data-language="ru">${escape(item.ru[1])}</p><p data-language="ar" hidden>${escape(item.ar[1])}</p>${item.email?'<p><a href="../support/" dir="ltr">info@dalilrussia.com</a></p>':''}<p class="faq-answer-link"><a href="../${item.link}">${bilingual(...(item.label || ['Подробнее','المزيد من التفاصيل']))}</a></p></div></details>`;
const originalFaq=faq.ru.map((ru,i)=>({ru,ar:faq.ar[i],link:originalFaqLinks[i]}));
const faqRows=`<h2>${bilingual('Первые вопросы','الأسئلة الأولى')}</h2>${originalFaq.map(renderFaq).join('')}<h2>${bilingual('Повседневная жизнь','الحياة اليومية')}</h2>${faqExtra.map(renderFaq).join('')}<h2>${bilingual('О проекте и поддержке','عن المشروع والدعم')}</h2>${faqProject.map(renderFaq).join('')}`;
write('faq',page({title:'Вопросы и ответы',description:'Частые вопросы студентов об учёбе, жилье, документах и повседневной жизни в России',depth:1,pagePath:'faq/',faqEntries:[...originalFaq,...faqExtra,...faqProject],content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Вопросы и ответы','الأسئلة والأجوبة')}</h1><div class="faq-list">${faqRows}</div>`}));

const phraseSections=phraseGroups.map(({title,phrases})=>`<section class="phrasebook-section"><h2>${bilingual(...title)}</h2><ul class="phrasebook-list">${phrases.map(([russian,pronunciation,translation])=>`<li class="phrase-item"><p class="phrase-russian"><bdi lang="ru" dir="ltr">${escape(russian)}</bdi></p><div class="phrase-meta"><div><span class="phrase-label">${bilingual('Примерное произношение','النطق التقريبي')}</span><bdi lang="ar" dir="rtl">${escape(pronunciation)}</bdi></div><div><span class="phrase-label">${bilingual('Перевод','الترجمة')}</span><bdi lang="ar" dir="rtl">${escape(translation)}</bdi></div></div><button type="button" class="copy-phrase" data-phrase="${escape(russian)}">${bilingual('Скопировать фразу','انسخ العبارة')}</button><span class="phrase-copy-status" role="status" aria-live="polite"></span></li>`).join('')}</ul></section>`).join('');
write('phrases',page({title:'Базовые фразы на русском',description:'Полезные русские фразы с приблизительным произношением и переводом на арабский',depth:1,pagePath:'phrases/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a> / <a href="../faq/">${bilingual('Вопросы и ответы','الأسئلة والأجوبة')}</a></nav><article class="portal-article phrasebook"><h1>${bilingual('Базовые фразы на русском','عبارات روسية أساسية')}</h1><p data-language="ru">Это короткая подсказка для первых дней в России, а не курс русского языка. Мы хотим помочь нашим друзьям из арабских стран попросить о самом необходимом. Произношение арабскими буквами приблизительное: если вас не поняли, покажите фразу на русском языке.</p><p data-language="ar" hidden>هذه قائمة قصيرة تساعدك في أيامك الأولى في روسيا، وليست دورة لتعلّم اللغة الروسية. نريد أن نساعد أصدقاءنا القادمين من البلدان العربية على التعبير عن احتياجاتهم الأساسية. كتابة النطق بالحروف العربية تقريبية؛ إذا لم يفهمك أحد، فأرِه العبارة الروسية.</p>${phraseSections}<p class="phrasebook-more">${bilingual('Хотите изучать русский глубже?','هل تريد تعلّم الروسية بمزيد من التعمق؟')} <a href="https://www.pushkininstitute.ru/beginner" target="_blank" rel="noopener noreferrer">${bilingual('Курс Института Пушкина для начинающих','دورة معهد بوشكين للمبتدئين')}</a></p><p><a href="../support/">${bilingual('Нужна помощь с вопросом? Напишите нам','هل تحتاج إلى مساعدة؟ راسلنا')}</a></p></article>`}));

const regionCards = regions.map(item => {const label=featuredRegionNames[item.id]||item.name;return `<a class="portal-card" href="${item.id}/" data-search="${escape([...item.name,...label,...item.city].join(' '))}"><strong>${bilingual(...label)}</strong><span class="card-arrow" aria-hidden="true">↗</span></a>`}).join('');
write('regions',page({title:'Регионы России',description:'Местная информация по регионам России',depth:1,pagePath:'regions/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Регионы России','مناطق روسيا')}</h1><p>${bilingual('Введите название региона или его административного центра и откройте региональную памятку. В ней собраны местные ссылки и доступные сведения об обмене наличных.','أدخل اسم المنطقة أو مركزها الإداري ثم افتح دليل المنطقة للاطلاع على الروابط المحلية والمعلومات المتاحة عن صرف العملات.')}</p><label class="region-search-label" for="region-query">${bilingual('Найти регион по названию или центру','ابحث باسم المنطقة أو مركزها الإداري')}</label><input id="region-query" type="search" autocomplete="off" placeholder="Москва, Казань, Уфа…"><div class="portal-grid region-grid">${regionCards}</div><p id="region-empty" hidden>${bilingual('Ничего не найдено. Попробуйте другое название.','لا توجد نتائج. جرّب اسمًا آخر.')}</p>`}));
const rentFor=item=>rentPrices.cities.find(row=>row[0]===item.city?.[0]||row[0]===item.name?.[0]||(item.id==='leningrad'&&row[0]==='Ленинградская область')||(item.id==='moscow'&&row[0]==='Московская область'));
for(const item of regions){
  const profile=regionalProfiles[item.id];
  if(!profile)throw new Error(`Missing regional profile: ${item.id}`);
  const content=renderRegionPage({item,profile,rent:rentFor(item),rentSources:rentPrices.sources,smallApartment:rentPrices.smallApartment,bilingual,escape});
  write(`regions/${item.id}`,page({title:`${item.name[0]} — учёба и жизнь`,description:`${item.name[0]}: университеты, жильё, транспорт, медицина и местные справочные ресурсы для студентов.`,depth:2,pagePath:`regions/${item.id}/`,content}));
}

write(embassyRoute, page({ title: embassyTitle[0], description: 'Адреса посольств и консульских отделов арабских стран в России, контакты и ссылки на карту.', depth: 2, pagePath: embassyRoute, content: renderEmbassies(visaCountries, bilingual, escape) }));

const searchIndex = [
  {title:embassyTitle[0],titleAr:embassyTitle[1],description:'Выберите страну гражданства, чтобы узнать адрес и контакты для приёма.',descriptionAr:'اختر بلد جنسيتك لمعرفة العنوان ووسيلة التواصل قبل الزيارة.',text:searchTerms(visaCountries.map(row=>row[0]).join(' ')),textAr:searchTerms(visaCountries.map(row=>row[1]).join(' ')),keys:['посольство','консульство','потерял паспорт','سفارة','قنصلية','فقدت جواز سفري'],category:['Документы и миграция','الوثائق والهجرة'],url:embassyRoute,missions:embassySearchMissions(visaCountries)},
  ...topics.map(topic=>({title:topic.ru[0],titleAr:topic.ar[0],description:summary(topic.ru[1]),descriptionAr:summary(topic.ar[1]),text:searchTerms(topic.ru[1]),textAr:searchTerms(topic.ar[1]),keys:topic.keys||[],category:groupOf(topic.id).title,url:linkOf(topic.id)})),
  ...[...originalFaq,...faqExtra,...faqProject].map(item=>({title:item.ru[0],titleAr:item.ar[0],description:item.ru[1],descriptionAr:item.ar[1],text:searchTerms(item.ru[1]),textAr:searchTerms(item.ar[1]),keys:item.keys||[],category:['Вопросы и ответы','الأسئلة والأجوبة'],url:item.link==='phrases/'?'phrases/':'faq/'})),
  {title:'Базовые фразы на русском',titleAr:'عبارات روسية أساسية',description:'Русские фразы с произношением арабскими буквами и переводом',descriptionAr:'عبارات روسية مع نطق تقريبي بالحروف العربية وترجمتها',text:searchTerms(phraseGroups.flatMap(group=>group.phrases.map(row=>row[0])).join(' ')),textAr:searchTerms(phraseGroups.flatMap(group=>group.phrases.map(row=>row.slice(1).join(' '))).join(' ')),keys:['русский язык','разговорник','фразы','перевод','اللغة الروسية','عبارات','ترجمة','نطق'],category:['Вопросы и ответы','الأسئلة والأجوبة'],url:'phrases/'},
  ...regions.map(item=>{const profile=regionalProfiles[item.id],universityKeys=profile.universities.flatMap(entry=>entry.name);return {title:item.name[0],titleAr:item.name[1],description:`Региональный студенческий гид: ${item.city[0]}`,descriptionAr:`دليل الطالب الإقليمي: ${item.city[1]}`,text:searchTerms([item.name.join(' '),item.city.join(' '),profile.studentCities.join(' '),universityKeys.join(' '),'университет жильё транспорт мечеть больница МФЦ миграция халяль работа'].join(' ')),textAr:searchTerms([item.name[1],item.city[1],profile.studentCities[1],universityKeys.join(' '),'جامعة سكن نقل مسجد مستشفى هجرة حلال عمل'].join(' ')),keys:['регион',item.city[0],item.city[1],'منطقة',...(item.id==='crimea'?['Севастополь','سيفاستوبول']:[])],category:['Регионы','المناطق'],url:`regions/${item.id}/`}})
];
const indexJson=JSON.stringify(searchIndex);
const indexUrl=`/search-index.json?v=${createHash('sha256').update(indexJson).digest('hex').slice(0,12)}`;
fs.writeFileSync(path.join(root,'search-index.json'),indexJson);
write('', page({title:'Жизнь и учёба в России',description:'Двуязычный справочник для арабоязычных студентов: учёба, документы, жильё, транспорт, медицина, банки и повседневная жизнь в регионах России.',depth:0,pagePath:'',content:home(indexUrl)}));
write('search',page({title:'Поиск',description:'Поиск по справочнику Россия рядом',depth:1,pagePath:'search/',content:`<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav><h1>${bilingual('Поиск по справочнику','البحث في الدليل')}</h1><form id="portal-search" role="search" data-search-index-url="${indexUrl}"><label for="portal-query">${bilingual('Ваш вопрос','سؤالك')}</label><div class="portal-search-row"><input id="portal-query" type="search" autocomplete="off"><button type="submit">${bilingual('Найти','بحث')}</button></div></form><div id="portal-results" aria-live="polite"></div>`}));
const mapCategories=[['Халяльные рестораны','مطاعم حلال','халяльный ресторан'],['Халяльные магазины','متاجر حلال','халяльный магазин'],['Арабские продукты','منتجات عربية','арабские продукты'],['Супермаркеты','سوبرماركت','супермаркет'],['Студенческие столовые','مطاعم الطلاب','студенческая столовая'],['Мечети','المساجد','мечеть'],['Молитвенные комнаты','غرف الصلاة','молитвенная комната'],['Аптеки','الصيدليات','аптека'],['Больницы','المستشفيات','больница'],['Поликлиники','العيادات العامة','поликлиника'],['Банки и банкоматы','البنوك والصرافات','банк банкомат'],currencyExchangeMapCategory,['Университеты','الجامعات','университет'],['Студенческие общежития','السكنات الجامعية','студенческое общежитие'],['Аренда жилья','إيجار السكن','аренда квартиры'],['Остановки транспорта','محطات النقل','остановка общественного транспорта'],['Такси','سيارات الأجرة','такси'],['Прокат велосипедов и самокатов','تأجير الدراجات والسكوترات','прокат велосипедов самокатов'],['Библиотеки','المكتبات','библиотека'],['Парки','الحدائق','парк'],['Музеи','المتاحف','музей'],['Молодёжные центры','مراكز الشباب','молодежный центр'],['Миграционные подразделения МВД','إدارات الهجرة','отдел по вопросам миграции МВД'],['МФЦ «Мои документы»','مراكز الخدمات МФЦ','МФЦ мои документы']];
write('maps',page({title:'Поиск мест на карте',description:'Интерактивная карта полезных мест по регионам России',depth:1,pagePath:'maps/',content:renderMapPage({bilingual,escape,regions,mapCategories,visaCountries})}));
const urls=[...new Set(['',...groups.map(g=>`${g.slug}/`),...topics.map(t=>linkOf(t.id)),'regions/',...regions.map(r=>`regions/${r.id}/`),'faq/','phrases/',embassyRoute,'support/','maps/','about/'])];
generateArabicPages(root, [...urls,'search/'], SITE_URL);
for (const [route,target] of legacyArticleRoutes) {
  write(route,legacyArticlePage(target,SITE_URL));
}
for(const [prefix, lang, dir, label] of [['', 'ru', 'ltr', 'Крым'], ['ar/', 'ar', 'rtl', 'القرم']]){
  const crimea=`/${prefix}regions/crimea/`;
  write(`${prefix}regions/sevastopol`, `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${SITE_URL}${crimea}"><meta http-equiv="refresh" content="0;url=${crimea}"><title>${label} · Dalil Russia</title></head><body><main><h1>${label}</h1><a href="${crimea}">${label}</a></main></body></html>`);
}
for (const [file,target] of legacyDistRoutes) {
  const destination=path.join(root,'dist',file);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.writeFileSync(destination,legacyDistPage(target,SITE_URL));
}
fs.writeFileSync(path.join(root,'404.html'),`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Страница не найдена · Россия рядом</title><link rel="stylesheet" href="/portal.css"></head><body><main class="wrap portal-main"><h1>Страница не найдена</h1><p lang="ar" dir="rtl">لم يُعثر على الصفحة</p><p><a href="/">Главная</a> · <a href="/ar/" lang="ar" dir="rtl">الرئيسية</a></p></main></body></html>`);
const sitemapEntry=(route,ru,ar)=>`<url><loc>${SITE_URL}/${route}</loc><xhtml:link rel="alternate" hreflang="ru" href="${SITE_URL}/${ru}"/><xhtml:link rel="alternate" hreflang="ar" href="${SITE_URL}/${ar}"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/${ru}"/></url>`;
fs.writeFileSync(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.flatMap(url=>[sitemapEntry(url,url,`ar/${url}`),sitemapEntry(`ar/${url}`,url,`ar/${url}`)]).join('')}</urlset>`);
fs.writeFileSync(path.join(root,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log(`Generated home, ${groups.length} categories, ${topics.length} articles, ${regions.length} regions and support/search/FAQ pages`);
