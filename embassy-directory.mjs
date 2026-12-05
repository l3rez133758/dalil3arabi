const mfaDirectory = 'https://www.kdmid.ru/info-for-traveling-abroad/reference-information-for-traveling-abroad/foreign-consular-offices-in-russia/';
const moscowList = mfaDirectory + 'moscow/';
export const embassyTitle = ['Посольства и консульства в России', 'سفارات وقنصليات الدول العربية في روسيا'];
export const embassyRoute = 'documents/embassies/';

// "consular" is set only when the source explicitly identifies the section at that address.
const missions = {
  dz: { address: 'Крапивенский пер., 1А', phone: '+7 495 937-46-00', source: 'https://embmoscow.mfa.gov.dz/consular-services' },
  bh: { address: 'Кутузовский проспект, 2/1, стр. 1', phone: '+7 499 995-09-00', source: 'https://mfa.gov.rs/en/foreign-policy/bilateral-cooperation/bahrain' },
  dj: { address: 'Садовая-Триумфальная ул., 4–10, 6-й этаж', phone: '+7 495 782-10-57', source: 'https://mfa.gov.az/files/file/4_MXM_MFA_Diplomatic_List_Updated_Nov_2026.pdf#page=56' },
  eg: { address: 'Кропоткинский пер., 12', phone: '+7 499 246-30-96', consular: true },
  jo: { address: 'Мамоновский пер., 3', phone: '+7 495 699-43-44', consularPhone: true, source: 'https://www.mfa.gov.jo/ru/embassy/MoscowRussian/content/1510/свяжитесь-с-нами' },
  iq: { address: 'Погодинская ул., 12', phone: '+7 499 246-55-06', consular: true },
  ye: { address: '2-й Неопалимовский пер., 6', phone: '+7 499 246-06-48', consular: true },
  qa: { address: 'Леонтьевский пер., 10', phone: '+7 495 980-69-18', source: 'https://mofa.gov.qa/en/qatar-and-the-world?country=RU' },
  km: { phone: '+269 764 45 00', source: 'https://mirex.egouv.km/fr/contacts/' },
  kw: { address: 'Мосфильмовская ул., 44А', phone: '+7 499 147-44-41' },
  lb: { address: 'Садовая-Самотёчная ул., 14', phone: '+7 495 694-26-84', consular: true },
  ly: { address: 'Мосфильмовская ул., 38', phone: '+7 499 143-03-54', consular: true },
  mr: { address: 'Большой Саввинский пер., 21', phone: '+7 499 245-11-76', source: 'https://diplomatie.gov.mr/fr/node/160' },
  ma: { address: 'Пречистенский переулок, д. 8, стр. 2', phone: '+7 495 691-17-62', source: 'https://dgp.mid.ru/currentinfo/embassy/MAR/', appointment: 'https://www.mre.gov.ma/en/e-services/consular-appointment' },
  ae: { address: 'ул. Улофа Пальме, 4', phone: '+7 495 234-40-60', source: 'https://www.mofa.gov.ae/en/missions/moscow' },
  om: { address: 'Старомонетный пер., 14/1', phone: '+7 499 230-12-55', source: 'https://www.fm.gov.om/ar/missions/om-ru-moscow-em/' },
  ps: { address: 'Кропоткинский пер., 26', phone: '+7 495 637-43-40', consular: true, embassyPhone: true, contactPage: 'https://ru-palestine.ru/контакты/' },
  sa: { address: 'ул. Довженко, 7', phone: '+7 499 245-70-07', source: 'https://ru.saudiembassy.sa/en/Pages/default.aspx' },
  sy: { address: 'Мансуровский пер., 4', phone: '+7 495 695-10-48', consular: true },
  so: { address: 'Симферопольский бульвар, 7А, кв. 145', phone: '+7 499 317-15-72', source: 'https://www.mfa.bg/upload/167187/Dip.List.11.2026.pdf#page=139' },
  sd: { address: 'Успенский пер., 4А', phone: '+7 495 699-54-61', consular: true },
  tn: { address: 'Малая Никитская ул., 28/1', phone: '+7 495 691-28-58', consular: true }
};

