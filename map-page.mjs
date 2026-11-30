export function renderMapPage({bilingual,escape,regions,featuredRegionNames,mapCategories}) {
  const options=regions.map(item=>{
    if(!item.city?.[0])throw new Error(`Missing capital for ${item.id}`);
    const [ru,ar]=featuredRegionNames[item.id]||item.name;
    return `<option value="${escape(item.id)}" data-city="${escape(item.city[0])}" data-city-ar="${escape(item.city[1])}" data-ru="${escape(ru)}" data-ar="${escape(ar)}"${item.id==='moscow-city'?' selected':''}>${escape(ru)}</option>`;
  }).join('');
  const categoryOptions=mapCategories.map(([ru,ar,query])=>`<option value="${escape(query)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</option>`).join('');
  const firstQuery=`Москва ${mapCategories[0][2]}`;
  return `<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav>
<h1 data-ru="Поиск мест на карте" data-ar="البحث عن أماكن على الخريطة">Поиск мест на карте</h1>
<p>${bilingual('Сначала выберите регион, затем город или посёлок. Если места нет в списке, введите его название в поле города.','اختر المنطقة أولًا، ثم المدينة أو البلدة. إذا لم تجد المكان في القائمة، فاكتب اسمه في حقل المدينة.')}</p>
<div class="map-layout">
  <div class="map-form">
    <label for="map-region-query">${bilingual('Найти регион','ابحث عن منطقة')}</label>
    <div class="region-combobox"><input id="map-region-query" type="search" autocomplete="off" placeholder="Выберите регион" role="combobox" aria-autocomplete="list" aria-controls="map-region-suggestions" aria-expanded="false"><div id="map-region-suggestions" class="region-suggestions" role="listbox" hidden></div></div>
    <select id="map-region" hidden aria-hidden="true" tabindex="-1">${options}</select>
    <label for="map-city-query">${bilingual('Найти город или посёлок','ابحث عن مدينة أو بلدة')}</label>
    <div class="region-combobox"><input id="map-city-query" type="search" autocomplete="off" placeholder="Выберите город или посёлок" role="combobox" aria-autocomplete="list" aria-controls="map-city-suggestions" aria-expanded="false"><div id="map-city-suggestions" class="region-suggestions" role="listbox" hidden></div></div>
    <select id="map-city" hidden aria-hidden="true" tabindex="-1"></select>
    <input id="map-other" type="hidden">
    <label for="map-category">${bilingual('Что ищете?','ما الذي تبحث عنه؟')}</label>
    <select id="map-category">${categoryOptions}</select>
    <p class="map-form-note">${bilingual('При смене региона или категории карта обновляется сама.','تتحدث الخريطة تلقائيًا عند تغيير المنطقة أو الفئة.')}</p>
    <p class="map-form-note">${bilingual('Не нашли населённый пункт? Введите его в поле города и нажмите Enter.','لم تجد مدينتك أو بلدتك؟ اكتب اسمها في حقل المدينة واضغط Enter.')}</p>
  </div>
  <div class="map-embed">
    <iframe id="map-frame" title="Карта Яндекса / خريطة ياندكس" src="https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(firstQuery)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    <p>${bilingual('Места, оценки и часы работы показывает Яндекс; интерфейс виджета может быть на русском. Уточняйте актуальность сведений и наличие халяльной сертификации перед визитом.','يعرض ياندكس الأماكن والتقييمات وساعات العمل، وقد تظهر واجهة الخريطة بالروسية. تحقّق من تحديث المعلومات وشهادة الحلال قبل الزيارة.')}</p>
    <p class="map-form-note">${bilingual('Карта загружается с сайта Яндекса; при открытии страницы браузер обращается к этому сервису.','تُحمَّل الخريطة من ياندكس، ويتصل متصفحك بهذه الخدمة عند فتح الصفحة.')} <a href="https://yandex.ru/legal/confidential/" target="_blank" rel="noopener noreferrer">${bilingual('Политика конфиденциальности Яндекса','سياسة الخصوصية لدى ياندكس')}</a></p>
    <a id="map-fallback" href="https://yandex.ru/maps/?text=${encodeURIComponent(firstQuery)}" target="_blank" rel="noopener noreferrer">${bilingual('Если виджет недоступен — открыть карту в новой вкладке','إذا لم تعمل الخريطة، افتحها في علامة تبويب جديدة')}</a>
  </div>
</div>`;
}
