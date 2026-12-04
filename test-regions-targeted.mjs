import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {
  assertInternalLinks, assertLanguage, attributes, escapeHtml, localLinks, locales, readPage, readText,
  resolveSiteRoot
} from './test-portal-targeted.mjs';

const root = resolveSiteRoot();
const context = vm.createContext({ window: {} });
for (const file of ['regions.js', 'region-directory.js', 'regional-profiles.js', 'rent-prices.js']) {
  vm.runInContext(readText(root, file), context, { filename: file });
}
const { guideRegions: directory, guideRegionalProfiles: profiles, guideRentPrices: rentPrices } = context.window;
const regions = directory.filter(region => region.id !== 'sevastopol');
const requiredSections = ['study', 'housing', 'transport', 'daily', 'help', 'budget', 'places'];
assert.equal(directory.length, 89);
assert.equal(regions.length, 88);
assert.equal(new Set(directory.map(region => region.id)).size, 89, 'Duplicate region IDs');
assert.equal(Object.keys(profiles).length, 89);

const index = JSON.parse(readText(root, 'search-index.json'));
const regionIndex = index.filter(item => item.url.startsWith('regions/'));
const indexByRoute = new Map(regionIndex.map(item => [item.url, item]));
assert.equal(regionIndex.length, regions.length, 'Every published region must be searchable');
assert.equal(indexByRoute.size, regions.length, 'Duplicate regional search targets');
assert(!indexByRoute.has('regions/sevastopol/'), 'Sevastopol must not have a separate search result');
const cityAliases = indexByRoute.get('regions/crimea/').keys;
for (const name of ['Севастополь', 'سيفاستوبول']) assert(cityAliases.includes(name));
assert(!index.some(item => item.url.startsWith('ar/')), 'The shared index must use language-neutral routes');

const sitemap = readText(root, 'sitemap.xml');
for (const locale of locales) {
  const { prefix } = locale;
  const legacy = `${prefix}regions/sevastopol/`;
  const crimea = `${prefix}regions/crimea/`;
  const home = readPage(root, prefix);
  const catalog = readPage(root, `${prefix}regions/`);
  const redirect = readPage(root, legacy);
  assert(!home.includes('value="sevastopol"'), `${prefix} homepage must not offer Sevastopol separately`);
  assert(!localLinks(catalog, `${prefix}regions/`).some(link => link.url.pathname === legacy));
  assert(!sitemap.includes(`<loc>https://dalilrussia.com${legacy}</loc>`));
  assertLanguage(redirect, legacy, locale);
  assertInternalLinks(root, redirect, legacy);
  assert(redirect.includes('content="noindex,follow"'));
  assert(redirect.includes(`content="0;url=${crimea}"`));
  assert(redirect.includes(`href="${crimea}"`));
  const guide = readPage(root, crimea);
  assert.doesNotMatch(guide, /id="sevastopol"|Севастополь — город на юго-западе|سيفاستوبول مدينة تقع في جنوب غرب/u, `${crimea} must omit the separate city note`);
}

function selectOptions(html, id) {
  const select = html.match(new RegExp(`<select\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)<\\/select>`));
  assert(select, `Missing map selector ${id}`);
  return [...select[1].matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)]
    .map(([, option, label]) => ({ ...attributes(option), label }));
}

