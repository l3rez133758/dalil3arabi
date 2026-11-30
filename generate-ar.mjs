import fs from 'node:fs';
import path from 'node:path';

export function generateArabicPages(root, urls, siteUrl) {
  for (const route of urls) {
    const source = fs.readFileSync(path.join(root, route, 'index.html'), 'utf8');
    const arabicRoute = `ar/${route}`;
    const englishFree = source.replace(/<([a-z][\w-]*)\b([^>]*\bdata-ru="[^"]*"[^>]*\bdata-ar="([^"]*)"[^>]*)>[^<]*<\/\1>/g,
      (_match, tag, attributes, value) => `<${tag}${attributes}>${value}</${tag}>`);
    let html = englishFree.replace('<html lang="ru" dir="ltr">', '<html lang="ar" dir="rtl">');
    html = html.replace(/<([a-z][\w-]*)([^>]*\bdata-language="ru"[^>]*)>/g,
      (_match, tag, attributes) => `<${tag}${attributes} hidden>`);
    html = html.replace(/<([a-z][\w-]*)([^>]*\bdata-language="ar"[^>]*)>/g,
      (_match, tag, attributes) => `<${tag}${attributes.replace(/\s+hidden\b/g, '')}>`);
    html = html.replace(/\b(href|src)="([^"]+)"/g, (_match, attribute, value) => {
      if (/^(?:https?:|mailto:|tel:|data:|#)/.test(value)) return _match;
      const resolved = new URL(value, `https://local.invalid/${route}`).pathname.slice(1);
      const prefix = attribute === 'href' && !resolved.startsWith('ar/') && !/\.(?:css|svg|png|jpe?g|js)$/i.test(resolved) ? '/ar/' : '/';
      return `${attribute}="${prefix}${resolved}${value.includes('?') ? '?' + value.split('?')[1] : ''}"`;
    });
    const title = html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g, '') || 'دليل الطلاب في روسيا';
    const description = `دليل عملي للطلاب الناطقين بالعربية في روسيا. ${title}`;
    const originalCanonical=new URL(source.match(/<link rel="canonical" href="([^"]+)">/)?.[1] || `${siteUrl}/${route}`).pathname.slice(1);
    const canonical = `${siteUrl}/ar/${originalCanonical}`;
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${title} · روسيا معك</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${canonical}">`)
      .replace(/(<link rel="alternate" hreflang="ar" href=")[^"]+"/, `$1${canonical}"`)
      .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`)
      .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${description}">`)
      .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonical}">`)
      .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`)
      .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${description}">`)
      .replace(/"url":"https:\/\/dalilrussia\.com\/[^"}]*"/, `"url":"${canonical}"`)
      .replace(/"name":"[^"]+","url":"https:\/\/dalilrussia\.com\/ar\//, `"name":"${title}","url":"https://dalilrussia.com/ar/`)
      .replace(/<nav aria-label="Навигация">/, '<nav aria-label="التنقل">')
      .replace(/aria-label="Сменить язык"/, 'aria-label="تغيير اللغة"')
      .replace(/aria-label="Сменить тему"/, 'aria-label="تغيير المظهر"')
      .replace(/aria-label="Наверх" title="Наверх"/, 'aria-label="العودة إلى أعلى الصفحة" title="العودة إلى أعلى الصفحة"')
      .replace(/placeholder="Документы, жильё, халяль…"/, 'placeholder="الوثائق، السكن، الطعام الحلال…"')
      .replace(/placeholder="Москва, Казань, Уфа…"/, 'placeholder="موسكو، قازان، أوفا…"')
      .replace(/placeholder="Москва, Казань…"/, 'placeholder="موسكو، قازان…"')
      .replace(/placeholder="Если нет в списке"/, 'placeholder="إذا لم تجد البلدة في القائمة"')
      .replace(/placeholder="Выберите регион"/, 'placeholder="اختر المنطقة"')
      .replace(/placeholder="Выберите город или посёлок"/, 'placeholder="اختر المدينة أو البلدة"')
      .replace(/<script>try\{document\.documentElement\.dataset\.theme=[\s\S]*?<\/script>/, '');
    html = html.replace('<a class="wordmark" href="">', '<a class="wordmark" href="/ar/">');
    html = html.replace(/(<a class="wordmark" href=")[^"]+"/, `$1/ar/"`);
    html = html.replace(/(<a id="portal-language"[^>]*href=")[^"]+"/, `$1/${route}"`);
    const destination = path.join(root, arabicRoute);
    fs.mkdirSync(destination, {recursive:true});
    fs.writeFileSync(path.join(destination, 'index.html'), html);
  }
}
