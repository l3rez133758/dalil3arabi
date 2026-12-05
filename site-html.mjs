import fs from 'node:fs';
import path from 'node:path';

const namedEntities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity) => {
    if (!entity.startsWith('#')) return namedEntities[entity.toLowerCase()] ?? whole;
    const hex = entity[1].toLowerCase() === 'x';
    const code = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
      ? String.fromCodePoint(code) : '\ufffd';
  });
}

// Read generated markup with single, double and unquoted attributes; raw text and comments are opaque.
function* markup(html) {
  const tokens = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<\/?([a-z][\w:-]*)(?=[\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>|<![^>]*>|[^<]+|</gi;
  for (const [raw, opaque, tag, attributes] of html.matchAll(tokens)) {
    if (opaque || raw.startsWith('<!')) continue;
    if (!tag) { yield { text: decodeEntities(raw) }; continue; }
    const attrs = new Map();
    for (const [, name, double, single, bare] of attributes.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>\x60]+)))?/g)) {
      if (!attrs.has(name.toLowerCase())) attrs.set(name.toLowerCase(), decodeEntities(double ?? single ?? bare ?? ''));
    }
    yield { tag: tag.toLowerCase(), attrs, closing: raw.startsWith('</') };
  }
}

export function checkInternalAnchors(root, files, siteUrl) {
  const origin = new URL(siteUrl).origin;
  const pages = new Map();
  const errors = [];
  let checked = 0;
  const relative = file => path.relative(root, file).split(path.sep).join('/');
  function page(file) {
    if (!pages.has(file)) {
      const ids = new Set(), links = [];
      for (const { tag, attrs, closing } of markup(fs.readFileSync(file, 'utf8'))) {
        if (!tag || closing) continue;
        if (attrs.has('id')) ids.add(attrs.get('id'));
        if (tag === 'a' && attrs.has('name')) ids.add(attrs.get('name'));
        if ((tag === 'a' || tag === 'area') && attrs.has('href')) links.push(attrs.get('href'));
      }
      pages.set(file, { ids, links });
    }
    return pages.get(file);
  }
  for (const file of files) {
    const source = '/' + relative(file).replace(/(^|\/)index\.html$/, '$1');
    const base = new URL(source, origin);
    for (const ref of page(file).links) {
      if (!ref.includes('#')) continue;
      let url;
      try { url = new URL(ref, base); } catch { continue; }
      if (url.origin !== origin || !/^https?:$/.test(url.protocol)) continue;
      const fragment = url.hash.slice(1).split(':~:', 1)[0];
      if (!fragment) continue;
      const id = new URLSearchParams('id=' + fragment.replaceAll('+', '%2B').replaceAll('&', '%26')).get('id');
      let pathname;
      try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }
      let target = path.resolve(root, '.' + pathname);
      const targetPath = path.relative(root, target);
      const outside = path.isAbsolute(targetPath) || targetPath === '..' || targetPath.startsWith('..' + path.sep);
      let exists = !outside && fs.statSync(target, { throwIfNoEntry: false });
      if (exists?.isDirectory() || pathname.endsWith('/')) {
        target = path.join(target, 'index.html');
        exists = !outside && fs.statSync(target, { throwIfNoEntry: false });
      }
      // A PDF page number or an SVG fragment is not an HTML anchor.
      const extension = path.extname(target).toLowerCase();
      if (extension && !['.html', '.htm'].includes(extension)) continue;
      checked++;
      if (!exists?.isFile() || !page(target).ids.has(id)) errors.push(source + ': ' + ref + ' — missing anchor #' + id);
    }
  }
  return { checked, errors };
}

export function publicPageContent(html, pageUrl) {
  const values = [];
  let text = '', releaseTag;
  const flush = () => {
    const value = text.replace(/\s+/g, ' ').trim();
    if (value) values.push(value);
    text = '';
  };
  for (const token of markup(html)) {
    const { tag, attrs, closing } = token;
    if (releaseTag) {
      if (closing && tag === releaseTag) releaseTag = undefined;
      continue;
    }
    if (!tag) { text += token.text; continue; }
    if (!closing && attrs.get('class')?.split(/\s+/).includes('homepage-updated')) {
      releaseTag = tag;
      continue;
    }
    if (/^(?:article|section|nav|header|footer|main|h[1-6]|p|li|tr|br|div|title)$/.test(tag)) text += ' ';
    if (!closing && (tag === 'a' || tag === 'area') && attrs.has('href')) {
      flush();
      const href = attrs.get('href');
      let url;
      try { url = new URL(href, pageUrl).href; } catch { url = href; }
      values.push(['href', url]);
    }
    if (!closing) {
      for (const key of ['alt', 'aria-label', 'placeholder', 'title']) {
        const label = attrs.get(key)?.replace(/\s+/g, ' ').trim();
        if (label) { flush(); values.push([key, label]); }
      }
      if (tag === 'meta' && attrs.get('name') === 'description') {
        values.push(['description', attrs.get('content')?.replace(/\s+/g, ' ').trim()]);
      }
    }
  }
  flush();
  return values;
}
