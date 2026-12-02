import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const origin = 'https://dalilrussia.com';
const sections = ['arrival', 'documents', 'education', 'housing', 'career', 'finance', 'mobile',
  'transport', 'food', 'shopping', 'daily', 'health', 'culture', 'emergency'];
const buildData = ['portal.css', 'portal.js', 'content.js', 'arrival-housing.js', 'arabic-copy.js',
  'mosques.js', 'regions.js', 'region-directory.js', 'regional-profiles.js', 'rent-prices.js',
  'settlements.json'];
const generators = ['build-pages.mjs', 'generate-ar.mjs', 'artwork.mjs', 'map-page.mjs',
  'regional-page.mjs', 'portal-extra.mjs', 'faq-extra.mjs', 'phrasebook.mjs', 'article-review.mjs'];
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
  ['Я хочу найти мечеть','culture/mosques/'],['Мне нужно записаться к врачу','health/health/'],
  ['Я хочу найти работу','career/'],['أريد أكل','food/'],['عايز أكل','food/'],
  ['بدي آكل','food/'],['وين ألقى مطعم','food/'],['أبغى شريحة','mobile/'],
  ['أريد بطاقة بنكية','finance/money/'],['وين المسجد','culture/mosques/'],
  ['بدي أروح للدكتور','health/health/'],['عايز شغل','career/']
];

function domNode(props = {}) {
  const listeners = new Map();
  return Object.assign({
    children: [], dataset: {}, hidden: false, textContent: '',
    setAttribute(name, value) { this[name] = value; },
    addEventListener(type, handler) { listeners.set(type, handler); },
    dispatchEvent(event) { return listeners.get(event.type)?.(event); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; }
  }, props);
}

async function runPortal(js, { html, route, index, lang }) {
  const wordmark = html.match(/<a class="wordmark"([^>]*)>/)?.[1];
  const script = html.match(/<script\b[^>]*\bsrc="([^"]*\/portal\.js(?:\?[^\"]*)?|portal\.js(?:\?[^\"]*)?)"/)?.[1];
  assert(wordmark && script, `${route} missing the wordmark or portal script`);
  const location = pageUrl(route);
  const nodes = {
    '.wordmark': domNode({ href: new URL(attributes(wordmark).href, location).href }),
    '#portal-language': domNode(), '#portal-theme': domNode(),
    '#portal-search': domNode(), '#portal-query': domNode({ value: '' }), '#portal-results': domNode()
  };
  const document = domNode({
    documentElement: domNode(), currentScript: { src: new URL(script, location).href },
    querySelector: selector => nodes[selector] ?? null,
    querySelectorAll: () => [], createElement: tag => domNode({ tag })
  });
  const preferences = new Map([['guide-theme', lang === 'ar' ? 'dark' : 'light']]);
  const requests = [];
  const clipboard = {};
  const submittedUrls = [];
  vm.runInNewContext(js, {
    document, location, URL, URLSearchParams, Event, navigator: { clipboard },
    matchMedia: () => ({ matches: true }),
    localStorage: { getItem: key => preferences.get(key), setItem: (key, value) => preferences.set(key, value) },
    fetch: async url => {
      requests.push(url);
      return { ok: true, json: async () => index };
    },
    history: { replaceState: (_state, _title, url) => submittedUrls.push(url) }
  }, { filename: 'portal.js' });
  // Wait for the shared index to load before submitting the searches.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 1, `${route} search index requests`);
  assert.equal(new URL(requests[0], location).pathname, '/search-index.json', `${route} shared index`);
  assert.equal(document.documentElement.lang, lang, `${route} runtime language`);
  return { document, nodes, clipboard, preferences, submittedUrls };
}

function assertSearch(root, { document, nodes, submittedUrls }, index, { lang, dir, prefix }) {
  const ar = lang === 'ar';
  assert.equal(document.documentElement.dir, dir, `${lang} runtime direction`);
  assert.equal(nodes['#portal-language'].href, ar ? '/search/' : '/ar/search/');
  assert.equal(nodes['#portal-theme']['aria-label'], ar ? 'تغيير المظهر' : 'Сменить тему');
  for (const [query, expected] of cases) {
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
      && first.children[0].textContent === (ar ? 'كيف أجد أقرب مسجد؟' : 'Как найти ближайшую мечеть?');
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
    'health/health/': ['href="tel:103"', 'href="tel:112"', 'class="ru-phrase"', 'class="article-support"', 'maps/?category='],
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
    assertNavigation(htmlFor(''), locale);
    for (const [article, fragments] of Object.entries(articles)) {
      const html = htmlFor(article);
      for (const fragment of fragments) assert(html.includes(fragment), `${prefix}${article} missing ${fragment}`);
    }
    for (const slug of sections) {
      assert(htmlFor(`${slug}/`).includes(`section-art/${slug}.jpg`), `${prefix}${slug}/ missing illustration`);
    }
    const search = await runPortal(js, { html: htmlFor('search/'), route: `${prefix}search/`, index, lang });
    assertSearch(root, search, index, locale);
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
    await assertCopyInteraction(htmlFor('health/health/'), search, lang, false);
  }
  console.log(`Passed ${cases.length} search queries in each language, copy success and failure, 14 illustrations, links, navigation and both themes (${root}).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await testPortal();
