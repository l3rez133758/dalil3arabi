import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const origin = 'https://dalilrussia.com';
const sections = ['arrival', 'documents', 'education', 'housing', 'career', 'finance', 'mobile',
  'transport', 'food', 'shopping', 'daily', 'health', 'culture', 'emergency'];
const buildData = ['portal.css', 'portal.js', 'content.js', 'arrival-housing.js', 'arabic-copy.js',
  'mosques.js', 'regions.js', 'region-directory.js', 'regional-profiles.js', 'rent-prices.js',
  'settlements.json'];
const generators = ['build-pages.mjs', 'generate-ar.mjs', 'artwork.mjs', 'map-page.mjs',
  'regional-page.mjs', 'portal-extra.mjs', 'faq-extra.mjs', 'phrasebook.mjs', 'article-review.mjs', 'embassy-directory.mjs',
  'portal-compat.mjs', 'dist-legacy-paths.json', 'site-release.mjs'];
export const locales = [
  { lang: 'ru', dir: 'ltr', prefix: '/' },
  { lang: 'ar', dir: 'rtl', prefix: '/ar/' }
];

export function readText(root, file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

export function resolveSiteRoot() {
  const sitemap = readText(projectRoot, 'sitemap.xml');
  const routes = [...sitemap.matchAll(/<loc>https:\/\/dalilrussia\.com\/([^<]*)<\/loc>/g)]
    .map(match => match[1]);
  assert(routes.length > 0, 'No published routes in the project sitemap');
  const generated = ['sitemap.xml', 'search-index.json', 'robots.txt', '404.html',
    ...[...routes, 'search/', 'ar/search/'].map(route => `${route}index.html`)];
  const required = [...buildData, ...generated, 'section-art/artwork.css',
    ...sections.map(slug => `section-art/${slug}.jpg`)];
  const latestInput = Math.max(...[...buildData, ...generators]
    .map(file => fs.statSync(path.join(projectRoot, file)).mtimeMs));

  function buildProblem(candidate) {
    for (const file of required) {
      const stat = fs.statSync(path.join(candidate, file), { throwIfNoEntry: false });
      if (!stat?.isFile() || stat.size === 0) return `missing or empty ${file}`;
    }
    if (candidate === projectRoot) return null;
    for (const file of buildData) {
      const current = readText(projectRoot, file).replaceAll('\r\n', '\n');
      if (readText(candidate, file).replaceAll('\r\n', '\n') !== current) {
        return `${file} differs from current project sources`;
      }
    }
    for (const file of generated) {
      if (fs.statSync(path.join(candidate, file)).mtimeMs < latestInput) {
        return `${file} predates current build inputs`;
      }
    }
    if (readText(candidate, 'sitemap.xml').trim() !== sitemap.trim()) {
      return 'sitemap.xml does not match the published routes';
    }
    const observed = new Set();
    for (const file of generated.filter(name => name.endsWith('.html'))) {
      const base = pageUrl(`/${file.replace(/index\.html$/, '')}`);
      const html = readText(candidate, file);
      for (const [, attribute, value] of html.matchAll(/\s(href|src|srcset)="([^"]+)"/g)) {
        const refs = attribute === 'srcset' ? value.split(',').map(part => part.trim().split(/\s+/)[0]) : [value];
        for (const ref of refs) {
          const url = new URL(ref.replaceAll('&amp;', '&'), base);
          if (url.origin !== origin || observed.has(url.pathname)) continue;
          observed.add(url.pathname);
          if (!localTargetExists(candidate, url)) return `${file} references missing ${url.pathname}`;
        }
      }
    }
    return null;
  }

  if (process.env.PORTAL_OUTPUT_ROOT) {
    const explicit = path.resolve(process.env.PORTAL_OUTPUT_ROOT);
    const problem = buildProblem(explicit);
    assert(!problem, `Invalid PORTAL_OUTPUT_ROOT (${explicit}): ${problem}`);
    return explicit;
  }
  const dist = path.join(projectRoot, 'dist');
  return buildProblem(dist) ? projectRoot : dist;
}

export function attributes(markup) {
  return Object.fromEntries([...markup.matchAll(/([\w-]+)="([^"]*)"/g)]
    .map(([, name, value]) => [name, value]));
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export function pageUrl(route) {
  return new URL(route, origin);
}

export function readPage(root, route) {
  return readText(root, `.${route}index.html`);
}

export function assertLanguage(html, route, { lang, dir }) {
  const document = attributes(html.match(/<html\b([^>]*)>/i)?.[1] ?? '');
  assert.equal(document.lang, lang, `${route} document language`);
  assert.equal(document.dir, dir, `${route} document direction`);
}

export function localLinks(html, route) {
  return [...html.matchAll(/<a\b([^>]*)>/g)].flatMap(([, attrs]) => {
    const link = attributes(attrs);
    if (link.href === undefined || /^(tel:|mailto:|data:)/i.test(link.href)) return [];
    const url = new URL(link.href.replaceAll('&amp;', '&'), pageUrl(route));
    return url.origin === origin ? [{ ...link, url }] : [];
  });
}

export function assertInternalLinks(root, html, route) {
  for (const { href, url } of localLinks(html, route)) {
    assert(localTargetExists(root, url), `${route} broken internal link: ${href}`);
  }
}

function localTargetExists(root, url) {
  const pathname = decodeURIComponent(url.pathname);
  const target = path.join(root, pathname, pathname.endsWith('/') ? 'index.html' : '');
  const relative = path.relative(root, target);
  if (path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) return false;
  const stat = fs.statSync(target, { throwIfNoEntry: false });
  if (stat?.isDirectory()) return fs.existsSync(path.join(target, 'index.html'));
  return stat?.isFile() === true;
}

const cases = [
  ['еда','food/'],['еду','food/'],['питание','food/'],['покушать','food/'],['поесть','food/'],['хавчик','food/'],
  ['доставка еды','food/'],['продукты','food/'],['я хочу еду','food/'],['я хочу кушать','food/'],
  ['где поесть','food/'],['где купить еду','food/'],['заказать продукты','food/'],['заказать еду','food/'],
  ['Я хочу оформить симку','mobile/'],['Я хочу сделать карту','finance/money/'],
  ['Я хочу найти мечеть','culture/mosques/'],['Мне нужно записаться к врачу','health/'],
  ['Я хочу найти работу','career/'],['أريد أكل','food/'],['عايز أكل','food/'],
  ['بدي آكل','food/'],['وين ألقى مطعم','food/'],['أبغى شريحة','mobile/'],
  ['أريد بطاقة بنكية','finance/money/'],['وين المسجد','culture/mosques/'],
  ['بدي أروح للدكتور','health/'],['عايز شغل','career/']
];
const regionCases = [
  ['Орёл', 'oryol'], ['Орел', 'oryol'], ['Орёл'.normalize('NFD'), 'oryol'],
  ['Йошкар-Ола', 'mari-el'], ['Йошкар Ола', 'mari-el'], ['Йошкар-Ола'.normalize('NFD'), 'mari-el'],
  ['ايركوتسك', 'irkutsk'], ['إِيـركوتسك', 'irkutsk']
];

function domNode(props = {}) {
  const listeners = new Map();
  const classes = new Set();
  return Object.assign({
    children: [], dataset: {}, hidden: false, textContent: '',
    classList: {
      add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name)
    },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    dispatchEvent(event) {
      let result;
      for (const handler of listeners.get(event.type) ?? []) result = handler(event);
      return result;
    },
    click() { return this.dispatchEvent({ type: 'click', target: this }); },
    focus() { this.dispatchEvent({ type: 'focus' }); },
    contains(target) { return this === target || this.children.some(child => child.contains(target)); },
    scrollIntoView() { this.scrolledIntoView = true; },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; }
  }, props);
}

