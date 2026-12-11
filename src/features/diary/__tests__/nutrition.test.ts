import {
  balanceClass,
  carbCheck,
  describeItems,
  estimatedBurn,
  formatKcal,
  formatQty,
  GRAMS,
  intakeTarget,
  itemFromFood,
  mealTypeForTime,
  per100From,
  sumMacros,
  totalFromActive,
  weekStats,
  withQty,
} from '../nutrition';
import { itemsFromJson, itemsToJson } from '../repository';
import type { DaySummary, Food } from '../types';

jest.mock('../../../shared/supabase/client', () => ({ supabase: {} }));

const arroz: Food = {
  id: 1,
  name: 'Arroz branco',
  group: 'cereais',
  planGroup: 3,
  per100: { kcal: 128, carbs: 28, protein: 2.5, fat: 0.2, fiber: 1.6 },
  measures: [
    { name: 'col sopa cheia', grams: 25 },
    { name: 'escumadeira', grams: 100 },
  ],
  source: 'taco',
};

describe('portions', () => {
  it('computes 4 col sopa of rice as 100 g', () => {
    const item = itemFromFood(arroz, arroz.measures[0], 4);
    expect(item).toMatchObject({
      kcal: 128,
      carbs: 28,
      protein: 2.5,
      portion: '4 col sopa cheia',
      foodId: 1,
      measureGrams: 25,
      qty: 4,
    });
  });

  it('handles half portions and grams', () => {
    expect(itemFromFood(arroz, arroz.measures[1], 1.5).kcal).toBe(192);
    expect(itemFromFood(arroz, arroz.measures[1], 0.5).portion).toBe(
      '½ escumadeira',
    );
    expect(itemFromFood(arroz, GRAMS, 150)).toMatchObject({
      kcal: 192,
      portion: '150 g',
    });
  });

  it('formats quantities', () => {
    expect(formatQty(0.5)).toBe('½');
    expect(formatQty(2)).toBe('2');
    expect(formatQty(1.5)).toBe('1½');
    expect(formatQty(1.25)).toBe('1,25');
  });

  it('recomputes food items and scales chat items', () => {
    const fromFood = withQty(
      itemFromFood(arroz, arroz.measures[0], 4),
      2,
      arroz,
    );
    expect(fromFood.kcal).toBe(64);
    const chat = {
      name: 'Pizza (≈)',
      portion: '1 fatia',
      kcal: 280,
      carbs: 30,
      protein: 12,
      fat: 12,
      fiber: 0,
    };
    const two = withQty(chat, 2);
    expect(two).toMatchObject({ kcal: 560, carbs: 60, portion: '2 × 1 fatia' });
    expect(withQty(two, 3)).toMatchObject({
      kcal: 840,
      portion: '3 × 1 fatia',
    });
  });

  it('sums and describes a meal', () => {
    const items = [
      itemFromFood(arroz, arroz.measures[0], 4),
      {
        name: 'Feijão com caldo',
        portion: '1 concha',
        kcal: 107,
        carbs: 19,
        protein: 6.7,
        fat: 0.7,
        fiber: 7,
      },
      {
        name: 'Peito de frango',
        portion: '1 filé',
        kcal: 190,
        carbs: 0,
        protein: 38,
        fat: 3,
        fiber: 0,
      },
    ];
    expect(sumMacros(items)).toEqual({
      kcal: 425,
      carbs: 47,
      protein: 47.2,
      fat: 3.9,
      fiber: 8.6,
    });
    expect(describeItems(items)).toBe(
      'Arroz branco, feijão com caldo e peito de frango',
    );
  });

  it('turns a label portion into values per 100 g', () => {
    expect(
      per100From(45, { kcal: 180, carbs: 16, protein: 14, fat: 8, fiber: 0 }),
    ).toEqual({
      kcal: 400,
      carbs: 35.56,
      protein: 31.11,
      fat: 17.78,
      fiber: 0,
    });
  });
});

describe('diary rules', () => {
  it('picks the meal type by time like the chat', () => {
    expect(mealTypeForTime(6, 0)).toBe('cafe');
    expect(mealTypeForTime(9, 30)).toBe('lanche_manha');
    expect(mealTypeForTime(12, 0)).toBe('almoco');
    expect(mealTypeForTime(14, 30)).toBe('lanche_tarde');
    expect(mealTypeForTime(16, 0)).toBe('lanche_tarde');
    expect(mealTypeForTime(18, 30)).toBe('jantar');
    expect(mealTypeForTime(21, 30)).toBe('ceia');
  });

  it('flags carbs only past 15% of the meal target', () => {
    expect(carbCheck('almoco', 50)).toBe('ok');
    expect(carbCheck('almoco', 55)).toBe('over');
    expect(carbCheck('jantar', 120)).toBe('over');
    expect(carbCheck('suplemento', 40)).toBe('none');
  });

  it('keeps the intake target above the floor', () => {
    expect(intakeTarget(2860)).toEqual([2360, 2560]);
    expect(intakeTarget(2100)).toEqual([1900, 1900]);
  });

  it('estimates the burn', () => {
    expect(estimatedBurn(400)).toBe(2896);
    expect(totalFromActive(820, 24)).toBe(2740);
    expect(totalFromActive(300, 12)).toBe(1260);
  });

  it('classifies the balance', () => {
    expect(balanceClass(-517)).toBe('target');
    expect(balanceClass(-783)).toBe('high');
    expect(balanceClass(-1158)).toBe('veryHigh');
    expect(balanceClass(-100)).toBe('light');
    expect(balanceClass(null)).toBe('none');
  });

  it('averages the week over logged days', () => {
    const day = (
      date: string,
      kcal: number,
      burned: number | null,
      protein: number,
    ): DaySummary => ({
      date,
      eaten: { kcal, carbs: 0, protein, fat: 0, fiber: 0 },
      meals: kcal ? 4 : 0,
      supplement: false,
      burned,
      burnedSource: burned ? 'zepp' : null,
      complete: burned ? true : null,
      balance: burned === null ? null : kcal - burned,
    });
    const s = weekStats([
      day('2026-12-01', 1429, 2807, 113),
      day('2026-12-04', 2343, 2860, 165),
      day('2026-12-05', 573, null, 53),
    ]);
    expect(s).toMatchObject({
      days: 3,
      avgBalance: -947,
      avgBurned: 2834,
      avgProtein: 110,
      bigDeficitDays: ['2026-12-01'],
    });
  });

  it('formats kcal with a real minus', () => {
    expect(formatKcal(-517)).toBe('−517');
    expect(formatKcal(120, true)).toBe('+120');
  });
});

describe('items JSON (shared with the chat)', () => {
  it('reads the chat format and round-trips the app keys', () => {
    const chat = [
      {
        c: 35,
        g: 0.2,
        p: 3,
        item: 'Arroz branco (≈)',
        kcal: 160,
        porcao: '~5 col sopa',
      },
    ];
    const [item] = itemsFromJson(chat);
    expect(item).toEqual({
      name: 'Arroz branco (≈)',
      portion: '~5 col sopa',
      kcal: 160,
      carbs: 35,
      protein: 3,
      fat: 0.2,
      fiber: 0,
    });
    const app = itemFromFood(arroz, arroz.measures[0], 4);
    expect(itemsFromJson(itemsToJson([app]))).toEqual([app]);
    expect(itemsToJson([app])).toEqual([
      expect.objectContaining({
        item: 'Arroz branco',
        porcao: '4 col sopa cheia',
        c: 28,
        alimento_id: 1,
      }),
    ]);
  });
});