function checkMap(locale) {
  const route = `${locale.prefix}maps/`;
  const html = readPage(root, route);
  assertLanguage(html, route, locale);
  assertInternalLinks(root, html, route);
  assert(html.includes('id="map-frame"') && html.includes('yandex.ru/map-widget/v1/'), `${route} missing the embedded map`);
  assert(html.includes('id="map-region-query"') && html.includes('id="map-capital-name"'), `${route} missing region search`);
  assert(!html.includes('id="map-city-query"'), `${route} city selector should not be shown`);
  const options = selectOptions(html, 'map-region');
  const byId = new Map(options.map(option => [option.value, option]));
  assert.equal(options.length, regions.length, `${route} map region count`);
  assert.equal(byId.size, options.length, `${route} duplicate map regions`);
  assert(!byId.has('sevastopol'), `${route} Sevastopol must not be a separate map option`);
  for (const { id, name, city } of regions) {
    const option = byId.get(id);
    assert(option, `${route} missing ${id}`);
    const [ru, ar] = id === 'crimea' ? ['Республика Крым', 'جمهورية القرم'] : name;
    assert.equal(option['data-ru'], escapeHtml(ru), `${route} Russian name: ${id}`);
    assert.equal(option['data-ar'], escapeHtml(ar), `${route} Arabic name: ${id}`);
    assert.equal(option['data-city'], escapeHtml(city[0]), `${route} Russian capital: ${id}`);
    assert.equal(option['data-city-ar'], escapeHtml(city[1]), `${route} Arabic capital: ${id}`);
    assert.equal(option.label, option[`data-${locale.lang}`], `${route} displayed map name: ${id}`);
  }
  const categories = selectOptions(html, 'map-category');
  const values = new Set(categories.map(option => option.value));
  assert.equal(values.size, categories.length, `${route} duplicate map categories`);
  assert(values.has('обмен валюты'), `${route} missing currency exchange category`);
  for (const option of categories) {
    assert(option.value && option['data-ru'] && option['data-ar'], `${route} incomplete map category`);
    assert.equal(option.label, option[`data-${locale.lang}`], `${route} map category translation: ${option.value}`);
  }
  return values;
}

function assertVerificationDate(profile, regionId) {
  const date = profile.verified;
  assert.match(date, /^\d{2}\.\d{2}\.\d{4}$/, `${regionId} invalid verification date`);
  const [day, month, year] = date.split('.').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  assert.equal(parsed.getUTCMonth() + 1, month, `${regionId} invalid verification month`);
  assert.equal(parsed.getUTCDate(), day, `${regionId} invalid verification day`);
}

function section(html, id, route) {
  const markup = html.match(new RegExp(`<section id="${id}">([\\s\\S]*?)<\\/section>`))?.[1];
  assert(markup, `${route} missing ${id} section`);
  return markup;
}

