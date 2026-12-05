import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { publicPageContent } from './site-html.mjs';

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

// Compare the two revisions' rendered visitor-facing content, without Git in either build.
function templateContent(read, sha) {
  const sources = (read('ls-tree', '--name-only', sha) ?? '').split(/\r?\n/);
  if (!sources.includes('build-pages.mjs')) return '[]';
  const snapshot = fs.mkdtempSync(path.join(os.tmpdir(), 'dalil-release-render-'));
  try {
    for (const file of sources.filter(file => /^[\w.-]+\.(?:mjs|js|json|css)$/.test(file) && !file.startsWith('test-'))) {
      const content = read('show', sha + ':' + file);
      if (content === undefined) throw new Error('Cannot read ' + file + ' from ' + sha);
      fs.writeFileSync(path.join(snapshot, file), content);
    }
    const build = spawnSync(process.execPath, ['build-pages.mjs'], {
      cwd: snapshot, env: { ...process.env, PORTAL_OUTPUT_ROOT: snapshot },
      encoding: 'utf8', timeout: 30000
    });
    if (build.status !== 0) throw new Error('Cannot render release ' + sha + ': ' + (build.stderr || build.error));
    const pages = fs.readdirSync(snapshot, { recursive: true }).filter(file => /\.html?$/i.test(file))
      .map(file => file.split(path.sep).join('/')).filter(file => !file.startsWith('dist/')).sort();
    return JSON.stringify(pages.map(file => {
      const route = file.replace(/(^|\/)index\.html$/, '$1');
      return [route, publicPageContent(fs.readFileSync(path.join(snapshot, file), 'utf8'), new URL(route, 'https://dalilrussia.com/'))];
    }));
  } finally {
    fs.rmSync(snapshot, { recursive: true, force: true });
  }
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
      const templateChanged = !changed && parent &&
        run('diff', '--quiet', '--no-ext-diff', parent, sha, '--', ...mixedTemplates).status === 1;
      const templateTextChanged = templateChanged && templateContent(read, sha) !== templateContent(read, parent);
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
