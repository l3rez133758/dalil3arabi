// Cities at 100,000+ residents: Rosstat, Statistical Yearbook 2025, table 4.9.
// Железногорск and Дубна are retained as explicitly requested student locations.
const largeCities={
  moscow:['Балашиха','Подольск','Мытищи','Химки','Люберцы','Королёв','Красногорск','Одинцово','Домодедово','Электросталь','Щёлково','Серпухов','Коломна','Долгопрудный','Раменское','Реутов','Пушкино','Жуковский','Орехово-Зуево','Видное','Ногинск','Дубна'],
  rostov:['Таганрог','Шахты','Волгодонск','Новочеркасск','Батайск','Новошахтинск'],
  stavropol:['Пятигорск','Кисловодск','Ессентуки','Невинномысск','Михайловск'],
  bashkortostan:['Стерлитамак','Салават','Нефтекамск','Октябрьский'],
  chelyabinsk:['Магнитогорск','Златоуст','Миасс','Копейск'],
  dagestan:['Хасавюрт','Дербент','Каспийск'],
  ingushetia:['Назрань'],
  tatarstan:['Набережные Челны','Нижнекамск','Альметьевск'],
  krasnodar:['Сочи','Новороссийск','Армавир'],
  primorye:['Уссурийск','Находка','Артём'],
  sverdlovsk:['Нижний Тагил','Каменск-Уральский','Первоуральск'],
  'khanty-mansi':['Сургут','Нижневартовск','Нефтеюганск'],
  crimea:['Керчь','Евпатория'],
  'altai-krai':['Бийск','Рубцовск'],
  vladimir:['Ковров','Муром'],volgograd:['Волжский','Камышин'],
  irkutsk:['Братск','Ангарск'],kemerovo:['Новокузнецк','Прокопьевск'],
  'nizhny-novgorod':['Дзержинск','Арзамас'],samara:['Тольятти','Сызрань'],
  saratov:['Энгельс','Балаково'],chuvashia:['Новочебоксарск'],
  'yamalo-nenets':['Новый Уренгой','Ноябрьск'],krasnoyarsk:['Норильск'],
  perm:['Березники'],khabarovsk:['Комсомольск-на-Амуре'],
  arkhangelsk:['Северодвинск'],belgorod:['Старый Оскол'],
  vologda:['Череповец'],kaluga:['Обнинск'],novosibirsk:['Бердск'],
  leningrad:['Мурино'],
  orenburg:['Орск'],tomsk:['Северск'],tula:['Новомосковск'],
  ulyanovsk:['Димитровград'],yaroslavl:['Рыбинск'],
  kursk:['Железногорск']
};
export function renderMapPage({bilingual,escape,regions,featuredRegionNames,mapCategories}) {
  const options=regions.map(item=>{
    if(!item.city?.[0])throw new Error(`Missing capital for ${item.id}`);
    const [ru,ar]=featuredRegionNames[item.id]||item.name;
    const cities=[...new Set([item.city[0],...(largeCities[item.id]||[])])];
    return `<option value="${escape(item.id)}" data-city="${escape(item.city[0])}" data-city-ar="${escape(item.city[1])}" data-cities="${escape(cities.join('|'))}" data-ru="${escape(ru)}" data-ar="${escape(ar)}"${item.id==='moscow-city'?' selected':''}>${escape(ru)}</option>`;
  }).join('');
  const categoryOptions=mapCategories.map(([ru,ar,query])=>`<option value="${escape(query)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</option>`).join('');
  const firstQuery=`Москва ${mapCategories[0][2]}`;
  return `<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav>
<h1 data-ru="Поиск мест на карте" data-ar="البحث عن أماكن على الخريطة">Поиск мест на карте</h1>
<p>${bilingual('Выберите регион, затем город из этого региона и тип места. Город не подставляется автоматически.','اختر المنطقة ثم المدينة من هذه المنطقة ونوع المكان. لا تُختار المدينة تلقائيًا.')}</p>
<div class="map-layout">
  <div class="map-form">
    <label for="map-region">${bilingual('Регион','المنطقة')}</label>
    <select id="map-region">${options}</select>
    <label for="map-city">${bilingual('Город','المدينة')}</label>
    <select id="map-city"></select>
    <p id="map-capital" class="map-capital" aria-live="polite"></p>
    <label for="map-category">${bilingual('Что ищете?','ما الذي تبحث عنه؟')}</label>
    <select id="map-category">${categoryOptions}</select>
    <p class="map-form-note">${bilingual('При смене региона или категории карта обновляется сама.','تتحدث الخريطة تلقائيًا عند تغيير المنطقة أو الفئة.')}</p>
  </div>
  <div class="map-embed">
    <iframe id="map-frame" title="Карта Яндекса / خريطة ياندكس" src="https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(firstQuery)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    <p>${bilingual('Места, оценки и часы работы показывает Яндекс; интерфейс виджета может быть на русском. Уточняйте актуальность сведений и наличие халяльной сертификации перед визитом.','يعرض ياندكس الأماكن والتقييمات وساعات العمل، وقد تظهر واجهة الخريطة بالروسية. تحقّق من تحديث المعلومات وشهادة الحلال قبل الزيارة.')}</p>
    <a id="map-fallback" href="https://yandex.ru/maps/?text=${encodeURIComponent(firstQuery)}" target="_blank" rel="noopener noreferrer">${bilingual('Если виджет недоступен — открыть карту в новой вкладке','إذا لم تعمل الخريطة، افتحها في علامة تبويب جديدة')}</a>
  </div>
</div>`;
}
