import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { legacyDistRoutes, referencesLegacyRuntime, validateLegacyDist } from './portal-compat.mjs';
import { formatReleaseDate, lastContentUpdate, resolveSiteReleaseDate } from './site-release.mjs';
import { readText, resolveSiteRoot } from './test-portal-targeted.mjs';

import { checkInternalAnchors } from './site-html.mjs';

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
  write('dist/portal.js', '/* obsolete runtime fixture */');
  fs.unlinkSync(path.join(fixture, 'dist', 'search', 'index.html'));
  fs.unlinkSync(path.join(fixture, 'ar', 'maps', 'index.html'));
  const errors = validateLegacyDist(fixture, new Set(['dist/', 'dist/forgotten/']), siteUrl);
  assert(errors.includes('dist/index.html: missing or invalid redirect to /'));
  assert(errors.includes('dist/search/index.html: missing or invalid redirect to /search/'));
  assert(errors.includes('dist/maps/index.html: missing redirect target /ar/maps/'));
  assert(errors.includes('dist/forgotten/index.html: unregistered legacy HTML'));
  assert(errors.includes('dist/portal.js: obsolete runtime must be absent'));
  assert(errors.includes('Sitemap lists legacy URL: /dist/forgotten/'));
  const page = new URL('/ar/', siteUrl);
  assert(referencesLegacyRuntime('<script src="../dist/portal.js?v=old"></script>', page));
  assert(referencesLegacyRuntime(`<link rel="preload" href="${siteUrl}/dist/portal.js">`, page));
  assert(!referencesLegacyRuntime('<script src="/portal.js?v=current"></script>', page));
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

test('internal anchor checks decode both languages and identify missing HTML targets', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'dalil-anchor-check-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const ru = path.join(fixture, 'index.html'), ar = path.join(fixture, 'ar/index.html');
  fs.mkdirSync(path.dirname(ar));
  const links = [
    '<a href="#&#1056;аздел">numeric entity</a>',
    '<a href="/ar/?a=1&amp;b=2#' + encodeURIComponent('قسم') + '">Arabic</a>',
    "<a href='https://dalilrussia.com/ar/#قديم'>absolute, named</a>",
    '<a href=/ar/index.html#قسم>unquoted</a>',
    '<a href="#x+y&amp;z:~:text=example">encoded delimiter and plus</a>',
    '<a href="#">empty</a>', '<a href="#:~:text=example">text fragment</a>',
    '<a href="//example.org/#absent">external</a>',
    '<a href="/manual.pdf#page=5">PDF</a>',
    '<script type="application/json">"<a href=\\\"#absent\\\">"</script>'
  ].join('\n');
  fs.writeFileSync(ru, '<h2 id="Раздел">Heading</h2><i id="x+y&amp;z"></i>' + links);
  fs.writeFileSync(ar, '<h2 id=قسم>عنوان</h2><a name=قديم></a><a href="../#Раздел">عودة</a>');
  assert.deepEqual(checkInternalAnchors(fixture, [ru, ar], siteUrl), { checked: 6, errors: [] });
  fs.appendFileSync(ar, '<a href="#غير-موجود">مفقود</a><a href="/#fake">fake</a>');
  fs.appendFileSync(ru, '<!-- <h2 id=fake></h2> --><script>const text = "<b id=fake>";</script>');
  assert.deepEqual(checkInternalAnchors(fixture, [ru, ar], siteUrl), {
    checked: 8, errors: ['/ar/: #غير-موجود — missing anchor #غير-موجود', '/ar/: /#fake — missing anchor #fake']
  });
});

