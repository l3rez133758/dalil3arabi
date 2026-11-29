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
<p>${bilingual('Выберите регион и тип места. Карта Яндекса автоматически покажет результаты в административном центре выбранного региона.','اختر المنطقة ونوع المكان. ستعرض خريطة ياندكس النتائج تلقائيًا في المركز الإداري للمنطقة المختارة.')}</p>
<div class="map-layout">
  <div class="map-form">
    <label for="map-region">${bilingual('Регион','المنطقة')}</label>
    <select id="map-region">${options}</select>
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
