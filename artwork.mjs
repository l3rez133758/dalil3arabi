const landmarks = {
  ingushetia: ['Художественная композиция с башнями Эгикала в Ингушетии', 'تكوين فني لأبراج إيغيكل في إنغوشيا'],
  home: ['Двое студентов смотрят на главное здание МГУ', 'طالبان ينظران إلى المبنى الرئيسي لجامعة موسكو الحكومية'],
  moscow: ['Дом Пашкова в Москве', 'بيت باشكوف في موسكو'],
  petersburg: ['Зимний дворец со стороны Невы', 'قصر الشتاء كما يبدو من نهر نيفا'],
  kazan: ['Мечеть Кул-Шариф в Казанском кремле', 'مسجد قول شريف في كرملين قازان'],
  ufa: ['Памятник Салавату Юлаеву в Уфе', 'تمثال سلافات يولايف في أوفا'],
  makhachkala: ['Центральная Джума-мечеть Махачкалы', 'مسجد الجمعة المركزي في محج قلعة'],
  grozny: ['Мечеть «Сердце Чечни» и башни Грозного', 'مسجد قلب الشيشان وأبراج غروزني']
};

export function cover(id, placement, fallback) {
  const width = id === 'kazan' ? 1280 : 1536;
  const height = id === 'kazan' ? 853 : 1024;
  const sizes = {
    hero: '(min-width: 1100px) 565px, (min-width: 901px) 46vw, (min-width: 601px) min(720px, 90vw), calc(100vw - 32px)',
    topic: '(min-width: 1226px) 486px, (min-width: 601px) 40vw, calc(100vw - 32px)',
    city: '(min-width: 1100px) 840px, (min-width: 901px) 750px, (min-width: 601px) 90vw, calc(100vw - 32px)'
  };
  const revision = id === 'transport' ? '?v=20261202b' : '';
  const srcset = [480, 800, 1200, width].map(w => `/section-art/responsive/${id}-${w}.webp${revision} ${w}w`).join(', ');
  fallback += revision;
  const [ru, ar] = landmarks[id] || ['', ''];
  const loading = placement === 'hero' ? 'fetchpriority="high"' : placement === 'city' ? 'loading="lazy"' : 'decoding="async"';
  return `<picture class="editorial-art editorial-art--${placement}"><source type="image/webp" srcset="${srcset}" sizes="${sizes[placement]}"><img src="${fallback}" width="${width}" height="${height}" alt="${ru}"${ar ? ` data-alt-ar="${ar}"` : ''} ${loading}></picture>`;
}