function htmlSelect(html, id) {
  const markup = html.match(new RegExp(`<select\\b[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/select>`))?.[1];
  assert(markup, `Missing #${id}`);
  const entries = [...markup.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)];
  const options = entries.map(([, attrs, textContent]) => {
    const data = attributes(attrs);
    return {
      value: data.value, textContent,
      dataset: { ru: data['data-ru'], ar: data['data-ar'], city: data['data-city'],
        cityAr: data['data-city-ar'], regionRu: data['data-region-ru'] }
    };
  });
  const initial = entries.findIndex(([, attrs]) => /\sselected(?:\s|$)/.test(attrs));
  const select = domNode({ options, value: options[Math.max(0, initial)]?.value });
  Object.defineProperty(select, 'selectedOptions', { get: () => options.filter(option => option.value === select.value) });
  return select;
}

async function runPortal(js, { html, route, index, lang, fetchIndex, confirm }) {
  const wordmark = html.match(/<a class="wordmark"([^>]*)>/)?.[1];
  const languageLink = html.match(/<a\b[^>]*id="portal-language"[^>]*>/)?.[0];
  const script = html.match(/<script\b[^>]*\bsrc="([^"]*\/portal\.js(?:\?[^\"]*)?|portal\.js(?:\?[^\"]*)?)"/)?.[1];
  assert(wordmark && script && languageLink, `${route} missing the wordmark, language link or portal script`);
  const location = pageUrl(route);
  const redirects = [];
  location.replace = url => redirects.push(url);
  const nodes = {
    '.wordmark': domNode({ href: new URL(attributes(wordmark).href, location).href }),
    '#portal-language': domNode({ href: new URL(attributes(languageLink).href, location).href }),
    '#portal-theme': domNode()
  };
  for (const id of ['portal-search', 'portal-query', 'portal-suggestions', 'portal-results']) {
    if (html.includes(`id="${id}"`)) nodes[`#${id}`] = domNode({ value: '', hidden: true });
  }
  const searchForm = html.match(/<form\b[^>]*\bid="portal-search"[^>]*>/)?.[0];
  const indexUrl = searchForm && attributes(searchForm)['data-search-index-url'];
  if (indexUrl) nodes['#portal-search'].dataset.searchIndexUrl = indexUrl;
  if (nodes['#portal-search']) {
    nodes['#portal-search'].append(nodes['#portal-query']);
    if (nodes['#portal-suggestions']) nodes['#portal-search'].append(nodes['#portal-suggestions']);
  }
  if (html.includes('id="compose-support"')) {
    nodes['#compose-support'] = domNode();
    nodes['#support-warning'] = domNode({ textContent: html.match(/id="support-warning"[^>]*><span[^>]*>([^<]*)/)[1] });
  }
  for (const id of ['portal-region', 'map-region']) {
    if (!html.includes(`id="${id}"`)) continue;
    const list = domNode({ id: `${id}-suggestions`, hidden: true });
    const input = domNode({ value: '', 'aria-expanded': 'false' });
    input.parentElement = { contains: target => target === input || list.children.includes(target) };
    nodes[`#${id}`] = htmlSelect(html, id);
    nodes[`#${id}-query`] = input;
    nodes[`#${id}-suggestions`] = list;
  }
  if (nodes['#map-region']) {
    nodes['#map-category'] = htmlSelect(html, 'map-category');
    for (const id of ['map-controls', 'map-region-hint']) nodes['#' + id] = domNode();
    for (const [, id, address] of html.matchAll(/id="(map-mission-[a-z]{2})" hidden data-address="([^"]+)"/g)) {
      nodes['#' + id] = domNode({ hidden: true, dataset: { address } });
    }
    for (const id of ['map-frame', 'map-fallback', 'map-capital-name']) nodes[`#${id}`] = domNode();
  }
  const regionCards = [...html.matchAll(/<a class="portal-card"[^>]*\bdata-search="[^"]+"[^>]*>/g)]
    .map(([markup]) => {
      const { href, 'data-search': search } = attributes(markup);
      return domNode({ href: new URL(href, location).href, dataset: { search } });
    });
  if (regionCards.length) {
    nodes['#region-query'] = domNode({ value: '' });
    nodes['#region-empty'] = domNode({ hidden: true });
  }
  const document = domNode({
    documentElement: domNode(), currentScript: { src: new URL(script, location).href },
    querySelector: selector => nodes[selector] ?? null,
    querySelectorAll: selector => selector === '.region-grid .portal-card' ? regionCards : [],
    createElement: tag => domNode({ tag })
  });
  const preferences = new Map([['guide-theme', lang === 'ar' ? 'dark' : 'light']]);
  const requests = [];
  const clipboard = {};
  const submittedUrls = [];
  vm.runInNewContext(js, {
    document, location, URL, URLSearchParams, Event, confirm, navigator: { clipboard },
    matchMedia: () => ({ matches: true }),
    localStorage: { getItem: key => preferences.get(key), setItem: (key, value) => preferences.set(key, value) },
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (fetchIndex) return fetchIndex();
      return { ok: true, json: async () => index };
    },
    history: { replaceState: (_state, _title, url) => {
      submittedUrls.push(url);
      location.href = new URL(url, location).href;
    } }
  }, { filename: 'portal.js' });
  // Wait for the shared index to load before submitting the searches.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, nodes['#portal-search'] ? 1 : 0, `${route} search index requests`);
  if (requests.length) {
    const { url, options } = requests[0];
    if (indexUrl) {
      const version = createHash('sha256').update(JSON.stringify(index)).digest('hex').slice(0, 12);
      assert.equal(url, `/search-index.json?v=${version}`, `${route} shared content version`);
      assert.equal(options, undefined);
    } else {
      assert.equal(url, '/search-index.json');
      assert.equal(options?.cache, 'no-cache', 'cached older HTML revalidates the shared index');
    }
  }
  assert.equal(document.documentElement.lang, lang, `${route} runtime language`);
  return { document, nodes, clipboard, preferences, submittedUrls, location, regionCards, redirects, requests };
}

