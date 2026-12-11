import { BMR, CARB_TARGETS, GOALS } from './goals';
import type {
  DaySummary,
  Food,
  Macros,
  MealItem,
  MealType,
  Measure,
} from './types';

// Pure calculations: portions, totals, meal type by time, the day's target
// and the balance classes. No I/O here, so it is all unit-tested.

export const ZERO: Macros = { kcal: 0, carbs: 0, protein: 0, fat: 0, fiber: 0 };

/** The measure that means "grams" (quantity typed in g). */
export const GRAMS: Measure = { name: 'g', grams: 1 };

const round1 = (n: number) => Math.round(n * 10) / 10;

/** ½ steps as text: 0.5 → "½", 1.5 → "1½", 2 → "2", 2.25 → "2,25". */
export function formatQty(qty: number): string {
  const whole = Math.floor(qty);
  const rest = Math.round((qty - whole) * 100) / 100;
  if (rest === 0) return String(whole);
  if (rest === 0.5) return whole === 0 ? '½' : `${whole}½`;
  return String(Math.round(qty * 100) / 100).replace('.', ',');
}

/** "4 col sopa cheia", "1 fatia", "120 g". */
export function portionText(qty: number, measure: Measure): string {
  if (measure.grams === 1 && measure.name === 'g')
    return `${Math.round(qty)} g`;
  return `${formatQty(qty)} ${measure.name}`;
}

/** Grams for a quantity of a measure. */
export function gramsOf(qty: number, measure: Measure): number {
  return round1(qty * measure.grams);
}

/** The values of `grams` of a food. kcal whole, macros with one decimal. */
export function macrosFor(food: Food, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: Math.round(food.per100.kcal * f),
    carbs: round1(food.per100.carbs * f),
    protein: round1(food.per100.protein * f),
    fat: round1(food.per100.fat * f),
    fiber: round1(food.per100.fiber * f),
  };
}

export function itemFromFood(
  food: Food,
  measure: Measure,
  qty: number,
): MealItem {
  return {
    ...macrosFor(food, gramsOf(qty, measure)),
    name: food.name,
    portion: portionText(qty, measure),
    foodId: food.id,
    measure: measure.name,
    measureGrams: measure.grams,
    qty,
  };
}

/** Default measure: the first household one, else grams. */
export function defaultMeasure(food: Food): Measure {
  return food.measures[0] ?? GRAMS;
}

export function measuresOf(food: Food): Measure[] {
  return [...food.measures, GRAMS];
}

/** Step for − / + on a quantity of this measure. */
export function qtyStep(measure: Measure): number {
  return measure.grams === 1 ? 10 : 0.5;
}

/**
 * New quantity for an item. Items from the food list are recomputed from the
 * food; older items (logged in the chat) are scaled from their own values.
 */
export function withQty(
  item: MealItem,
  qty: number,
  food?: Food | null,
): MealItem {
  if (qty <= 0) return item;
  if (food && item.measure !== undefined && item.measureGrams !== undefined) {
    return itemFromFood(
      food,
      { name: item.measure, grams: item.measureGrams },
      qty,
    );
  }
  const old = item.qty ?? 1;
  const k = qty / old;
  const base = item.basePortion ?? item.portion;
  return {
    ...item,
    kcal: Math.round(item.kcal * k),
    carbs: round1(item.carbs * k),
    protein: round1(item.protein * k),
    fat: round1(item.fat * k),
    fiber: round1(item.fiber * k),
    portion: qty === 1 ? base : `${formatQty(qty)} × ${base}`,
    basePortion: base,
    qty,
  };
}

export function sumMacros(list: Macros[]): Macros {
  const t = list.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      carbs: acc.carbs + m.carbs,
      protein: acc.protein + m.protein,
      fat: acc.fat + m.fat,
      fiber: acc.fiber + m.fiber,
    }),
    ZERO,
  );
  return {
    kcal: Math.round(t.kcal),
    carbs: round1(t.carbs),
    protein: round1(t.protein),
    fat: round1(t.fat),
    fiber: round1(t.fiber),
  };
}

