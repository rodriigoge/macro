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

/**
 * Carbohydrate target per meal in the plan of 14/01/2026 (grams). The
 * afternoon snack is Lanche 1 (14h30); Lanche 2 (16h) is optional and is
 * logged as another afternoon snack.
 */
export const CARB_TARGETS: Partial<Record<MealType, number>> = {
  cafe: 53,
  lanche_manha: 38,
  almoco: 44,
  lanche_tarde: 35,
  jantar: 44,
  ceia: 19,
};

/** Lanche 2 (16h), optional. */
export const CARB_SNACK_2 = 28.5;

/** The day's carbohydrate, Lanche 2 included, as the plan adds it up. */
export const CARB_DAY = Math.round(
  Object.values(CARB_TARGETS).reduce((a, b) => a + (b ?? 0), 0) + CARB_SNACK_2,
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

/** Substitutions in the plan of 14/01/2026, by group (shown on a food). */
export const PLAN_SUBSTITUTIONS: Record<number, string> = {
  1: 'Salada de folhas claras e escuras · tomate · cenoura crua ralada 2 col sopa (ou beterraba).',
  2: 'Legumes cozidos 1 col servir: abobrinha, chuchu, vagem, mogango, brócolis, couve-flor ou couve.',
  3: 'Arroz integral 3 col sopa ou batata-doce ou abóbora · arroz branco 3 col sopa ou batata, mandioquinha ou mandioca.',
  4: 'Feijão cozido 1 concha.',
  5: 'Almoço: filé de frango 140 g · jantar: filé de peixe 120 g · lanche: frango desfiado 3 col sopa ou atum sólido · ovos 1 a 2.',
  6: 'Pão francês integral 1 ou pão integral zero açúcar 2 fatias ou tapioca 3 col sopa com 1 col chá de chia · farelo de aveia 2 col sopa.',
  7: 'Leite desnatado 1 copo (240 ml no café, 200 ml na ceia) · queijo minas 40 g (2 fatias) · iogurte natural 1 unidade.',
  8: 'Maçã 1 (café e colação) · banana prata 1 (lanche 1) · frutas vermelhas ½ xícara (50 g) no shake.',
  9: 'Pasta de amendoim integral 1 col sopa · semente de abóbora 1 col sopa.',
};