async function assertIndexLifecycle(js, htmlFor, index, { lang, prefix }) {
  const ar = lang === 'ar';
  const loading = ar ? 'جارٍ تحميل البحث…' : 'Загрузка поиска…';
  const failed = ar ? 'تعذّر تحميل البحث' : 'Не удалось загрузить поиск';
  const retry = ar ? 'إعادة المحاولة' : 'Повторить попытку';
  const empty = ar ? 'لم يتم العثور على نتائج' : 'Ничего не найдено';
  const query = ar ? 'بطاقة بنكية' : 'банковская карта';
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const success = { ok: true, json: async () => index };
  for (const route of ['', 'search/']) {
    const pending = [];
    const { nodes, requests } = await runPortal(js, {
      html: htmlFor(route), route: prefix + route, index, lang,
      fetchIndex: () => new Promise((resolve, reject) => pending.push({ resolve, reject }))
    });
    const input = nodes['#portal-query'], form = nodes['#portal-search'];
    const target = nodes[route ? '#portal-results' : '#portal-suggestions'];
    const submit = () => form.dispatchEvent({ type: 'submit', preventDefault() {} });
    typeIn(input, 'еда');
    if (route) submit();
    typeIn(input, query);
    if (route) submit();
    assert.equal(target.hidden, false);
    assert.deepEqual(target.children.map(n => n.textContent), [loading], lang + ' pending fetch');
    for (const fail of [
      request => request.reject(Error('offline')),
      request => request.resolve({ ok: false, status: 503, json: async () => index }),
      request => request.resolve({ ok: true, json: async () => JSON.parse('{') }),
      request => request.resolve({ ok: true, json: async () => ({}) }),
      request => request.resolve({ ok: true, json: async () => [{ ...index[0], keys: null }] })
    ]) {
      assert.equal(pending.length, 1);
      fail(pending.shift());
      await settle();
      assert.deepEqual(target.children.map(n => n.textContent), [failed, retry]);
      const button = target.children[1];
      assert.equal(button.type, 'button');
      button.click();
      button.click();
      assert.deepEqual(target.children.map(n => n.textContent), [loading]);
    }
    assert.equal(pending.length, 1);
    pending.shift().resolve(success);
    await settle();
    assert.equal(new URL(target.children[0].href).pathname, prefix + 'finance/money/');
    assert.equal(requests.length, 6);
    assert(requests.every(r => r.url === requests[0].url && r.options === requests[0].options));
    typeIn(input, 'zzzxxyyqq');
    if (route) submit();
    assert(target.children[0].textContent.startsWith(empty), lang + ' genuine zero matches');
  }
  for (const action of ['change', 'clear', 'escape', 'outside', 'leave']) {
    let finish;
    const { nodes, document, requests } = await runPortal(js, {
      html: htmlFor(''), route: prefix, index, lang,
      fetchIndex: () => new Promise(resolve => { finish = resolve; })
    });
    const input = nodes['#portal-query'], target = nodes['#portal-suggestions'];
    typeIn(input, 'еда');
    if (action === 'change') typeIn(input, query);
    if (action === 'clear') typeIn(input, '');
    if (action === 'escape') nodes['#portal-search'].dispatchEvent({ type: 'keydown', key: 'Escape' });
    if (action === 'outside') document.dispatchEvent({ type: 'pointerdown', target: domNode() });
    if (action === 'leave') nodes['#portal-search'].dispatchEvent({ type: 'focusout', relatedTarget: domNode() });
    finish(success);
    await settle();
    if (action === 'change') assert.equal(new URL(target.children[0].href).pathname, prefix + 'finance/money/');
    else assert(target.hidden, lang + ' dismissed: ' + action);
    assert.equal(requests.length, 1);
  }
}

