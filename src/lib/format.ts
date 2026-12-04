const nf = new Intl.NumberFormat("ru-RU");
export const fmt = (n: number) => nf.format(Math.round(n));
export const fmt1 = (n: number) =>
  n.toLocaleString("ru-RU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(Math.round(n)) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

const MONTHS_GEN = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр", "май", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];
export const MONTHS_NOM = [
  "январь", "февраль", "март", "апрель", "май", "июнь",
  "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь",
];
export const WEEKDAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const WEEKDAYS_ON = [
  "в понедельник", "во вторник", "в среду", "в четверг", "в пятницу", "в субботу", "в воскресенье",
];

export function parseISO(s: string) {
  return {
    y: Number(s.slice(0, 4)),
    m: Number(s.slice(5, 7)),
    d: Number(s.slice(8, 10)),
    hh: s.length > 10 ? Number(s.slice(11, 13)) : 0,
    mm: s.length > 10 ? Number(s.slice(14, 16)) : 0,
  };
}

export function formatDate(s: string): string {
  const { y, m, d } = parseISO(s);
  return `${d} ${MONTHS_GEN[m - 1]} ${y}`;
}

export function formatDateTime(s: string): string {
  const { hh, mm } = parseISO(s);
  return `${formatDate(s)}, ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function monthLabel(ym: string): string {
  const { y, m } = parseISO(`${ym}-01`);
  return `${MONTHS_SHORT[m - 1]} ${y}`;
}

export function monthShort(m: number): string {
  return MONTHS_SHORT[m - 1];
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} с`;
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  if (h === 0) return `${m} мин`;
  if (m === 0) return `${h} ч`;
  return `${h} ч ${m} мин`;
}

export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\/+/, "");
