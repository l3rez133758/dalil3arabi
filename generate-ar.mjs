import fs from 'node:fs';
import path from 'node:path';

const categoryDescriptions={
  arrival:'تأشيرة الدراسة والدخول إلى روسيا والخطوات الأولى بعد الوصول للطلاب العرب.',
  documents:'الوثائق والتسجيل الهجري وإجراءات الإقامة للطلاب الأجانب في روسيا.',
  education:'التقديم إلى الجامعات الروسية والدراسة والحياة الطلابية للطلاب العرب.',
  housing:'البحث عن السكن الجامعي واستئجار غرفة أو شقة في روسيا وتجنب الاحتيال.',
  career:'العمل أثناء الدراسة في روسيا والبحث عن التدريب والوظائف للطلاب الأجانب.',
  finance:'فتح حساب بنكي والمدفوعات والبطاقات وصرف العملات في روسيا.',
  mobile:'شراء شريحة هاتف روسية واختيار خدمات الاتصالات والإنترنت.',
  transport:'المواصلات العامة وسيارات الأجرة والقطارات والتنقل في المدن الروسية.',
  food:'شراء البقالة وتوصيل الطعام والعثور على المنتجات والمطاعم الحلال في روسيا.',
  shopping:'التسوق عبر الإنترنت والأسواق الإلكترونية والإعلانات في روسيا.',
  daily:'تطبيقات وخدمات مفيدة للملاحة والتسوق والتواصل والحياة اليومية في روسيا.',
  health:'التأمين الصحي وحجز موعد مع الطبيب والحصول على الرعاية الطبية في روسيا.',
  culture:'التواصل والتأقلم والمساجد وأماكن الصلاة والطعام الحلال في روسيا.',
  emergency:'أرقام الطوارئ وخطوات طلب المساعدة العاجلة في روسيا.'
};
const otherDescriptions={
  'documents/embassies/':'عناوين سفارات الدول العربية وأقسامها القنصلية في روسيا وبيانات الاتصال للاستفسار عن المواعيد وروابط الخرائط.',
  'faq/':'إجابات موجزة عن أسئلة الطلاب العرب حول الدراسة والسكن والوثائق والصحة والحياة اليومية في روسيا.',
  'regions/':'اختر منطقتك في روسيا للعثور على معلومات محلية عن الجامعات والسكن والمواصلات والخدمات المفيدة.',
  'phrases/':'عبارات روسية أساسية مع نطق تقريبي بالحروف العربية وترجمة تساعدك في أيامك الأولى في روسيا.',
  'maps/':'ابحث على الخريطة عن الجامعات والمستشفيات والمساجد والمتاجر والخدمات في مدينتك الروسية.',
  'support/':'تواصل مع فريق روسيا معك بشأن الدراسة والسكن والتأقلم أو للإبلاغ عن معلومات تحتاج إلى تحديث.',
  'about/':'تعرف على مشروع روسيا معك، دليل المعلومات للطلاب الناطقين بالعربية في أنحاء روسيا.'
};
const metaEscape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const plainText=value=>value.replace(/<[^>]+>/g,'').replace(/&(amp|quot|lt|gt|#39);/g,(_match,entity)=>({amp:'&',quot:'"',lt:'<',gt:'>','#39':"'"})[entity]).replace(/\s+/g,' ').trim();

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
      const target = new URL(value, `https://local.invalid/${route}`);
      const resolved = target.pathname.slice(1);
      const prefix = attribute === 'href' && !resolved.startsWith('ar/') && !/\.(?:css|svg|png|jpe?g|webp|txt|js)$/i.test(resolved) ? '/ar/' : '/';
      return `${attribute}="${prefix}${resolved}${target.search}${target.hash}"`;
    });
    html = html.replace(/alt="[^"]*" data-alt-ar="([^"]*)"/g, 'alt="$1"');
    const title = html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1]?.replace(/<[^>]+>/g, '') || 'دليل الطلاب في روسيا';
    const regionPage=route.startsWith('regions/')&&route!=='regions/';
    const firstParagraph=html.match(/<div data-language="ar"[^>]*>[\s\S]*?<p>([\s\S]*?)<\/p>/)?.[1]?.replace(/<button[^>]*class="copy-phrase"[^>]*>[\s\S]*?<\/button>/g,'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
    const shortParagraph=firstParagraph&&firstParagraph.length>160?`${firstParagraph.slice(0,160).replace(/\s+\S*$/,'').trim()}…`:firstParagraph;
    const description=route===''?'دليل عملي باللغة العربية للطلاب في روسيا: الدراسة والتأشيرات والسكن والمواصلات والخدمات البنكية والطعام الحلال والحياة اليومية في المناطق الروسية.'
      :regionPage?`الدراسة والحياة في ${title} للطلاب العرب: الجامعات والسكن والمواصلات والخدمات المحلية وروابط مفيدة.`
      :categoryDescriptions[route.replace(/\/$/,'')]&&route.split('/').length===2?categoryDescriptions[route.replace(/\/$/,'')]
      :otherDescriptions[route]||((shortParagraph&&shortParagraph.length>45)?shortParagraph:`معلومات عملية عن ${title} للطلاب الناطقين بالعربية في روسيا.`);
    const pageTitle=route===''?'روسيا معك | دليلك للدراسة والحياة في روسيا':regionPage?`الدراسة والحياة في ${title} | روسيا معك`:`${title} | روسيا معك`;
    const originalCanonical=new URL(source.match(/<link rel="canonical" href="([^"]+)">/)?.[1] || `${siteUrl}/${route}`).pathname.slice(1);
    const canonical = `${siteUrl}/ar/${originalCanonical}`;
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${route===''?'روسيا معك':metaEscape(pageTitle)}</title>`)
      .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${metaEscape(description)}">`)
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${canonical}">`)
      .replace(/(<link rel="alternate" hreflang="ar" href=")[^"]+"/, `$1${canonical}"`)
      .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${metaEscape(pageTitle)}">`)
      .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${metaEscape(description)}">`)
      .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonical}">`)
      .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${metaEscape(pageTitle)}">`)
      .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${metaEscape(description)}">`)
      .replace(/<nav aria-label="Навигация">/, '<nav aria-label="التنقل">')
      .replace(/aria-label="Сменить язык"/, 'aria-label="تغيير اللغة"')
      .replace(/aria-label="Сменить тему"/, 'aria-label="تغيير المظهر"')
      .replace(/aria-label="Наверх" title="Наверх"/, 'aria-label="العودة إلى أعلى الصفحة" title="العودة إلى أعلى الصفحة"')
      .replace(/placeholder="Документы, жильё, халяль…"/, 'placeholder="الوثائق، السكن، الطعام الحلال…"')
      .replace(/placeholder="Москва, Казань, Уфа…"/, 'placeholder="موسكو، قازان، أوفا…"')
      .replace(/placeholder="Москва, Казань…"/, 'placeholder="موسكو، قازان…"')
      .replace(/placeholder="Если нет в списке"/, 'placeholder="إذا لم تجد البلدة في القائمة"')
      .replace(/placeholder="Выберите регион"/, 'placeholder="اختر المنطقة"');
    const schemaMatch=html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if(schemaMatch){
      const schema=JSON.parse(schemaMatch[1]);
      for(const node of schema['@graph']||[schema]){
        if(node['@type']==='WebPage'||node['@type']==='FAQPage'){
          node['@id']=`${canonical}#webpage`;node.name=title;node.description=description;node.url=canonical;node.inLanguage='ar';
          if(node['@type']==='FAQPage'){
            const questions=[...html.matchAll(/<details><summary>([\s\S]*?)<\/summary>[\s\S]*?<p data-language="ar"[^>]*>([\s\S]*?)<\/p>/g)].map(([,question,answer])=>({'@type':'Question',name:plainText(question),acceptedAnswer:{'@type':'Answer',text:plainText(answer)}}));
            if(questions.length!==node.mainEntity.length)throw new Error(`Arabic FAQ schema mismatch: ${questions.length}`);
            node.mainEntity=questions;
          }
        }
        if(node['@type']==='Article'){node.headline=title;node.description=description;node.inLanguage='ar';node.mainEntityOfPage={'@id':`${canonical}#webpage`}}
      }
      html=html.replace(schemaMatch[0],`<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`);
    }
    html = html.replace('<a class="wordmark" href="">', '<a class="wordmark" href="/ar/">');
    html = html.replace(/(<a class="wordmark" href=")[^"]+"/, `$1/ar/"`);
    html = html.replace(/(<a id="portal-language"[^>]*href=")[^"]+"/, `$1/${route}"`);
    const destination = path.join(root, arabicRoute);
    fs.mkdirSync(destination, {recursive:true});
    fs.writeFileSync(path.join(destination, 'index.html'), html);
  }
}
