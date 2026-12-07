// Calendar days are local YYYY-MM-DD strings: a meal belongs to the day
// it was done where the user lives, not to a UTC date.

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toISODate(new Date());
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** Monday of the week that holds the day. */
export function weekStart(value: string): string {
  const weekday = parseISODate(value).getDay();
  return addDays(value, -((weekday + 6) % 7));
}

export function weekdayOf(value: string): number {
  return parseISODate(value).getDay();
}

export function daysBetween(from: string, to: string): number {
  const ms = parseISODate(to).getTime() - parseISODate(from).getTime();
  return Math.round(ms / 86_400_000);
}

export const WEEKDAYS = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3) + '.');

/** "Domingo, 6 de dezembro" */
export function longDate(value: string): string {
  const d = parseISODate(value);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

/** "Quarta, 2 dez." */
export function shortDate(value: string): string {
  const d = parseISODate(value);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "02/12" */
export function dayMonth(value: string): string {
  const d = parseISODate(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/** "jan." */
export function monthShort(value: string): string {
  return MONTHS_SHORT[parseISODate(value).getMonth()];
}

/** "Dezembro" (month 0–11). */
export function monthName(month: number): string {
  const name = MONTHS[month];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}
