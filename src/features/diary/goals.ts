import type { ActivityType, FoodGroup, MealType } from './types';

// Rodrigo's targets, from the Diário Fitness profile and the nutritionist's
// plan. Where the plan says something else, the plan wins.

/** Katch-McArdle with 71.8 kg of lean mass. */
export const BMR = 1920;

export const GOALS = {
  /** Minimum and ideal protein for the day, in grams. */
  proteinMin: 130,
  protein: 150,
  fat: 70,
  fiber: 30,
  /** Never plan to eat less than this. */
  minIntake: 1900,
  /** Target = burned − 500 … burned − 300. */
  deficitMin: 300,
  deficitMax: 500,
  /** Below this balance, warn calmly (hypo and lean mass risk with T1D). */
  bigDeficit: -1000,
  stepsMin: 7000,
};

/** Carbohydrate target per meal in the plan (grams). */
export const CARB_TARGETS: Partial<Record<MealType, number>> = {
  cafe: 48,
  lanche_manha: 29,
  almoco: 51,
  lanche_tarde: 16,
  jantar: 52,
  ceia: 75,
};

/** Sum of the per-meal targets (the plan's sheet says 367 g: pending). */
export const CARB_DAY = Object.values(CARB_TARGETS).reduce(
  (a, b) => a + (b ?? 0),
  0,
);

export const MEAL_ORDER: MealType[] = [
  'cafe',
  'lanche_manha',
  'suplemento',
  'almoco',
  'lanche_tarde',
  'jantar',
  'ceia',
  'extra',
];

/** Meals the plan expects every day (supplement and extra are optional). */
export const PLAN_MEALS: MealType[] = [
  'cafe',
  'lanche_manha',
  'almoco',
  'lanche_tarde',
  'jantar',
  'ceia',
];

export const MEAL_LABELS: Record<MealType, string> = {
  cafe: 'Café da manhã',
  lanche_manha: 'Lanche da manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche da tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
  suplemento: 'Whey + creatina',
  extra: 'Extra',
};

export const MEAL_SHORT: Record<MealType, string> = {
  cafe: 'Café',
  lanche_manha: 'Lanche manhã',
  almoco: 'Almoço',
  lanche_tarde: 'Lanche tarde',
  jantar: 'Jantar',
  ceia: 'Ceia',
  suplemento: 'Suplemento',
  extra: 'Extra',
};

export const GROUP_LABELS: Record<FoodGroup, string> = {
  cereais: 'Cereais',
  leguminosas: 'Leguminosas',
  carnes: 'Carnes e ovos',
  paes: 'Pães',
  leites: 'Leites',
  gorduras: 'Gorduras',
  frutas: 'Frutas',
  vegetais: 'Vegetais',
  suplementos: 'Suplementos',
  bebidas: 'Bebidas',
  fora_de_casa: 'Fora de casa',
  outros: 'Outros',
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  musculacao: 'Musculação',
  corrida: 'Corrida',
  pilates: 'Pilates',
  caminhada: 'Caminhada',
  outro: 'Outro',
};

/** Usual training by weekday (0 = Sunday). */
export const WEEK_PLAN: Record<number, ActivityType | null> = {
  0: 'corrida',
  1: 'musculacao',
  2: 'pilates',
  3: 'musculacao',
  4: null,
  5: 'musculacao',
  6: 'corrida',
};

/** Quick estimates when there is no watch data. */
export const ACTIVITY_PRESETS: {
  label: string;
  type: ActivityType;
  minutes: number | null;
  km: number | null;
  kcal: number;
}[] = [
  {
    label: 'Musculação 60 min',
    type: 'musculacao',
    minutes: 60,
    km: null,
    kcal: 400,
  },
  {
    label: 'Pilates 50 min',
    type: 'pilates',
    minutes: 50,
    km: null,
    kcal: 200,
  },
  { label: 'Corrida 5 km', type: 'corrida', minutes: null, km: 5, kcal: 475 },
  {
    label: 'Caminhada 1 km',
    type: 'caminhada',
    minutes: null,
    km: 1,
    kcal: 95,
  },
];

/** Substitutions in the plan, by group (shown on a food). */
export const PLAN_SUBSTITUTIONS: Record<number, string> = {
  1: 'Folhas cruas à vontade · cenoura ralada ou pepino 1 col servir · tomate 4 fatias.',
  2: 'Legumes cozidos 1 col sopa: abobrinha, brócolis, chuchu, couve-flor, vagem…',
  3: 'Arroz 4 col sopa · batata-doce 1 col grande · mandioca 1 col servir · macarrão 2 pegadores · purê 1 col servir.',
  4: 'Feijão com caldo 1 concha · lentilha 1 concha · grão-de-bico 4 col sopa.',
  5: 'Filé de frango · bife até 100 g · peixe 1 filé · ovos 2 a 3 por semana. Carne vermelha no máx. 2x/semana.',
  6: 'Pão integral 2 fatias · bisnaguinha 2 · torrada integral 3 · aveia 2 col sopa · Pit Stop 1 pacote.',
  7: 'Leite integral 200 ml · desnatado 300 ml · iogurte natural 1 · mussarela 1 fatia · minas 1 fatia média.',
  8: 'Maçã 1 · pera 1 · banana prata 1 · mamão 1 fatia · 12 morangos · 15 uvas · 2 fatias de melão.',
  9: 'Castanha-do-pará 3 · nozes 3 · amêndoas 3.',
};
