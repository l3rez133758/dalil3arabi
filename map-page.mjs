import { embassyAddress, embassyRoute } from './embassy-directory.mjs';

export function renderMapPage({bilingual,escape,regions,mapCategories,visaCountries}) {
  const options=regions.filter(item=>item.id!=='sevastopol').map(item=>{
    if(!item.city?.[0])throw new Error(`Missing capital for ${item.id}`);
    const [ru,ar]=item.id==='crimea'?['Республика Крым','جمهورية القرم']:item.name;
    return `<option value="${escape(item.id)}" data-city="${escape(item.city[0])}" data-city-ar="${escape(item.city[1])}" data-region-ru="${escape(ru)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}"${item.id==='moscow-city'?' selected':''}>${escape(ru)}</option>`;
  }).join('');
  const categoryOptions=mapCategories.map(([ru,ar,query])=>`<option value="${escape(query)}" data-ru="${escape(ru)}" data-ar="${escape(ar)}">${escape(ru)}</option>`).join('');
  const missionPanels = visaCountries.map(([ru,ar,,code]) => {
    const address = embassyAddress(code);
    if (!address) return '';
    return `<div id="map-mission-${code}" hidden data-address="${escape(address)}"><div class="map-form">
      <strong>${bilingual(ru,ar)}</strong><p><bdi lang="ru" dir="ltr">${escape(address)}</bdi></p>
      <a href="../${embassyRoute}#address-${code}">${bilingual('Контакты представительства','بيانات الاتصال بالبعثة')}</a>
      <a href="./">${bilingual('Обычный поиск на карте','البحث العام على الخريطة')}</a></div></div>`;
  }).join('');
  const firstQuery=`Москва ${mapCategories[0][2]}`;
  return `<nav class="crumbs"><a href="../">${bilingual('Главная','الرئيسية')}</a></nav>
<h1 data-ru="Поиск мест на карте" data-ar="البحث عن أماكن على الخريطة">Поиск мест на карте</h1>
<p id="map-region-hint">${bilingual('Выберите регион: карта покажет места в его административном центре. Москва и Санкт-Петербург доступны отдельно.','اختر المنطقة لتظهر الأماكن في مركزها الإداري. موسكو وسانت بطرسبرغ متاحتان بشكل منفصل.')}</p>
<div class="map-layout">
  ${missionPanels}
  <div id="map-controls"><div class="map-form">
    <label for="map-region-query">${bilingual('Найти регион','ابحث عن منطقة')}</label>
    <div class="region-combobox"><input id="map-region-query" type="search" autocomplete="off" placeholder="Выберите регион" role="combobox" aria-autocomplete="list" aria-controls="map-region-suggestions" aria-expanded="false"><div id="map-region-suggestions" class="region-suggestions" role="listbox" hidden></div></div>
    <select id="map-region" hidden aria-hidden="true" tabindex="-1">${options}</select>
    <p class="map-capital">${bilingual('На карте:','على الخريطة:')} <span id="map-capital-name" data-ru="Москва" data-ar="موسكو">Москва</span></p>
    <label for="map-category">${bilingual('Что ищете?','ما الذي تبحث عنه؟')}</label>
    <select id="map-category">${categoryOptions}</select>
    <p class="map-form-note">${bilingual('При смене региона или категории карта обновляется сама.','تتحدث الخريطة تلقائيًا عند تغيير المنطقة أو الفئة.')}</p>
  </div></div>
  <div class="map-embed">
    <iframe id="map-frame" title="Карта Яндекса / خريطة ياندكس" src="https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(firstQuery)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
    <p>${bilingual('Места, оценки и часы работы показывает Яндекс; интерфейс виджета может быть на русском. Уточняйте актуальность сведений и наличие халяльной сертификации перед визитом.','يعرض ياندكس الأماكن والتقييمات وساعات العمل، وقد تظهر واجهة الخريطة بالروسية. تحقّق من تحديث المعلومات وشهادة الحلال قبل الزيارة.')}</p>
    <p class="map-form-note">${bilingual('Карта загружается с сайта Яндекса; при открытии страницы браузер обращается к этому сервису.','تُحمَّل الخريطة من ياندكس، ويتصل متصفحك بهذه الخدمة عند فتح الصفحة.')} <a href="https://yandex.ru/legal/confidential/" target="_blank" rel="noopener noreferrer">${bilingual('Политика конфиденциальности Яндекса','سياسة الخصوصية لدى ياندكس')}</a></p>
    <a id="map-fallback" href="https://yandex.ru/maps/?text=${encodeURIComponent(firstQuery)}" target="_blank" rel="noopener noreferrer">${bilingual('Если виджет недоступен — открыть карту в новой вкладке','إذا لم تعمل الخريطة، افتحها في علامة تبويب جديدة')}</a>
  </div>
</div>`;
}