function checkUniversityList(study, profile, route, { lang }) {
  const list = study.match(/<ul class="regional-entries">([\s\S]*?)<\/ul>/)?.[1];
  assert(list, `${route} missing university list`);
  if (!profile.universities.length) {
    const notice = lang === 'ar' ? 'لم يُعثر في المصادر على جامعة مستقلة كبيرة' : 'Крупный самостоятельный вуз';
    assert(list.includes(notice), `${route} missing localized university limitation`);
    return;
  }
  const entries = [...list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(([, entry]) => entry);
  assert.equal(entries.length, profile.universities.length, `${route} university count`);
  for (const [i, university] of profile.universities.entries()) {
    const entry = entries[i];
    const link = attributes(entry.match(/<a\b([^>]*)>/)?.[1] ?? '').href;
    assert.equal(link, escapeHtml(university.url), `${route} university URL for ${university.name[0]}`);
    assert(entry.includes(`<span data-language="ru"${lang === 'ar' ? ' hidden' : ''}>${escapeHtml(university.name[0])}</span>`),
      `${route} incorrect Russian university name or visibility: ${university.name[0]}`);
    assert(entry.includes(`<span data-language="ar"${lang === 'ru' ? ' hidden' : ''}><bdi dir="ltr">${escapeHtml(university.name[0])}</bdi> — ${escapeHtml(university.name[1])}</span>`),
      `${route} incorrect Arabic university name or visibility: ${university.name[0]}`);
    if (university.focus) {
      assert(entry.includes(`>${escapeHtml(university.focus[lang === 'ar' ? 1 : 0])}</span>`),
        `${route} missing localized university profile: ${university.name[0]}`);
    }
  }
}

function checkRent(housing, budget, rent, route, { lang }) {
  const ar = lang === 'ar';
  const table = housing.match(/<table>[\s\S]*?<tbody>([\s\S]*?)<\/tbody><\/table>/)?.[1];
  if (!rent) {
    assert(!table, `${route} unexpectedly publishes rent figures`);
    assert(housing.includes(ar ? 'لم تتوفر في قاعدة البيانات' : 'Сопоставимый свежий городской срез аренды'),
      `${route} missing localized rent data limitation`);
    return;
  }
  assert(table, `${route} missing rent figures`);
  const values = [...table.matchAll(/<tr><td>[\s\S]*?<\/td><td>([^<]+)<\/td><\/tr>/g)].map(([, value]) => value);
  const numberFormat = new Intl.NumberFormat('ru-RU');
  assert.deepEqual(values, Array.from(rent.slice(2, 5), value => value == null ? '—' : numberFormat.format(value)),
    `${route} mismatched room, small apartment or one-room apartment rent`);
  const localeIndex = ar ? 1 : 0;
  const { label, sampleMonth } = rentPrices.smallApartment;
  for (const [sectionName, markup] of [['housing', table], ['budget', budget]]) {
    const row = [...markup.matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .find(([, cells]) => cells.includes(`>${escapeHtml(label[localeIndex])}</span>`))?.[1];
    assert(row?.includes(`>${escapeHtml(sampleMonth[localeIndex])}</span>`), `${route} ${sectionName} missing small apartment label or sample month`);
    assert(row.includes(`<td>${values[1]}${sectionName === 'budget' ? ' +' : '</td>'}`), `${route} ${sectionName} wrong small apartment figure`);
  }
  assert(housing.includes('Ориентиры по объявлениям за 2026 год'));
  assert(housing.includes(`>${ar ? 'تقديرات من إعلانات عام' : 'Ориентиры по объявлениям за'} `),
    `${route} missing localized rental notice`);
  assert(housing.includes(`«${escapeHtml(rent[ar ? 1 : 0])}»`), `${route} missing rental sample location`);
}

const mapCategories = locales.map(checkMap);
assert.deepEqual(mapCategories[0], mapCategories[1], 'The two maps must accept the same category values');
let priced = 0;
let limitedUniversities = 0;
let universities = 0;
let checked = 0;
for (const region of regions) {
  const { id, name, city } = region;
  const profile = profiles[id];
  assert(profile, `Missing profile: ${id}`);
  assertVerificationDate(profile, id);
  assert(name[0] && name[1] && city[0] && city[1], `Missing localized region or capital: ${id}`);
  assert(profile.studentCities[0] && profile.studentCities[1], `Missing localized student cities: ${id}`);
  assert(profile.transport.includes('bus'), `Missing basic local transport: ${id}`);
  universities += profile.universities.length;
  if (profile.universityLimitation) limitedUniversities++;
  for (const university of profile.universities) {
    assert(university.name[0] && university.name[1], `Incomplete university translation: ${id}`);
    assert.match(university.url, /^https:\/\//, `Invalid university URL: ${id}`);
  }
  const search = indexByRoute.get(`regions/${id}/`);
  assert(search, `${id} missing regional search entry`);
  assert.equal(search.title, name[0], `${id} Russian search title`);
  assert.equal(search.titleAr, name[1], `${id} Arabic search title`);
  assert(search.description.includes(city[0]) && search.descriptionAr.includes(city[1]), `${id} missing capital in search`);
  const rent = rentPrices.cities.find(row => [name[0], city[0]].includes(row[0]));
  if (rent) priced++;
  for (const locale of locales) {
    const { prefix, lang } = locale;
    const ar = lang === 'ar';
    const route = `${prefix}regions/${id}/`;
    const html = readPage(root, route);
    assertLanguage(html, route, locale);
    assert(html.length > 25000, `Regional guide too short: ${route}`);
    assert(html.includes(`<h1><span data-ru="${escapeHtml(name[0])}" data-ar="${escapeHtml(name[1])}">${escapeHtml(name[ar ? 1 : 0])}</span></h1>`),
      `${route} incorrect localized heading`);
    const lead = html.match(/<header class="regional-lead">([\s\S]*?)<\/header>/)?.[1];
    assert(lead, `${route} missing regional introduction`);
    const intro = lead.match(new RegExp(`<p data-language="${lang}">([^<]+)<\\/p>`))?.[1];
    const capital = escapeHtml(city[ar ? 1 : 0]);
    const federalCity = ['moscow-city', 'petersburg'].includes(id);
    const centerLabel = ar ? 'المركز الإداري هو ' : 'Административный центр — ';
    assert(intro && intro.includes(centerLabel) === !federalCity, route + ' administrative center label');
    if (!federalCity) assert(intro.startsWith(centerLabel + capital + '.'), route + ' administrative center');
    const otherLabel = ar ? 'مدن ومراكز دراسية أخرى: ' : 'Другие студенческие города и учебные площадки — ';
    const remaining = profile.otherStudentCities?.[ar ? 1 : 0];
    assert.equal(intro.includes(otherLabel), Boolean(remaining), route + ' empty student city list');
    if (remaining) {
      assert(intro.includes(otherLabel + escapeHtml(remaining) + '.'), route + ' additional student cities');
      assert(!remaining.startsWith(city[ar ? 1 : 0]), route + ' repeated capital');
    }
    if (id === 'tatarstan') assert(intro.includes(ar ? 'نابيريجنيي تشيلني' : 'Набережные Челны'));
    if (id === 'sakha') assert(intro.includes(ar ? 'المسافات' : 'Расстояния'));
    assert(lead.includes(`>${ar ? 'تم التحقق في' : 'Проверено'} ${profile.verified}</span>`), `${route} verification date in the lead`);
    const sources = html.match(/<section class="regional-sources">([\s\S]*?)<\/section>/)?.[1];
    assert(sources?.includes(`>${ar ? 'تاريخ التحقق:' : 'Проверено:'} ${profile.verified}.`), `${route} verified date in sources`);

    const parts = Object.fromEntries(requiredSections.map(key => [key, section(html, key, route)]));
    const toc = html.match(/<nav class="regional-toc"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
    assert.deepEqual([...toc.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id), requiredSections, `${route} contents links`);
    if (id === 'moscow-city') {
      assert(parts.transport.includes(ar ? 'الحافلات الكهربائية' : 'электробусы'), route + ' electric buses');
      assert(!/троллейбусы|حافلات الترولي|associaciya-arabskih-studentov/.test(parts.transport), route + ' unrelated transport content');
      assert(readPage(root, prefix + 'education/community/').includes('associaciya-arabskih-studentov'), route + ' student association');
    }
    checkUniversityList(parts.study, profile, route, locale);
    checkRent(parts.housing, parts.budget, rent, route, locale);
    for (const phone of ['103', '112']) {
      assert(parts.help.includes(`href="tel:${phone}"`), `${route} missing emergency call ${phone}`);
    }
    assertInternalLinks(root, html, route);
    const links = localLinks(html, route);
    const switcher = links.find(link => link.id === 'portal-language');
    assert.equal(switcher?.url.pathname, `${ar ? '/' : '/ar/'}regions/${id}/`, `${route} language switch`);
    const contextLinks = links.filter(link => link['data-map-category'] || link.url.pathname === `${prefix}maps/` && link.url.search);
    checked++;
    assert(contextLinks.length > 0, `${route} missing contextual maps`);
    for (const link of contextLinks) {
      assert.equal(link.url.pathname, `${prefix}maps/`, `${route} map link language`);
      assert.equal(link.url.searchParams.get('region'), id, `${route} map URL region`);
      assert.equal(link['data-map-region'], id, `${route} map data region`);
      const category = link.url.searchParams.get('category');
      assert.equal(link['data-map-category'], category, `${route} map data category`);
      assert(mapCategories[ar ? 1 : 0].has(category), `${route} uses unsupported map category: ${category}`);
    }
  }
}
assert.equal(checked, 176);
assert(priced >= 59, `Only ${priced} published regions have market rent references`);
assert(universities >= 80, `Only ${universities} verified university entries`);
assert(limitedUniversities > 0, 'Limitations must be explicit where university data is unavailable');

const css = readText(root, 'portal.css');
assert(css.includes('@media(max-width:600px){.regional-guide'));
assert(css.includes('html[dir="rtl"] .regional-guide bdi'));
assert(css.includes('html[data-theme="light"]') && css.includes('html[data-theme="dark"]'));
console.log(`Passed ${checked} regional pages (88 per language) and two redirects, ${universities} university entries, ${priced} rent datasets, maps, emergency links, search, RTL and mobile styles (${root}).`);
