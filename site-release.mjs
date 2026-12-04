// Update when publishing a substantive change to site content or functionality.
export const lastContentUpdate = '2026-12-04';

const russianMonths = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const arabicMonths = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران',
  'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];

export function formatReleaseDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid last content update date: ${value}`);
  }
  const day = date.getUTCDate(), month = date.getUTCMonth(), year = date.getUTCFullYear();
  return [`${day} ${russianMonths[month]} ${year} года`, `${day} ${arabicMonths[month]} ${year}`];
}
