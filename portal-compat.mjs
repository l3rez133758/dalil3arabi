export const mirroredRoutes = ['about/', 'support/', 'maps/', 'regions/crimea/', 'regions/sevastopol/'];

const repeatedSections = ['documents', 'education', 'housing', 'mobile', 'transport', 'health', 'culture', 'emergency'];
const articleAliases = [
  ...repeatedSections.map(section => [`${section}/${section}/`, `${section}/`]),
  ['daily/apps/', 'daily/'],
  ['shopping/marketplaces/', 'shopping/']
];

export const legacyArticleRoutes = new Map(
  ['', 'ar/'].flatMap(prefix => articleAliases.map(([from, to]) => [
    `${prefix}${from}`, `/${prefix}${to}`
  ]))
);

export function legacyArticlePage(target, siteUrl) {
  const arabic = target.startsWith('/ar/');
  const label = arabic ? 'انتقل إلى الصفحة الحالية' : 'Перейти на актуальную страницу';
  return `<!doctype html><html lang="${arabic ? 'ar' : 'ru'}" dir="${arabic ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${siteUrl}${target}"><script>location.replace(${JSON.stringify(target)} + location.search + location.hash);</script><meta http-equiv="refresh" content="1;url=${target}"><title>${label} · Dalil Russia</title></head><body><main><h1>${label}</h1><a href="${target}">${label}</a></main></body></html>`;
}

export function distMirror(page, route, siteUrl) {
  const mirror = page.replace(/\b(href|src)="([^"]+)"/g, (original, attribute, value) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(value)) return original;
    const url = new URL(value, `${siteUrl}/${route}`);
    return `${attribute}="${url.pathname}${url.search}${url.hash}"`;
  });
  return mirror.includes('<meta name="robots" content="noindex,follow">')
    ? mirror
    : mirror.replace('<link rel="canonical"', '<meta name="robots" content="noindex,follow"><link rel="canonical"');
}