test('release date comes from meaningful Git changes and has a history-free fallback', t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'dalil-release-history-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const repo = path.join(fixture, 'repo');
  fs.mkdirSync(repo);
  const write = (file, content) => fs.writeFileSync(path.join(repo, file), content);
  const homepage = date => `<p class="homepage-updated"><time datetime="${date}"></time></p>`;
  const git = (args, date) => {
    const env = date ? { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : process.env;
    const result = spawnSync('git', ['-C', repo, '-c', 'user.name=Release Test', '-c', 'user.email=test@example.com',
      '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8', env });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const commit = (title, date) => {
    git(['add', '.']);
    git(['commit', '-m', title], date);
  };
  git(['init', '-q']);
  write('content.js', 'const article = "Первая статья";\n');
  write('portal.js', 'const feature = true;\n');
  const render = (steps, href, technical = 'a') => [
    "import fs from 'node:fs';",
    "import { arabic } from './generate-ar.mjs';",
    'const steps = ' + JSON.stringify(steps) + ';',
    'const academy = ' + JSON.stringify(href) + ';',
    'const script = ' + JSON.stringify('/cache/' + technical + '.js') + ';',
    "fs.writeFileSync('index.html', '<p class=\"homepage-updated\"><time>ignore</time></p><ol>' + steps.map(step => '<li>' + step + '</li>').join('') + '</ol><a href=\"' + academy + '\">РАНХиГС</a><script src=\"' + script + '\"></script>');",
    "fs.mkdirSync('ar', { recursive: true }); fs.writeFileSync('ar/index.html', arabic);"
  ].join('\n');
  const steps = ['Подайте заявление', 'Получите подтверждение'];
  const academy = 'https://www.ranepa.ru/';
  const ar = href => 'export const arabic = ' + JSON.stringify('<a href="' + href + '">أكاديمية الرئاسة</a>') + ';\n';
  write('generate-ar.mjs', ar(academy));
  write('build-pages.mjs', render(steps, academy));
  write('index.html', homepage('2026-12-05'));
  commit('Initial articles', '2026-12-05T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-05');

  write('build-pages.mjs', render(steps, academy, 'b') + '\n// Комментарий, لا يُنشر.');
  write('generate-ar.mjs', '\n/* تغير تقني */\n' + ar(academy));
  write('test-build-targeted.mjs', '// More checks\n');
  write('search-index.json', '[]');
  write('portal.js', 'const feature =  true;\n');
  commit('Technical changes and regenerated files', '2026-12-06T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-05');

  const source = 'https://www.ranepa.ru/foreign/';
  const change = (file, content, day, expected = day) => {
    write(file, content);
    commit('Edit ' + file, day + (day === '2026-12-08' ? 'T21:15:00Z' : 'T07:00:00Z'));
    assert.equal(resolveSiteReleaseDate(repo), expected);
  };
  change('build-pages.mjs', render(steps, source), '2026-12-07');
  change('build-pages.mjs', render([...steps].reverse(), source), '2026-12-08', '2026-12-09');
  change('build-pages.mjs', render(['Получите ответ', steps[0]], source), '2026-12-10');
  change('generate-ar.mjs', ar(academy).replace('أكاديمية الرئاسة', 'الأكاديمية الرئاسية'), '2026-12-11');
  change('generate-ar.mjs', ar(source).replace('أكاديمية الرئاسة', 'الأكاديمية الرئاسية'), '2026-12-12');
  change('build-pages.mjs', render(['Получите ответ', steps[0], 'Сохраните копию'], source), '2026-12-13');
  change('build-pages.mjs', render(['Получите ответ', 'Сохраните копию'], source), '2026-12-14');
  write('build-pages.mjs', render(['Получите ответ', 'Сохраните копию'], source, 'technical-url') + '\n// العربية');
  commit('Equivalent refactor', '2026-12-15T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-14');
  write('index.html', homepage('2026-12-16'));
  commit('Declare a release\n\nSite-Update: yes', '2026-12-16T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-16');
  write('build-pages.mjs', render(['Подготовьте документы'], source));
  commit('Explicitly defer this content\n\nSite-Update: no', '2026-12-17T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-16');

  write('portal.js', 'const feature = false;\n');
  commit('Change browser functionality', '2026-12-18T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-18');
  write('index.html', homepage('2026-12-18'));
  commit('Regenerate HTML', '2026-12-19T07:00:00Z');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-18');

  // Mark the same boundary a depth-one checkout would have written.
  write('.git/shallow', `${git(['rev-parse', 'HEAD'])}\n`);
  assert.equal(git(['rev-parse', '--is-shallow-repository']), 'true');
  assert.equal(resolveSiteReleaseDate(repo), '2026-12-18', 'an unknown shallow boundary uses the last rendered date');
  const archive = path.join(fixture, 'archive');
  fs.mkdirSync(archive);
  assert.equal(resolveSiteReleaseDate(archive), '2026-12-04');
  fs.writeFileSync(path.join(archive, 'index.html'), homepage('2026-12-10'));
  assert.equal(resolveSiteReleaseDate(archive), '2026-12-10');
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