async function assertSupportConfirmation(js, htmlFor, index, { lang, prefix }) {
  const faq = htmlFor('faq/'), support = htmlFor('support/');
  for (const html of [faq, support, htmlFor('')]) {
    assert(!/href="mailto:info@dalilrussia\.com/i.test(html), lang + ' direct support mail bypass');
  }
  const faqEmails = [...faq.matchAll(/<a href="([^"]+)" dir="ltr">info@dalilrussia\.com<\/a>/g)];
  assert(faqEmails.length > 0);
  for (const [, href] of faqEmails) assert.equal(new URL(href, origin + prefix + 'faq/').pathname, prefix + 'support/');
  const report = new URL(faq.match(/class="report-error" href="([^"]+)"/)[1], origin + prefix + 'faq/');
  assert.equal(report.pathname, prefix + 'support/');
  for (const route of [prefix + 'support/', report.href]) {
    let approved = false, prompts = 0;
    const { nodes, location } = await runPortal(js, { html: support, route, index, lang, confirm: warning => {
      assert(warning.includes(lang === 'ar' ? 'جوازات السفر' : 'паспорта'));
      prompts++;
      return approved;
    } });
    const before = location.href;
    assert.equal(before, pageUrl(route).href);
    assert.equal(prompts, 0);
    nodes['#compose-support'].click();
    assert.equal(location.href, before, 'cancel / Escape must keep the mail client closed');
    approved = true;
    nodes['#compose-support'].click();
    assert.equal(prompts, 2);
    assert.equal(location.protocol, 'mailto:');
    assert.equal(location.pathname, 'info@dalilrussia.com');
    assert.equal(location.searchParams.has('subject'), route === report.href);
  }
}

function assertSearch(root, { document, nodes, submittedUrls }, index, { lang, dir, prefix }) {
  const ar = lang === 'ar';
  assert.equal(document.documentElement.dir, dir, `${lang} runtime direction`);
  assert.equal(new URL(nodes['#portal-language'].href).pathname, ar ? '/search/' : '/ar/search/');
  assert.equal(nodes['#portal-theme']['aria-label'], ar ? 'تغيير المظهر' : 'Сменить тему');
  for (const [query, expected] of [...cases, ...regionCases.map(([query, id]) => [query, `regions/${id}/`])]) {
    let prevented = false;
    nodes['#portal-query'].value = query;
    nodes['#portal-search'].dispatchEvent({ type: 'submit', preventDefault() { prevented = true; } });
    assert(prevented, `${lang}: search did not handle ${query}`);
    assert.equal(new URLSearchParams(submittedUrls.at(-1)).get('q'), query);
    const results = nodes['#portal-results'];
    assert(!results.hidden && results.children[0]?.tag === 'a', `${lang}: no result for ${query}`);
    const first = results.children[0];
    const firstUrl = new URL(first.href);
    const expectedUrl = `${prefix}${expected}`;
    const relevantFaq = query === 'Я хочу найти мечеть' && firstUrl.pathname === `${prefix}faq/`
      && first.children[0].textContent === (ar ? 'كيف أجد مسجدًا على الخريطة؟' : 'Как найти мечеть на карте?');
    if (relevantFaq) {
      assert.equal(new URL(results.children[1]?.href ?? origin).pathname, expectedUrl,
        `${lang}: mosque article must follow its FAQ`);
    } else if (['food/', 'career/'].includes(expected)) {
      assert(firstUrl.pathname.startsWith(expectedUrl), `${lang}: ${query} → ${firstUrl.pathname}, expected ${expectedUrl}`);
    } else {
      assert.equal(firstUrl.pathname, expectedUrl, `${lang}: top result for ${query}`);
    }
    for (const result of results.children) {
      const url = new URL(result.href);
      assert.equal(url.origin, origin, `${lang}: search result points outside the site`);
      assert.equal(url.pathname.startsWith('/ar/'), ar, `${lang}: wrong language target ${url.pathname}`);
      const target = url.pathname.slice(prefix.length);
      const [title, category, description] = result.children.map(node => node.textContent);
      assert(index.some(item => item.url === target && (ar ? item.titleAr : item.title) === title
        && item.category[ar ? 1 : 0] === category && (ar ? item.descriptionAr : item.description) === description),
      `${lang}: localized result does not match the shared index: ${title}`);
      assert(fs.existsSync(path.join(root, url.pathname, 'index.html')), `${lang}: missing search target ${url.pathname}`);
    }
  }
}

function assertConsularSearch(root, { nodes }, index, { prefix, lang }) {
  const casesByCountry = [
    ['dz','Алжира','الجزائر'], ['bh','Бахрейна','البحرين'], ['km','Комор','جزر القمر'],
    ['dj','Джибути','جيبوتي'], ['eg','Египта','مصر'], ['iq','Ирака','العراق'],
    ['jo','Иордании','الأردن'], ['kw','Кувейта','الكويت'], ['lb','Ливана','لبنان'],
    ['ly','Ливии','ليبيا'], ['mr','Мавритании','موريتانيا'], ['ma','Марокко','المغرب'],
    ['om','Омана','عُمان'], ['ps','Палестины','فلسطين'], ['qa','Катара','قطر'],
    ['sa','Саудовской Аравии','السعودية'], ['so','Сомали','الصومال'], ['sd','Судана','السودان'],
    ['sy','Сирии','سوريا'], ['tn','Туниса','تونس'], ['ae','ОАЭ','الإمارات العربية المتحدة'],
    ['ye','Йемена','اليمن']
  ];
  const aliases = [
    ['Посольство Объединённых Арабских Эмиратов','ae'], ['Посольство Коморских островов','km'],
    ['سفارة الإمارات','ae'], ['سفارة الامارات','ae'], ['سفارة المملكة العربية السعودية','sa'],
    ['سفارة الاردن','jo'], ['سفارة سورية','sy'], ['سفارة عمان','om'], ['سفارة سلطنة عمان','om'],
    ['السفارة المصرية','eg'], ['الخدمات القنصلية المصرية','eg'], ['سفارة الأردن في عمّان','jo'],
    ['سفارة في عمّان',''], ['سفارة في عمان',''], ['سفارة في عُمان','om'], ['السَّــفارة،   مِصْر','eg'], ['  ПОсоЛьСтВо,   ЕгиПта! ','eg'],
    ['дипломатическое представительство Египта','eg'], ['السفير المصري','eg'], ['قنصليات تونس','tn'],
    ['консульские услуги Сирии','sy']
  ];
  const passports = [
    ['ضياع جواز السفر',''], ['فقدان جواز السفر',''], ['فقدت جواز سفري',''], ['ضاع جوازي',''],
    ['سرقة جواز السفر',''], ['جواز سفر مفقود',''], ['فقدان جواز السفر في روسيا',''],
    ['استخراج وثيقة سفر',''], ['وثيقة سفر اضطرارية',''], ['ضياع جواز السفر المصري','eg'],
    ['فقدان جواز السفر السوري في روسيا','sy'], ['تجديد جواز السفر في السفارة',''],
    ['потерял паспорт',''], ['потеря паспорта',''], ['потерял загранпаспорт',''], ['утеря загранпаспорта',''],
    ['украли паспорт',''], ['потерял иностранный паспорт в России',''], ['восстановление иностранного паспорта',''],
    ['что делать если потерял паспорт в России',''], ['потерял египетский паспорт','eg'],
    ['потерял сирийский паспорт','sy'], ['свидетельство на возвращение',''], ['временный проездной документ',''],
    ['восстановление паспорта через посольство','']
  ];
  const controls = {
    'finance/money/': ['فتح حساب بنكي','بطاقة بنكية','تحويل الأموال','فتح حساب بنكي بجواز السفر',
      'فتح حساب بنكي للمصريين في روسيا','открытие банковского счёта','банковская карта','денежные переводы',
      'открытие банковского счёта по паспорту','открытие счёта гражданину Египта'],
    'arrival/visa/': ['تأشيرة روسيا','تأشيرة سياحية','تأشيرة الدراسة','تأشيرة روسيا للمصريين',
      'туристическая виза','студенческая виза','российская виза для граждан Египта','تأشيرة روسيا من السفارة المصرية'],
    'documents/': ['تجديد الإقامة','تسجيل الهجرة','миграционный учёт','продление регистрации','паспорт']
  };
  const submit = query => {
    nodes['#portal-query'].value = query;
    nodes['#portal-search'].dispatchEvent({ type: 'submit', preventDefault() {} });
    return nodes['#portal-results'].children.filter(node => node.tag === 'a');
  };
  const directory = 'documents/embassies/';
  const markup = readPage(root, prefix + directory);
  const indexed = index.find(item => item.url === directory);
  assert.equal(indexed?.missions?.length, 22);
  for (const [id, ru, ar] of casesByCountry) {
    const details = markup.match(new RegExp('<details name="mission" id="mission-' + id + '">([\\s\\S]*?)</details>'))?.[1];
    const aliasesForCountry = indexed.missions.find(([code]) => code === id)?.[1];
    assert(details && aliasesForCountry?.includes(ar) && aliasesForCountry.includes(ru), id);
    assert(details.includes(ar), id + ' localized country name');
    if (id === 'km') assert(!details.includes('maps/?mission='), 'Comoros has no local map listing');
  }
  const countries = casesByCountry.flatMap(([id, ru, ar]) => [
    ['سفارة ' + ar, id], ['قنصلية ' + ar, id], ['Посольство ' + ru, id], ['Консульство ' + ru, id]
  ]);
  assert.equal(countries.length, 88);
  for (const [query, id] of [...countries, ...aliases, ...passports]) {
    const actual = new URL(submit(query)[0]?.href ?? origin);
    assert.equal(actual.pathname + actual.hash, prefix + directory + (id ? '#mission-' + id : ''), lang + ': ' + query);
  }
  for (const [route, queries] of Object.entries(controls)) {
    for (const query of queries) assert.equal(new URL(submit(query)[0]?.href ?? origin).pathname, prefix + route, lang + ': ' + query);
  }
  for (const query of ['قزفكثضنجضك','щхзфжцпзь','!!!']) assert.equal(submit(query).length, 0, query);
  assert.deepEqual(submit('سفارة مصر').map(node => node.href), submit('سفارة مصر').map(node => node.href));
  console.log(lang + ': 88 country, ' + aliases.length + ' spelling, ' + passports.length
    + ' passport and ' + Object.values(controls).flat().length + ' non-consular cases passed; empty/unknown and stable order verified.');
}

function assertNavigation(html, locale) {
  const { lang, prefix } = locale;
  const ar = lang === 'ar';
  const nav = html.match(/<header class="site-header">[\s\S]*?<nav\b([^>]*)>([\s\S]*?)<\/nav>/);
  assert(nav, `${lang}: missing header navigation`);
  assert.equal(attributes(nav[1])['aria-label'], ar ? 'التنقل' : 'Навигация');
  const items = [...nav[2].matchAll(/<a\b([^>]*)><span\b([^>]*)>([^<]+)<\/span><\/a>/g)];
  assert.deepEqual(items.map(([, anchor]) => new URL(attributes(anchor).href, pageUrl(prefix)).pathname),
    ['', 'regions/', 'maps/', 'faq/', 'support/', 'emergency/'].map(route => prefix + route));
  for (const [, , span, label] of items) {
    const data = attributes(span);
    assert(data['data-ru'] && data['data-ar'], `${lang}: missing navigation translation for ${label}`);
    assert.equal(label, data[`data-${lang}`]);
  }
  assert.equal(attributes(items[0][1])['aria-current'], 'page');
  assert.equal(attributes(items.at(-1)[1]).class, 'emergency-nav');
  assert.equal(items.at(-1)[3], ar ? 'الطوارئ' : 'Экстренная помощь');
  assert(!nav[2].includes('>112</a>'), `${lang}: a telephone number replaced the navigation label`);
}

function press(input, key) {
  let prevented = false;
  input.dispatchEvent({ type: 'keydown', key, preventDefault() { prevented = true; } });
  return prevented;
}

function typeIn(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function assertRegionCatalog({ nodes, regionCards }, { prefix }) {
  for (const [query, id] of regionCases) {
    typeIn(nodes['#region-query'], query);
    const result = regionCards.find(card => new URL(card.href).pathname === `${prefix}regions/${id}/`);
    assert(result && !result.hidden, `${prefix}regions/: missing region for ${query}`);
    assert(nodes['#region-empty'].hidden);
  }
}

function assertRegionKeyboard({ nodes, preferences, location }, { lang, prefix }, id) {
  const select = nodes[`#${id}`];
  const input = nodes[`#${id}-query`];
  const list = nodes[`#${id}-suggestions`];
  const options = select.options.filter(option => option.value);
  const isMap = id === 'map-region';
  const checkActive = option => {
    assert.equal(option.role, 'option');
    assert.equal(option.tabIndex, -1);
    assert.equal(option.id, input['aria-activedescendant']);
    assert.equal(option['aria-selected'], 'true');
    assert(option.classList.contains('is-active') && option.scrolledIntoView);
    assert.equal(list.children.filter(item => item['aria-selected'] === 'true').length, 1);
  };
  assert(press(input, 'ArrowUp'), `${lang} ${id}: first ArrowUp`);
  assert.equal(input['aria-expanded'], 'true');
  assert.equal(list.children.length, options.length);
  const last = list.children.at(-1);
  assert.equal(last.textContent, options.at(-1).dataset[lang]);
  checkActive(last);
  assert(press(input, 'ArrowDown'));
  checkActive(list.children[0]);
  assert.equal(last['aria-selected'], 'false');
  assert(!last.classList.contains('is-active'));
  const initialSelection = select.value;
  assert(press(input, 'Escape'));
  assert.equal(input['aria-expanded'], 'false');
  assert.equal(input['aria-activedescendant'], undefined);
  assert.equal(select.value, initialSelection);
  assert(press(input, 'ArrowDown'));
  checkActive(list.children[0]);
  assert.equal(press(input, 'Tab'), false);
  assert(list.hidden);
  assert.equal(select.value, initialSelection);
  const moscow = options.find(option => option.value === 'moscow-city');
  for (const query of ['Москва', 'موسكو']) {
    typeIn(input, query);
    assert.equal(input['aria-activedescendant'], undefined);
    assert(list.children.some(option => option.textContent === moscow.dataset[lang]), `${lang} ${id}: ${query}`);
    assert(press(input, 'ArrowDown'));
  }
  for (const [query, expected] of regionCases) {
    typeIn(input, query);
    const label = options.find(option => option.value === expected)?.dataset[lang];
    assert(list.children.some(option => option.textContent === label), `${lang} ${id}: missing region for ${query}`);
  }
  typeIn(input, '無結果');
  assert.equal(input['aria-activedescendant'], undefined);
  assert(list.children.every(option => option.role !== 'option'));
  assert.equal(press(input, 'Enter'), false);
  assert.equal(press(input, 'ArrowUp'), false);
  assert.equal(select.value, initialSelection);
  const kazan = options.find(option => option.value === 'tatarstan');
  const terms = isMap ? ['Казань', 'قازان'] : [kazan.dataset.ru, kazan.dataset.ar];
  for (const query of terms) {
    typeIn(input, query);
    assert(list.children.some(option => option.textContent === kazan.dataset[lang]), `${lang} ${id}: ${query}`);
  }
  assert(press(input, 'ArrowDown'));
  checkActive(list.children[0]);
  assert(press(input, 'Enter'));
  assert.equal(select.value, 'tatarstan');
  assert.equal(preferences.get('guide-region'), 'tatarstan');
  assert(list.hidden);
  if (isMap) assert.equal(location.searchParams.get('region'), 'tatarstan');
  else assert.equal(location.pathname, `${prefix}regions/tatarstan/`);
  typeIn(input, 'موسكو');
  list.children.find(option => option.textContent === moscow.dataset[lang]).click();
  assert.equal(select.value, 'moscow-city');
  if (isMap) assert.equal(location.searchParams.get('region'), 'moscow-city');
  else assert.equal(location.pathname, `${prefix}regions/moscow-city/`);
}

async function assertLanguageState(root, js, index, locale) {
  const { lang, prefix } = locale;
  const other = locales.find(candidate => candidate.lang !== lang);
  const open = async (target, route) => {
    const url = pageUrl(route);
    const html = readPage(root, url.pathname);
    assertLanguage(html, url.pathname, target);
    const page = await runPortal(js, { html, route: url.href, index, lang: target.lang });
    assert.equal(page.document.documentElement.dir, target.dir);
    return page;
  };
  const followLanguageLink = ({ nodes }, target, path) => {
    const link = nodes['#portal-language'];
    link.click();
    const url = pageUrl(link.href);
    assert.equal(url.pathname, `${target.prefix}${path}`);
    return url;
  };
  const home = await open(locale, prefix);
  assertRegionKeyboard(home, locale, 'portal-region');
  const embassy = await open(locale, prefix + 'maps/?mission=eg');
  assert.equal(embassy.nodes['#map-mission-eg'].hidden, false);
  assert.equal(embassy.nodes['#map-controls'].hidden, true);
  assert.equal(new URL(embassy.nodes['#map-frame'].src).searchParams.get('text'), 'Москва, Кропоткинский пер., 12');
  assert.equal(followLanguageLink(embassy, other, 'maps/').search, '?mission=eg');
  const map = await open(locale, `${prefix}maps/?category=такси#map-frame`);
  assertRegionKeyboard(map, locale, 'map-region');
  typeIn(map.nodes['#map-region-query'], 'Казань');
  assert(press(map.nodes['#map-region-query'], 'Enter'));
  const category = map.nodes['#map-category'];
  category.value = 'халяльный ресторан';
  category.dispatchEvent(new Event('change'));
  const updatedMapLink = pageUrl(map.nodes['#portal-language'].href);
  assert.equal(updatedMapLink.searchParams.get('region'), 'tatarstan');
  assert.equal(updatedMapLink.searchParams.get('category'), category.value);
  const changedMapUrl = followLanguageLink(map, other, 'maps/');
  assert.equal(changedMapUrl.href, updatedMapLink.href);
  assert.equal(changedMapUrl.hash, '#map-frame');
  const changedMap = await open(other, changedMapUrl.href);
  assert.equal(changedMap.nodes['#map-region'].value, 'tatarstan');
  assert.equal(changedMap.nodes['#map-category'].value, category.value);
  assert.equal(changedMap.nodes['#map-capital-name'].textContent, other.lang === 'ar' ? 'قازان' : 'Казань');
  const mapQuery = new URL(changedMap.nodes['#map-frame'].src).searchParams.get('text');
  assert.equal(mapQuery, new URL(map.nodes['#map-frame'].src).searchParams.get('text'));
  assert.match(mapQuery, /^Казань /);
  assert.equal(new URL(changedMap.nodes['#map-fallback'].href).searchParams.get('text'), mapQuery);
  assert.equal(followLanguageLink(changedMap, locale, 'maps/').search, changedMapUrl.search);

  const search = await open(locale, `${prefix}search/?region=moscow-city&category=такси`);
  const query = lang === 'ar' ? 'أريد بطاقة بنكية' : 'Я хочу сделать карту';
  const searchInput = search.nodes['#portal-query'];
  typeIn(searchInput, `${query} `);
  assert.equal(pageUrl(search.nodes['#portal-language'].href).searchParams.get('q'), `${query} `);
  assert.equal(followLanguageLink(search, other, 'search/').searchParams.get('q'), `${query} `);
  search.nodes['#portal-search'].dispatchEvent({ type: 'submit', preventDefault() {} });
  const changedSearchUrl = followLanguageLink(search, other, 'search/');
  assert.equal(changedSearchUrl.searchParams.get('q'), query);
  assert.equal(changedSearchUrl.searchParams.get('region'), 'moscow-city');
  assert.equal(changedSearchUrl.searchParams.get('category'), 'такси');
  const changedSearch = await open(other, changedSearchUrl.href);
  assert.equal(changedSearch.nodes['#portal-query'].value, query);
  assert.equal(new URL(changedSearch.nodes['#portal-results'].children[0].href).pathname, `${other.prefix}finance/money/`);
  assert.equal(followLanguageLink(changedSearch, locale, 'search/').search, changedSearchUrl.search);

  const homeSearch = await open(locale, prefix);
  typeIn(homeSearch.nodes['#portal-query'], query);
  const changedHomeUrl = followLanguageLink(homeSearch, other, '');
  const changedHome = await open(other, changedHomeUrl.href);
  assert.equal(changedHome.nodes['#portal-query'].value, query);
  assert.equal(new URL(changedHome.nodes['#portal-suggestions'].children[0].href).pathname, `${other.prefix}finance/money/`);
}

async function assertCopyInteraction(html, { document, clipboard }, lang, inPhrasebook) {
  const [buttonMarkup] = html.match(/<button\b[^>]*class="copy-phrase"[^>]*>/) ?? [];
  assert(buttonMarkup, `${lang}: missing Russian phrase copy button`);
  const phrase = attributes(buttonMarkup)['data-phrase'];
  assert.match(phrase, /[А-Яа-яЁё]/u);
  const status = domNode();
  const row = inPhrasebook ? { querySelector: () => status } : null;
  const article = { querySelector: () => null };
  let shown = row ? status : null;
  const button = {
    dataset: { phrase },
    closest: selector => selector === '.phrase-item' ? row : article,
    parentElement: { after: node => { shown = node; } }
  };
  const click = { type: 'click', target: { closest: () => button } };
  let copied;
  clipboard.writeText = async value => { copied = value; };
  await document.dispatchEvent(click);
  assert.equal(copied, phrase, `${lang}: clipboard must receive the original Russian phrase`);
  assert.equal(shown?.textContent, lang === 'ar' ? 'تم نسخ العبارة' : 'Фраза скопирована');
  if (!inPhrasebook) assert.equal(shown.role, 'status', `${lang}: inline copy status must be announced`);
  clipboard.writeText = async () => { throw Error('Clipboard access denied'); };
  await document.dispatchEvent(click);
  assert.equal(shown?.textContent, lang === 'ar'
    ? 'تعذّر النسخ. حدّد العبارة وانسخها يدويًا.' : 'Не удалось скопировать. Выделите фразу вручную.');
}

async function testPortal() {
  const root = resolveSiteRoot();
  const js = readText(root, 'portal.js');
  const css = readText(root, 'portal.css');
  const index = JSON.parse(readText(root, 'search-index.json'));
  const articles = {
    'health/': ['href="tel:103"', 'href="tel:112"', 'class="ru-phrase"', 'class="article-support"', 'maps/?category='],
    'health/safety/': ['href="tel:102"', 'href="tel:112"'],
    'culture/mosques/': ['maps/?category=', 'class="article-support"'],
    'food/delivery/': ['maps/?category=', 'class="related"'],
    'emergency/': ['href="tel:112"']
  };
  assert.equal(cases.length, 28);
  assert(css.includes('html[data-theme="light"] .portal-header .wordmark [lang="ar"]{color:var(--accent)}'));
  assert(css.includes('html[data-theme="dark"]'));
  assert(js.includes("const requestedCategory=new URLSearchParams(location.search).get('category')"));
  for (const slug of sections) {
    assert(fs.statSync(path.join(root, 'section-art', `${slug}.jpg`)).size > 10000, `${slug} illustration missing`);
  }
  for (const locale of locales) {
    const { prefix, lang } = locale;
    const htmlFor = localRoute => {
      const route = prefix + localRoute;
      const html = readPage(root, route);
      assertLanguage(html, route, locale);
      assertInternalLinks(root, html, route);
      return html;
    };
    const home = htmlFor('');
    await assertIndexLifecycle(js, htmlFor, index, locale);
    await assertSupportConfirmation(js, htmlFor, index, locale);
    assertNavigation(home, locale);
    const previousHome = home.replace(/ data-search-index-url="[^"]+"/, '');
    await runPortal(js, { html: previousHome, route: prefix, index, lang });
    const legacyHome = await runPortal(js, { html: home, route: `${prefix}?source=legacy#visa`, index, lang });
    assert.deepEqual(legacyHome.redirects, [`${origin}${prefix}arrival/visa/?source=legacy`]);
    const topicLinks = [...home.matchAll(/<a class="home-topic-link" href="([^"]+)">([\s\S]*?)<\/a>/g)];
    for (const [label, expectedRoute] of [
      ['Приезд и первые шаги', 'arrival/visa/'],
      ['Банки и финансы', 'finance/money/'],
      ['Документы и миграция', 'documents/'],
      ['Посольства и консульства в России', 'documents/embassies/'],
      ['Образование', 'education/']
    ]) {
      const link = topicLinks.find(([, , body]) => body.includes(`data-ru="${label}"`));
      assert(link, `${prefix} Missing homepage topic: ${label}`);
      assert.equal(new URL(link[1], origin + prefix).pathname, prefix + expectedRoute, label);
    }
    const emergencyMain = htmlFor('emergency/').match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    assert.equal((emergencyMain.match(/<h[12] data-ru="Экстренная помощь"/g) || []).length, 1);
    const callout = emergencyMain.indexOf('class="emergency-callout"');
    assert(callout >= 0 && callout < emergencyMain.indexOf('<picture'), 'Call instructions precede illustration in reading order');
    for (const number of ['112','101','102','103','104']) assert(emergencyMain.includes('href="tel:' + number + '"'));
    const faq = htmlFor('faq/');
    for (const category of ['мечеть','халяльный магазин']) {
      const expected = 'maps/?category=' + encodeURIComponent(category);
      assert([...faq.matchAll(/class="faq-answer-link"><a href="([^"]+)"/g)].some(([,href]) =>
        new URL(href, origin + prefix + 'faq/').href === origin + prefix + expected), category);
    }
    const procedures = [
      ['health/', 'medical-exam', ['30 календарных дней со дня въезда', 'год со дня предыдущего'], ['30 يومًا تقويميًا من تاريخ دخول', 'سنة من تاريخ الفحص السابق']],
      ['health/', 'fingerprints', ['90 календарных дней со дня въезда', 'один раз'], ['90 يومًا تقويميًا من تاريخ الدخول', 'مرة واحدة']],
      ['documents/', 'arrival-notice', ['7 рабочих дней со дня прибытия по адресу', '500 ₽'], ['7 أيام عمل من تاريخ وصولك إلى عنوان السكن', '500 روبل']],
      ['documents/', 'amina', ['3 рабочих дней со смены места'], ['3 أيام عمل من تغيّر مكان']],
      ['documents/', 'migration-card', ['3 дней с момента утраты или порчи', 'бесплатно'], ['3 أيام من فقدان بطاقة الهجرة أو تلفها', 'مجانًا']],
      ['documents/', 'study-stay', ['20 дней до окончания разрешённого пребывания', '1 000 ₽'], ['انتهاء مدة الإقامة المسموح بها بـ20 يومًا', '1 000 روبل']]
    ];
    for (const [page, anchor, ruTerms, arTerms] of procedures) {
      const section = htmlFor(page).split('<section id="' + anchor + '">')[1]?.split('</section>')[0];
      const visible = section?.match(new RegExp('<div data-language="' + lang + '">([\\s\\S]*?)</div>'))?.[1];
      assert(visible && (lang === 'ar' ? arTerms : ruTerms).every(term => visible.includes(term)), prefix + page + '#' + anchor);
    }
    const missionsPage = htmlFor('documents/embassies/');
    const morocco = missionsPage.match(/id="mission-ma">([\s\S]*?)<\/details>/)[1];
    const address = 'Москва, Пречистенский переулок, д. 8, стр. 2';
    assert(morocco.includes(address) && morocco.includes('https://dgp.mid.ru/currentinfo/embassy/MAR/'));
    assert(htmlFor('maps/').includes('data-address="' + address + '"'));
    const countryIds = [...missionsPage.matchAll(/<details name="mission" id="mission-([a-z]{2})">/g)].map(match => match[1]);
    assert.equal(new Set(countryIds).size, 22, 'Each citizenship has its own entry');
    for (const [, code, body] of missionsPage.matchAll(/<details name="mission" id="mission-([a-z]{2})">([\s\S]*?)<\/details>/g)) {
      const mapLink = body.match(/<a href="([^"]*maps\/\?mission=[a-z]{2})"([^>]*)>/);
      if (code === 'km') { assert.equal(mapLink, null); continue; }
      assert(mapLink && !mapLink[2].includes('target='), code);
      assert.equal(new URL(mapLink[1], origin + prefix + 'documents/embassies/').pathname, prefix + 'maps/');
      assert(mapLink[1].endsWith('?mission=' + code));
    }
    for (const route of ['documents/', 'emergency/', 'regions/moscow-city/']) {
      const links = [...htmlFor(route).matchAll(/href="([^"]+)"/g)];
      assert(links.some(([, href]) => new URL(href, origin + prefix + route).pathname === prefix + 'documents/embassies/'), route);
    }
    const comoros = missionsPage.match(/id="mission-km">([\s\S]*?)<\/details>/)[1];
    assert(comoros.includes('https://mirex.egouv.km/') && !comoros.includes('yandex.ru/maps'));
    assert(index.some(item => item.url === 'documents/embassies/' && item.keys.includes('قنصلية')));
    for (const [article, fragments] of Object.entries(articles)) {
      const html = htmlFor(article);
      for (const fragment of fragments) assert(html.includes(fragment), `${prefix}${article} missing ${fragment}`);
    }
    for (const slug of sections) {
      assert(htmlFor(`${slug}/`).includes(`section-art/${slug}.jpg`), `${prefix}${slug}/ missing illustration`);
    }
    const search = await runPortal(js, { html: htmlFor('search/'), route: `${prefix}search/`, index, lang });
    assertSearch(root, search, index, locale);
    assertConsularSearch(root, search, index, locale);
    const empty = await runPortal(js, { html: htmlFor('search/'), route: prefix + 'search/?q=++', index, lang });
    assert(empty.nodes['#portal-results'].hidden, 'empty query must leave results hidden');
    const template = index.find(item => item.url === 'documents/embassies/');
    const tiedIndex = [{ ...template, url: 'support/' }, { ...template, url: 'about/' }];
    const tied = await runPortal(js, {
      html: htmlFor('search/').replace(/ data-search-index-url="[^"]+"/, ''),
      route: prefix + 'search/?q=' + encodeURIComponent('سفارة مصر'), index: tiedIndex, lang
    });
    assert.deepEqual(tied.nodes['#portal-results'].children.map(node => new URL(node.href).pathname),
      [prefix + 'support/', prefix + 'about/'], 'identical scores retain index order');
    const regions = await runPortal(js, { html: htmlFor('regions/'), route: `${prefix}regions/`, index, lang });
    assertRegionCatalog(regions, locale);
    const theme = search.document.documentElement.dataset;
    const toggle = search.nodes['#portal-theme'];
    const initial = lang === 'ar' ? 'dark' : 'light';
    assert.equal(theme.theme, initial);
    for (const expected of [initial === 'dark' ? 'light' : 'dark', initial]) {
      toggle.dispatchEvent({ type: 'click' });
      assert.equal(theme.theme, expected);
      assert.equal(search.preferences.get('guide-theme'), expected);
    }
    await assertCopyInteraction(htmlFor('phrases/'), search, lang, true);
    await assertCopyInteraction(htmlFor('health/'), search, lang, false);
    await assertLanguageState(root, js, index, locale);
  }
  console.log(`Passed ${cases.length} general and ${regionCases.length} regional search queries in each language, copy success and failure, 14 illustrations, links, navigation, both themes, keyboard region selection and language switching (${root}).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await testPortal();
