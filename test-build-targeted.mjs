import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { legacyDistRoutes, validateLegacyDist } from './portal-compat.mjs';
import { formatReleaseDate, lastContentUpdate } from './site-release.mjs';
import { readText, resolveSiteRoot } from './test-portal-targeted.mjs';

const root = resolveSiteRoot();
const siteUrl = 'https://dalilrussia.com';
const sitemap = new Set([...readText(root, 'sitemap.xml')
  .matchAll(/<loc>https:\/\/dalilrussia\.com\/([^<]*)<\/loc>/g)].map(([, route]) => route));

test('all legacy dist pages are validated and lead directly to current destinations', () => {
  assert.deepEqual(validateLegacyDist(root, sitemap, siteUrl), []);
  const suffix = '?q=%D0%9E%D1%80%D0%B5%D0%BB&category=bank&region=oryol&x=1&x=2';
  const hash = '#%D8%A7';
  for (const [file, target] of [
    ['index.html', '/'], ['maps/index.html', '/maps/'], ['search/index.html', '/search/'],
    ['documents/documents/index.html', '/documents/'], ['regions/sevastopol/index.html', '/regions/crimea/'],
    ['connecting-worlds.html', '/connecting-worlds.html']
  ]) {
    assert.equal(legacyDistRoutes.get(file), target);
    const markup = readText(root, `dist/${file}`);
    const script = markup.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert(script, file);
    assert(markup.includes(`href="${siteUrl}${target}"`), file);
    assert(markup.includes(`http-equiv="refresh" content="1;url=${target}"`), file);
    const follow = (search, preference) => {
      let destination;
      vm.runInNewContext(script, {
        URLSearchParams,
        location: { search, hash, replace: value => { destination = value; } },
        localStorage: { getItem() {
          if (preference === 'blocked') throw new Error('Storage disabled');
          return preference;
        } }
      });
      return destination;
    };
    const arabic = target.endsWith('/') ? `/ar${target}` : target;
    assert.equal(follow(suffix, 'blocked'), target + suffix + hash);
    assert.equal(follow(suffix, 'ar'), arabic + suffix + hash);
    assert.equal(follow(suffix + '&lang=ar', 'ru'), arabic + suffix + '&lang=ar' + hash);
    assert.equal(follow(suffix + '&lang=ru', 'ar'), target + suffix + '&lang=ru' + hash);
  }
});

test('dist validator catches stale, missing, unregistered and indexed pages', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'dalil-dist-validation-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const write = (file, content) => {
    const destination = path.join(fixture, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
  };
  for (const [file, target] of legacyDistRoutes) {
    write(`dist/${file}`, readText(root, `dist/${file}`));
    if (target.endsWith('/')) {
      write(`${target.slice(1)}index.html`, '');
      write(`ar/${target.slice(1)}index.html`, '');
    } else write(target.slice(1), '');
  }
  assert.deepEqual(validateLegacyDist(fixture, new Set(), siteUrl), []);
  write('dist/index.html', '<link rel="canonical" href="https://example.github.io/">');
  write('dist/forgotten/index.html', '<p>Old page</p>');
  fs.unlinkSync(path.join(fixture, 'dist', 'search', 'index.html'));
  fs.unlinkSync(path.join(fixture, 'ar', 'maps', 'index.html'));
  const errors = validateLegacyDist(fixture, new Set(['dist/', 'dist/forgotten/']), siteUrl);
  assert(errors.includes('dist/index.html: missing or invalid redirect to /'));
  assert(errors.includes('dist/search/index.html: missing or invalid redirect to /search/'));
  assert(errors.includes('dist/maps/index.html: missing redirect target /ar/maps/'));
  assert(errors.includes('dist/forgotten/index.html: unregistered legacy HTML'));
  assert(errors.includes('Sitemap lists legacy URL: /dist/forgotten/'));
});

test('both homepage dates come from one release date and use localized months', () => {
  const examples = [
    ['2026-12-03', ['3 декабря 2026 года', '3 كانون الأول 2026']],
    ['2028-02-29', ['29 февраля 2028 года', '29 شباط 2028']],
    ['2027-01-01', ['1 января 2027 года', '1 كانون الثاني 2027']]
  ];
  for (const [date, labels] of examples) assert.deepEqual(formatReleaseDate(date), labels);
  for (const date of ['2026-02-29', '2026-13-01', '2026-12-3']) assert.throws(() => formatReleaseDate(date));
  const labels = formatReleaseDate(lastContentUpdate);
  for (const [index, prefix] of ['', 'ar/'].entries()) {
    const block = readText(root, `${prefix}index.html`).match(/<p class="homepage-updated">([\s\S]*?)<\/p>/)?.[1];
    assert(block?.includes(`<time datetime="${lastContentUpdate}">`), prefix);
    assert(block.includes(`>${labels[index]}</span></time>`), prefix);
  }
});

test('only index content changes the search URL in both languages', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'dalil-search-build-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  for (const file of ['portal.css', 'portal.js', 'content.js', 'arrival-housing.js', 'arabic-copy.js',
    'mosques.js', 'regions.js', 'region-directory.js', 'regional-profiles.js', 'rent-prices.js']) {
    fs.copyFileSync(path.join(root, file), path.join(fixture, file));
  }
  function build() {
    const generator = fileURLToPath(new URL('./build-pages.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [generator], {
      env: { ...process.env, PORTAL_OUTPUT_ROOT: fixture }, encoding: 'utf8'
    });
    assert.equal(result.status, 0, result.stderr);
    const bytes = fs.readFileSync(path.join(fixture, 'search-index.json'));
    const version = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    const assetVersions = [];
    for (const route of ['', 'ar/', 'search/', 'ar/search/']) {
      const html = readText(fixture, `${route}index.html`);
      const form = html.match(/<form\b[^>]*\bid="portal-search"[^>]*>/)?.[0];
      assert(form?.includes(`data-search-index-url="/search-index.json?v=${version}"`), route);
      assetVersions.push(html.match(/portal\.js\?v=([\da-f]+)/)?.[1]);
    }
    assert(assetVersions.every(Boolean));
    return { version, assetVersions };
  }
  const original = build();
  assert.deepEqual(build(), original, 'rebuilding identical index bytes keeps both versions');
  let latest = original;
  for (const keyword of ['поисковая проверка', 'اختبار البحث']) {
    fs.appendFileSync(path.join(fixture, 'content.js'),
      `;window.guideContent.topics.find(topic => topic.id === 'money').keys.push(${JSON.stringify(keyword)});\n`);
    const changed = build();
    assert.notEqual(changed.version, latest.version, 'content-only changes must replace the search URL');
    assert.deepEqual(changed.assetVersions, original.assetVersions, 'the JS asset is unchanged');
    latest = changed;
  }
  fs.appendFileSync(path.join(fixture, 'portal.css'), '\n/* cache version regression fixture */\n');
  const styled = build();
  assert.equal(styled.version, latest.version, 'unrelated CSS changes keep the same search URL');
  assert.notDeepEqual(styled.assetVersions, latest.assetVersions);
});