/** "Arroz, feijão e frango" from the item names. */
export function describeItems(items: MealItem[]): string {
  const names = items.map((i, n) =>
    n === 0 ? i.name : i.name.charAt(0).toLowerCase() + i.name.slice(1),
  );
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

/** Meal type from the time, as in the diário: café before 9h, … */
export function mealTypeForTime(hours: number, minutes = 0): MealType {
  const t = hours * 60 + minutes;
  // Halfway between the plan's times: café 6h, colação 9h30, almoço 12h,
  // lanches 14h30 and 16h, jantar 18h30, ceia 21h30.
  if (t < 7 * 60 + 45) return 'cafe';
  if (t < 10 * 60 + 45) return 'lanche_manha';
  if (t < 13 * 60 + 15) return 'almoco';
  if (t < 17 * 60 + 15) return 'lanche_tarde';
  if (t < 20 * 60) return 'jantar';
  return 'ceia';
}

export type CarbCheck = 'ok' | 'over' | 'none';

/** Over when the meal passes its plan target by more than 15%. */
export function carbCheck(type: MealType, carbs: number): CarbCheck {
  const target = CARB_TARGETS[type];
  if (!target) return 'none';
  return carbs > target * 1.15 ? 'over' : 'ok';
}

/** What to eat today: burned − 500 … burned − 300, never below the floor. */
export function intakeTarget(burned: number): [number, number] {
  const low = Math.max(GOALS.minIntake, burned - GOALS.deficitMax);
  const high = Math.max(GOALS.minIntake, burned - GOALS.deficitMin);
  return [Math.round(low), Math.round(high)];
}

/** Total burned from active calories: BMR for the hours so far + active. */
export function totalFromActive(active: number, hoursOfDay: number): number {
  const hours = Math.max(0, Math.min(24, hoursOfDay));
  return Math.round((BMR * hours) / 24 + active);
}

/** Without the watch: BMR × 1.3 + workouts. */
export function estimatedBurn(workoutKcal: number): number {
  return Math.round(BMR * 1.3 + workoutKcal);
}

export type BalanceClass = 'light' | 'target' | 'high' | 'veryHigh' | 'none';

export function balanceClass(balance: number | null): BalanceClass {
  if (balance === null) return 'none';
  if (balance <= GOALS.bigDeficit) return 'veryHigh';
  if (balance <= -600) return 'high';
  if (balance <= -GOALS.deficitMin) return 'target';
  return 'light';
}

export const BALANCE_LABELS: Record<BalanceClass, string> = {
  light: 'Déficit pequeno',
  target: 'Déficit no alvo',
  high: 'Déficit alto',
  veryHigh: 'Déficit muito alto',
  none: 'Sem gasto do dia',
};

export type WeekStats = {
  days: number;
  avgEaten: number | null;
  avgBurned: number | null;
  avgBalance: number | null;
  avgProtein: number | null;
  bigDeficitDays: string[];
};

const avg = (xs: number[]) =>
  xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;

/** Averages over the days that have meals (balance only where burned is known). */
export function weekStats(days: DaySummary[]): WeekStats {
  const logged = days.filter((d) => d.meals > 0 || d.eaten.kcal > 0);
  const withBalance = logged.filter((d) => d.balance !== null);
  return {
    days: logged.length,
    avgEaten: avg(logged.map((d) => d.eaten.kcal)),
    avgBurned: avg(withBalance.map((d) => d.burned ?? 0)),
    avgBalance: avg(withBalance.map((d) => d.balance ?? 0)),
    avgProtein: avg(logged.map((d) => d.eaten.protein)),
    bigDeficitDays: withBalance
      .filter((d) => (d.balance ?? 0) <= GOALS.bigDeficit)
      .map((d) => d.date),
  };
}

/** "−517", "+120", "1.884". */
export function formatKcal(n: number, signed = false): string {
  const abs = Math.abs(Math.round(n)).toLocaleString('pt-BR');
  if (n < 0) return `−${abs}`;
  return signed && n > 0 ? `+${abs}` : abs;
}

/** "21,5" with a comma, no trailing ",0". */
export function formatGrams(n: number): string {
  const r = Math.round(n * 10) / 10;
  return String(r).replace('.', ',');
}

/** Values per 100 g from the values of one portion (labels, new foods). */
export function per100From(portionGrams: number, values: Macros): Macros {
  const k = 100 / portionGrams;
  return {
    kcal: round1(values.kcal * k),
    carbs: Math.round(values.carbs * k * 100) / 100,
    protein: Math.round(values.protein * k * 100) / 100,
    fat: Math.round(values.fat * k * 100) / 100,
    fiber: Math.round(values.fiber * k * 100) / 100,
  };
}
