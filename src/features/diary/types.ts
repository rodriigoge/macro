export type MealType =
  | 'cafe'
  | 'lanche_manha'
  | 'almoco'
  | 'lanche_tarde'
  | 'jantar'
  | 'ceia'
  | 'suplemento'
  | 'extra';

export type Macros = {
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
};

/** One line of a meal. Items from the food list keep how to recompute them. */
export type MealItem = Macros & {
  name: string;
  portion: string;
  foodId?: number;
  measure?: string;
  /** Grams in one measure (1 when the quantity is in grams). */
  measureGrams?: number;
  qty?: number;
  /** Portion of one unit, for items logged in the chat and then scaled. */
  basePortion?: string;
};

export type Meal = Macros & {
  id: number;
  date: string;
  /** "HH:MM" or null. */
  time: string | null;
  type: MealType;
  description: string;
  items: MealItem[];
  source: string | null;
};

export type MealDraft = {
  date: string;
  time: string;
  type: MealType;
  items: MealItem[];
  source: 'manual' | 'favorita';
};

export type FoodGroup =
  | 'cereais'
  | 'leguminosas'
  | 'carnes'
  | 'paes'
  | 'leites'
  | 'gorduras'
  | 'frutas'
  | 'vegetais'
  | 'suplementos'
  | 'bebidas'
  | 'fora_de_casa'
  | 'outros';

export type Measure = { name: string; grams: number };

export type Food = {
  id: number;
  name: string;
  group: FoodGroup;
  planGroup: number | null;
  /** Values per 100 g. */
  per100: Macros;
  measures: Measure[];
  source: string;
};

export type Favorite = Macros & {
  id: number;
  name: string;
  type: MealType | null;
  description: string;
  items: MealItem[];
};

export type DaySummary = {
  date: string;
  eaten: Macros;
  meals: number;
  supplement: boolean;
  burned: number | null;
  burnedSource: string | null;
  complete: boolean | null;
  /** eaten − burned, or null without expenditure. */
  balance: number | null;
};

export type Expenditure = {
  date: string;
  total: number;
  active: number | null;
  rest: number | null;
  steps: number | null;
  source: 'zepp' | 'estimativa' | 'manual';
  complete: boolean;
};

export type ActivityType =
  'musculacao' | 'corrida' | 'pilates' | 'caminhada' | 'outro';

export type Activity = {
  id: number;
  date: string;
  type: ActivityType;
  minutes: number | null;
  kcal: number | null;
  km: number | null;
  source: string | null;
};

export type Measurement = {
  id: number;
  date: string;
  weightKg: number | null;
  fatPct: number | null;
  source: string | null;
};
