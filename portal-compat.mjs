import fs from 'node:fs';
import path from 'node:path';

const distFiles = JSON.parse(fs.readFileSync(new URL('./dist-legacy-paths.json', import.meta.url), 'utf8'));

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

export const legacyDistRoutes = new Map(distFiles.map(file => {
  const route = file.replace(/index\.html$/, '');
  const target = route === 'regions/sevastopol/' ? '/regions/crimea/' : legacyArticleRoutes.get(route) || `/${route}`;
  return [file, target];
}));

export function legacyArticlePage(target, siteUrl, { arabicTarget } = {}) {
  const arabic = target.startsWith('/ar/');
  const label = arabic ? 'انتقل إلى الصفحة الحالية' : 'Перейти на актуальную страницу';
  const destination = arabicTarget ? `
const requestedLanguage = new URLSearchParams(location.search).get('lang');
let language = requestedLanguage;
if (language !== 'ar' && language !== 'ru') {
  try { language = localStorage.getItem('guide-language'); } catch {}
}
const destination = language === 'ar' ? ${JSON.stringify(arabicTarget)} : ${JSON.stringify(target)};
location.replace(destination + location.search + location.hash);`
    : `location.replace(${JSON.stringify(target)} + location.search + location.hash);`;
  return `<!doctype html><html lang="${arabic ? 'ar' : 'ru'}" dir="${arabic ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${siteUrl}${target}"><script>${destination}</script><meta http-equiv="refresh" content="1;url=${target}"><title>${label} · Dalil Russia</title></head><body><main><h1>${label}</h1><a href="${target}">${label}</a></main></body></html>`;
}

function arabicDistTarget(target) {
  return target.endsWith('/') ? `/ar${target}` : undefined;
}

export function legacyDistPage(target, siteUrl) {
  return legacyArticlePage(target, siteUrl, { arabicTarget: arabicDistTarget(target) });
}

export function referencesLegacyRuntime(html, pageUrl) {
  for (const [, reference] of html.matchAll(/\b(?:href|src)="([^"]*portal\.js[^"]*)"/gi)) {
    try {
      const url = new URL(reference, pageUrl);
      if (url.origin === pageUrl.origin && url.pathname === '/dist/portal.js') return true;
    } catch { /* General link validation reports malformed local paths. */ }
  }
  return false;
}

export function validateLegacyDist(root, listed, siteUrl) {
  const errors = [];
  const dist = path.join(root, 'dist');
  if (fs.existsSync(path.join(dist, 'portal.js'))) errors.push('dist/portal.js: obsolete runtime must be absent');
  for (const route of listed) {
    if (route === 'dist' || route.startsWith('dist/')) errors.push(`Sitemap lists legacy URL: /${route}`);
  }
  for (const [file, target] of legacyDistRoutes) {
    const alias = path.join(dist, file);
    if (!fs.existsSync(alias) || fs.readFileSync(alias, 'utf8').replaceAll('\r\n', '\n') !== legacyDistPage(target, siteUrl)) {
      errors.push(`dist/${file}: missing or invalid redirect to ${target}`);
    }
    for (const destination of [target, arabicDistTarget(target)].filter(Boolean)) {
      const targetFile = destination.endsWith('/') ? `${destination}index.html` : destination;
      if (!fs.existsSync(path.join(root, targetFile.slice(1)))) {
        errors.push(`dist/${file}: missing redirect target ${destination}`);
      }
    }
  }
  function checkUnregistered(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) checkUnregistered(file);
      else if (/\.html$/i.test(entry.name)) {
        const relative = path.relative(dist, file).split(path.sep).join('/');
        if (!legacyDistRoutes.has(relative)) errors.push(`dist/${relative}: unregistered legacy HTML`);
      }
    }
  }
  if (fs.existsSync(dist)) checkUnregistered(dist);
  return errors;
}
