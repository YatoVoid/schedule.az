import type { Locale } from "./core";

// Own month and weekday names instead of Intl: browsers differ in their
// Azerbaijani data, and a server/client mismatch breaks hydration.
const MONTHS: Record<Locale, string[]> = {
  az: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
};
// Index 0 is Sunday, matching Date#getUTCDay and StaffAvailability.dayOfWeek.
export const WEEKDAYS: Record<Locale, string[]> = {
  az: ["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  ru: ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"],
};
export const WEEKDAYS_SHORT: Record<Locale, string[]> = {
  az: ["B.", "B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş."],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ru: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
};

export function monthName(locale: Locale, monthIndex: number) {
  return MONTHS[locale][monthIndex];
}

// All app dates are UTC-labeled Baku wall-clock values (see baku-time.ts),
// so every formatter here reads the UTC fields.
export function formatDate(locale: Locale, value: Date | string, opts: { weekday?: boolean; year?: boolean } = {}) {
  const d = new Date(value);
  const month = MONTHS[locale][d.getUTCMonth()];
  const day = `${d.getUTCDate()} ${locale === "en" ? month.slice(0, 3) : month}`;
  const withWeekday = opts.weekday ? `${WEEKDAYS_SHORT[locale][d.getUTCDay()]}, ${day}` : day;
  return opts.year ? `${withWeekday} ${d.getUTCFullYear()}` : withWeekday;
}

export function formatClock(value: Date | string) {
  const d = new Date(value);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function formatDateTime(locale: Locale, value: Date | string) {
  return `${formatDate(locale, value, { weekday: true })}, ${formatClock(value)}`;
}

export function formatPrice(value: string | number) {
  const n = Number(value);
  return `${Number.isInteger(n) ? n : n.toFixed(2)} AZN`;
}
