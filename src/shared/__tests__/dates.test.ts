import {
  addDays,
  dayMonth,
  daysBetween,
  greeting,
  longDate,
  monthName,
  shortDate,
  toISODate,
  weekdayOf,
  weekStart,
} from '../dates';

describe('dates', () => {
  it('moves across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-01', '2026-12-06')).toBe(5);
  });

  it('starts weeks on Monday', () => {
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
    expect(weekStart('2026-12-07')).toBe('2026-12-07'); // Monday
    expect(weekdayOf('2026-12-06')).toBe(0);
  });

  it('formats in Portuguese', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(longDate('2026-12-06')).toBe('Domingo, 6 de dezembro');
    expect(shortDate('2026-12-02')).toBe('Quarta, 2 dez.');
    expect(dayMonth('2026-02-03')).toBe('03/02');
    expect(monthName(11)).toBe('Dezembro');
  });

  it('greets by the hour', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('Bom dia');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('Boa tarde');
    expect(greeting(new Date(2026, 0, 1, 21))).toBe('Boa noite');
  });
});
