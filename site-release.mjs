import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));
// Date of the last verified release before Git-based detection.
const baselineDate = '2026-12-04';
const visibleInputs = [
  'content.js', 'arabic-copy.js', 'arrival-housing.js', 'article-review.mjs', 'faq-extra.mjs', 'embassy-directory.mjs',
  'portal-extra.mjs', 'phrasebook.mjs', 'mosques.js', 'regions.js', 'region-directory.js',
  'regional-profiles.js', 'rent-prices.js', 'settlements.json', 'regional-page.mjs', 'map-page.mjs',
  'portal.js', 'portal.css', 'style.css', 'artwork.mjs', 'intro-loader.js', 'connecting-worlds.html',
  'flags/', 'section-art/', ':(top,glob)*.svg', ':(top,glob)*.png', ':(top,glob)*.jpg'
];
const mixedTemplates = ['build-pages.mjs', 'generate-ar.mjs'];
const moscowDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit'
});

function isoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

function embeddedDate(html) {
  const date = html?.match(/<p class="homepage-updated">[\s\S]*?<time datetime="([^"]+)"/)?.[1];
  return date && isoDate(date) ? date : baselineDate;
}

function localizedText(source) {
  return (source?.match(/[\p{Script=Cyrillic}\p{Script=Arabic}]+(?:[ \t\d.,:!?«»–—-]+[\p{Script=Cyrillic}\p{Script=Arabic}]+)*/gu) || [])
    .map(value => value.replace(/\s+/gu, ' ')).sort().join('\n');
}

export function resolveSiteReleaseDate(root = projectRoot) {
  const run = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
  const read = (...args) => {
    const result = run(...args);
    return result.status === 0 ? result.stdout : undefined;
  };
  const prefix = read('rev-parse', '--show-prefix');
  if (prefix === undefined || prefix.trim()) {
    try { return embeddedDate(fs.readFileSync(path.join(root, 'index.html'), 'utf8')); }
    catch { return baselineDate; }
  }
  const fallback = embeddedDate(read('show', 'HEAD:index.html'));
  const shallow = read('rev-parse', '--is-shallow-repository')?.trim() === 'true';
  const boundaryPath = shallow && read('rev-parse', '--path-format=absolute', '--git-path', 'shallow')?.trim();
  const boundaries = new Set(boundaryPath && fs.existsSync(boundaryPath)
    ? fs.readFileSync(boundaryPath, 'utf8').trim().split(/\s+/) : []);
  const commits = read('log', '--first-parent', '--format=%H%x09%ct%x09%(trailers:key=Site-Update,valueonly,separator=%x2C)');
  for (const line of commits?.split(/\r?\n/) || []) {
    if (!line) continue;
    const [sha, timestamp, trailer] = line.split('\t');
    const decision = trailer?.trim().toLowerCase();
    if (decision === 'no' || (boundaries.has(sha) && decision !== 'yes')) continue;
    if (decision !== 'yes') {
      const parent = read('rev-parse', '--verify', `${sha}^1`)?.trim();
      const changed = parent
        ? run('diff', '--quiet', '-w', '--no-ext-diff', parent, sha, '--', ...visibleInputs).status === 1
        : Boolean(read('diff-tree', '--root', '--no-commit-id', '-r', '--name-only', sha, '--', ...visibleInputs)?.trim());
      const templateTextChanged = !changed && mixedTemplates.some(file =>
        localizedText(read('show', `${sha}:${file}`)) !== localizedText(parent && read('show', `${parent}:${file}`))
      );
      if (!changed && !templateTextChanged) continue;
    }
    const parts = Object.fromEntries(moscowDate.formatToParts(Number(timestamp) * 1000).map(({ type, value }) => [type, value]));
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    return shallow && fallback > date ? fallback : date;
  }
  return fallback;
}

export const lastContentUpdate = resolveSiteReleaseDate();

const russianMonths = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const arabicMonths = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران',
  'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];

export function formatReleaseDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (!isoDate(value)) {
    throw new Error(`Invalid last content update date: ${value}`);
  }
  const day = date.getUTCDate(), month = date.getUTCMonth(), year = date.getUTCFullYear();
  return [`${day} ${russianMonths[month]} ${year} года`, `${day} ${arabicMonths[month]} ${year}`];
}