// The directory and search share country codes and the canonical names in the visa table.
const searchAliases = {
  dz: ['Алжира', 'الجزاير', 'الجزائرية'], bh: ['Бахрейна', 'البحرينية'],
  km: ['Комор', 'Коморские острова', 'Коморских островов', 'القمرية'], dj: ['Джибу́ти'],
  eg: ['Египта', 'египетский', 'египетского', 'المصرية', 'المصري'], iq: ['Ирака', 'العراقية'],
  jo: ['Иордании', 'الأردنية', 'المملكة الأردنية الهاشمية'], kw: ['Кувейта', 'الكويتية'],
  lb: ['Ливана', 'اللبنانية'], ly: ['Ливии', 'الليبية'], mr: ['Мавритании', 'الموريتانية'],
  ma: ['Марокко', 'المغربية'], om: ['Омана', 'Султанат Оман', 'Султаната Оман', 'سلطنة عمان', 'العمانية'],
  ps: ['Палестины', 'الفلسطينية'], qa: ['Катара', 'القطرية'],
  sa: ['Саудовской Аравии', 'Саудовской', 'Саудия', 'المملكة العربية السعودية', 'السعودية'],
  so: ['Сомали', 'الصومالية'], sd: ['Судана', 'السودانية'],
  sy: ['Сирии', 'сирийский', 'сирийского', 'سورية', 'السورية', 'السوري'], tn: ['Туниса', 'التونسية'],
  ae: ['Объединённые Арабские Эмираты', 'Объединённых Арабских Эмиратов', 'Арабские Эмираты', 'Эмиратов', 'الإمارات', 'الإماراتية'],
  ye: ['Йемена', 'اليمنية']
};
export function embassySearchMissions(countries) {
  return countries.map(([ru, ar, , code]) => [code, [...new Set([ru, ar, ...(searchAliases[code] || [])])]]);
}

export function embassyAddress(code) {
  const mission = missions[code];
  return mission?.address ? 'Москва, ' + mission.address : '';
}

export function renderEmbassies(countries, bi, escape) {
  function entry([ru, ar, , code]) {
    const m = missions[code];
    const external = (url, ru, ar) => `<a href="${escape(url)}">${bi(ru, ar)}</a>`;
    const address = embassyAddress(code);
    const where = m.consular ? bi('Адрес консульского отдела', 'عنوان القسم القنصلي') : bi('Адрес посольства', 'عنوان السفارة');
    const phoneLabel = code === 'km' ? bi('МИД Комор', 'وزارة خارجية جزر القمر') : ((m.consular && !m.embassyPhone) || m.consularPhone) ? bi('Консульский отдел', 'القسم القنصلي') : bi('Посольство', 'السفارة');
    const contact = `${phoneLabel} · <a dir="ltr" href="tel:${m.phone.replace(/[^+\d]/g, '')}">${m.phone}</a>`;
    const location = address
      ? `<p id="address-${code}"><strong>${where}</strong><br><bdi lang="ru" dir="ltr">${escape(address)}</bdi></p>`
      : `<p>${bi('По данным МИД России, у Комор нет представительства в России. Уточните в МИД Комор, куда обратиться по вашему вопросу.', 'بحسب الخارجية الروسية، لا يوجد تمثيل دبلوماسي أو قنصلي لجزر القمر في روسيا. تواصل مع وزارة خارجية جزر القمر لمعرفة الجهة المختصة بطلبك.')}</p>`;
    const links = [];
    if (address) links.push(external('../../maps/?mission=' + code, 'Открыть на карте', 'افتح الخريطة'));
    if (m.appointment) links.push(external(m.appointment, 'Записаться на приём', 'احجز موعدًا'));
    if (m.contactPage) links.push(external(m.contactPage, 'Контакты посольства', 'بيانات الاتصال بالسفارة'));
    links.push(external(m.source || moscowList, 'Официальный источник', 'المصدر الرسمي'));
    if (code === 'km') links.push(external('https://www.kdmid.ru/docs/comoros/information-about-the-country/', 'Сведения МИД России', 'معلومات الخارجية الروسية'));
    return `<details name="mission" id="mission-${code}"><summary><img class="country-flag" src="../../flags/${code}.svg" alt=""> ${bi(ru, ar)}</summary>${location}<p>${contact}</p><p>${links.join(' · ')}</p></details>`;
  }
  return `<nav class="crumbs"><a href="../../">${bi('Главная','الرئيسية')}</a> / <a href="../">${bi('Документы и миграция','الوثائق والهجرة')}</a></nav>
<article class="portal-article"><h1>${bi(...embassyTitle)}</h1>
<p>${bi('Если вы потеряли паспорт или вам нужен консульский документ, выберите страну гражданства. Перед поездкой уточните адрес приёма, обслуживает ли отдел ваш регион и нужна ли запись.', 'إذا فقدت جواز سفرك أو احتجت إلى وثيقة قنصلية، فاختر بلد جنسيتك. قبل السفر، تأكّد من عنوان استقبال المراجعين، ومن أن القسم يخدم منطقتك، واسأل إن كان يلزم حجز موعد.')}</p>
<div class="faq-list"><h2>${bi('Выберите страну гражданства','اختر بلد جنسيتك')}</h2>${countries.map(entry).join('')}</div>
<p>${externalDirectory(bi)}</p><p><small>${bi('Контакты сверены с официальными источниками 4 декабря 2026 года.', 'رُوجعت بيانات الاتصال بالرجوع إلى المصادر الرسمية في 4 كانون الأول 2026.')}</small></p></article>`;
}

function externalDirectory(bi) {
  return `<a href="${mfaDirectory}">${bi('Консульства в других городах России — справочник МИД','القنصليات في مدن روسية أخرى — دليل وزارة الخارجية الروسية')}</a>`;
}
