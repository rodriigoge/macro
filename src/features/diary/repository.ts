import { supabase } from '../../shared/supabase/client';
import type {
  AlimentoRow,
  AtividadeRow,
  FavoritaRow,
  GastoDiarioRow,
  Json,
  MedidaRow,
  RefeicaoRow,
  ResumoDiarioRow,
} from '../../shared/supabase/database.types';
import { describeItems, sumMacros } from './nutrition';
import type {
  Activity,
  ActivityType,
  DaySummary,
  Expenditure,
  Favorite,
  Food,
  FoodGroup,
  Macros,
  Meal,
  MealDraft,
  MealItem,
  MealType,
  Measure,
  Measurement,
} from './types';

// The `diario` tables are shared with the Diário Fitness chat, so items are
// written in the chat's JSON shape ({item, porcao, kcal, c, p, g}) plus a few
// optional keys the app needs to recompute a portion.

export class DiaryError extends Error {}

const NETWORK = 'Sem conexão. Verifique a internet e tente de novo.';

function fail(error: unknown, fallback: string): never {
  if (error instanceof DiaryError) throw error;
  if (error instanceof TypeError) throw new DiaryError(NETWORK);
  throw new DiaryError(fallback);
}

async function run<T>(
  query: PromiseLike<{ data: T | null; error: unknown }>,
  fallback: string,
): Promise<T> {
  let result: { data: T | null; error: unknown };
  try {
    result = await query;
  } catch (error) {
    fail(error, fallback);
  }
  if (result.error) fail(result.error, fallback);
  return result.data as T;
}

const num = (v: number | string | null | undefined): number =>
  v === null || v === undefined || v === '' ? 0 : Number(v);
const numOrNull = (v: number | string | null | undefined): number | null =>
  v === null || v === undefined || v === '' ? null : Number(v);

/* Items <-> JSON */

type ItemJson = {
  item?: string;
  porcao?: string;
  kcal?: number;
  c?: number;
  p?: number;
  g?: number;
  f?: number;
  alimento_id?: number;
  medida?: string;
  medida_g?: number;
  qtd?: number;
  porcao_base?: string;
};

export function itemsFromJson(value: Json): MealItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is Record<string, Json> => !!v && typeof v === 'object')
    .map((raw) => {
      const v = raw as ItemJson;
      const item: MealItem = {
        name: String(v.item ?? 'Item'),
        portion: String(v.porcao ?? ''),
        kcal: num(v.kcal),
        carbs: num(v.c),
        protein: num(v.p),
        fat: num(v.g),
        fiber: num(v.f),
      };
      if (typeof v.alimento_id === 'number') item.foodId = v.alimento_id;
      if (typeof v.medida === 'string') item.measure = v.medida;
      if (typeof v.medida_g === 'number') item.measureGrams = v.medida_g;
      if (typeof v.qtd === 'number') item.qty = v.qtd;
      if (typeof v.porcao_base === 'string') item.basePortion = v.porcao_base;
      return item;
    });
}

export function itemsToJson(items: MealItem[]): Json {
  return items.map((i) => {
    const out: Record<string, Json> = {
      item: i.name,
      porcao: i.portion,
      kcal: i.kcal,
      c: i.carbs,
      p: i.protein,
      g: i.fat,
    };
    if (i.fiber) out.f = i.fiber;
    if (i.foodId !== undefined) out.alimento_id = i.foodId;
    if (i.measure !== undefined) out.medida = i.measure;
    if (i.measureGrams !== undefined) out.medida_g = i.measureGrams;
    if (i.qty !== undefined) out.qtd = i.qty;
    if (i.basePortion !== undefined) out.porcao_base = i.basePortion;
    return out;
  });
}

/* Rows -> app types */

const MEAL_TYPES = new Set<MealType>([
  'cafe',
  'lanche_manha',
  'almoco',
  'lanche_tarde',
  'jantar',
  'ceia',
  'suplemento',
  'extra',
]);

const toMeal = (r: RefeicaoRow): Meal => ({
  id: r.id,
  date: r.data,
  time: r.hora ? r.hora.slice(0, 5) : null,
  type: MEAL_TYPES.has(r.tipo as MealType) ? (r.tipo as MealType) : 'extra',
  description: r.descricao,
  items: itemsFromJson(r.itens),
  kcal: num(r.kcal),
  carbs: num(r.carbo_g),
  protein: num(r.proteina_g),
  fat: num(r.gordura_g),
  fiber: num(r.fibra_g),
  source: r.fonte,
});

function toMeasures(value: Json): Measure[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return [];
    const name = v.nome;
    const grams = Number(v.g);
    return typeof name === 'string' && grams > 0 ? [{ name, grams }] : [];
  });
}

export const toFood = (r: AlimentoRow): Food => ({
  id: r.id,
  name: r.nome,
  group: r.grupo as FoodGroup,
  planGroup: r.grupo_plano,
  per100: {
    kcal: num(r.kcal),
    carbs: num(r.carbo_g),
    protein: num(r.proteina_g),
    fat: num(r.gordura_g),
    fiber: num(r.fibra_g),
  },
  measures: toMeasures(r.medidas),
  source: r.fonte,
});

const toFavorite = (r: FavoritaRow): Favorite => ({
  id: r.id,
  name: r.nome,
  type:
    r.tipo && MEAL_TYPES.has(r.tipo as MealType) ? (r.tipo as MealType) : null,
  description: r.descricao,
  items: itemsFromJson(r.itens),
  kcal: num(r.kcal),
  carbs: num(r.carbo_g),
  protein: num(r.proteina_g),
  fat: num(r.gordura_g),
  fiber: num(r.fibra_g),
});

export const toSummary = (r: ResumoDiarioRow): DaySummary => ({
  date: r.data,
  eaten: {
    kcal: num(r.kcal_consumidas),
    carbs: num(r.carbo_g),
    protein: num(r.proteina_g),
    fat: num(r.gordura_g),
    fiber: num(r.fibra_g),
  },
  meals: r.refeicoes ?? 0,
  supplement: !!r.tomou_suplemento,
  burned: numOrNull(r.kcal_gastas),
  burnedSource: r.fonte_gasto,
  complete: r.dia_completo,
  balance: numOrNull(r.saldo),
});

const toExpenditure = (r: GastoDiarioRow): Expenditure => ({
  date: r.data,
  total: num(r.kcal_total),
  active: numOrNull(r.kcal_ativas),
  rest: numOrNull(r.kcal_repouso),
  steps: r.passos,
  source: r.fonte as Expenditure['source'],
  complete: r.dia_completo,
});

const toActivity = (r: AtividadeRow): Activity => ({
  id: r.id,
  date: r.data,
  type: r.tipo as ActivityType,
  minutes: r.duracao_min,
  kcal: numOrNull(r.kcal),
  km: numOrNull(r.distancia_km),
  source: r.fonte,
});

const toMeasurement = (r: MedidaRow): Measurement => ({
  id: r.id,
  date: r.data,
  weightKg: numOrNull(r.peso_kg),
  fatPct: numOrNull(r.gordura_pct),
  source: r.fonte,
});

/* Access */

/** True when the signed-in email is one of the owners (diario.donos). */
export async function hasAccess(): Promise<boolean> {
  const data = await run(
    supabase.rpc('e_dono'),
    'Não foi possível verificar o acesso.',
  );
  return data === true;
}

/* Reads */

export async function fetchFoods(): Promise<Food[]> {
  const rows = await run(
    supabase.from('alimentos').select('*').eq('ativo', true).order('nome'),
    'Não foi possível carregar a lista de alimentos.',
  );
  return (rows ?? []).map(toFood);
}

export async function fetchFavorites(): Promise<Favorite[]> {
  const rows = await run(
    supabase.from('favoritas').select('*').order('nome'),
    'Não foi possível carregar as favoritas.',
  );
  return (rows ?? []).map(toFavorite);
}

export async function fetchMeals(from: string, to: string): Promise<Meal[]> {
  const rows = await run(
    supabase
      .from('refeicoes')
      .select('*')
      .gte('data', from)
      .lte('data', to)
      .order('data')
      .order('hora', { nullsFirst: false }),
    'Não foi possível carregar as refeições.',
  );
  return (rows ?? []).map(toMeal);
}

export async function fetchMeal(id: number): Promise<Meal | null> {
  const row = await run(
    supabase.from('refeicoes').select('*').eq('id', id).maybeSingle(),
    'Não foi possível carregar a refeição.',
  );
  return row ? toMeal(row) : null;
}

export async function fetchSummaries(
  from: string,
  to: string,
): Promise<DaySummary[]> {
  const rows = await run(
    supabase
      .from('v_resumo_diario')
      .select('*')
      .gte('data', from)
      .lte('data', to)
      .order('data'),
    'Não foi possível carregar o resumo.',
  );
  return (rows ?? []).map(toSummary);
}

export async function fetchExpenditure(
  date: string,
): Promise<Expenditure | null> {
  const row = await run(
    supabase.from('gasto_diario').select('*').eq('data', date).maybeSingle(),
    'Não foi possível carregar o gasto do dia.',
  );
  return row ? toExpenditure(row) : null;
}

export async function fetchActivities(
  from: string,
  to: string,
): Promise<Activity[]> {
  const rows = await run(
    supabase
      .from('atividades')
      .select('*')
      .gte('data', from)
      .lte('data', to)
      .order('data')
      .order('id'),
    'Não foi possível carregar os treinos.',
  );
  return (rows ?? []).map(toActivity);
}

export async function fetchMeasurements(limit = 12): Promise<Measurement[]> {
  const rows = await run(
    supabase
      .from('medidas')
      .select('*')
      .not('peso_kg', 'is', null)
      .order('data', { ascending: false })
      .limit(limit),
    'Não foi possível carregar o peso.',
  );
  return (rows ?? []).map(toMeasurement);
}

/** Food ids used in the last 30 days, most used first. */
export async function fetchRecentFoodIds(since: string): Promise<number[]> {
  const rows = await run(
    supabase.from('refeicoes').select('itens').gte('data', since),
    'Não foi possível carregar os recentes.',
  );
  const count = new Map<number, number>();
  for (const r of rows ?? []) {
    for (const item of itemsFromJson(r.itens)) {
      if (item.foodId !== undefined)
        count.set(item.foodId, (count.get(item.foodId) ?? 0) + 1);
    }
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/* Writes */

function mealFields(draft: MealDraft) {
  const t: Macros = sumMacros(draft.items);
  return {
    data: draft.date,
    hora: draft.time,
    tipo: draft.type,
    descricao: describeItems(draft.items) || 'Refeição',
    itens: itemsToJson(draft.items),
    kcal: t.kcal,
    carbo_g: t.carbs,
    proteina_g: t.protein,
    gordura_g: t.fat,
    fibra_g: t.fiber,
  };
}

export async function saveMeal(draft: MealDraft, id?: number): Promise<void> {
  const fields = mealFields(draft);
  if (id !== undefined) {
    await run(
      supabase.from('refeicoes').update(fields).eq('id', id).select('id'),
      'Não foi possível salvar a refeição.',
    );
    return;
  }
  await run(
    supabase
      .from('refeicoes')
      .insert({ ...fields, fonte: draft.source, confianca: 'alta' })
      .select('id'),
    'Não foi possível salvar a refeição.',
  );
}

export async function deleteMeal(id: number): Promise<void> {
  await run(
    supabase.from('refeicoes').delete().eq('id', id).select('id'),
    'Não foi possível apagar a refeição.',
  );
}

export async function saveFavorite(
  name: string,
  type: MealType,
  items: MealItem[],
): Promise<void> {
  const t = sumMacros(items);
  await run(
    supabase
      .from('favoritas')
      .upsert(
        {
          nome: name.trim(),
          tipo: type,
          descricao: describeItems(items),
          itens: itemsToJson(items),
          kcal: t.kcal,
          carbo_g: t.carbs,
          proteina_g: t.protein,
          gordura_g: t.fat,
          fibra_g: t.fiber,
        },
        { onConflict: 'nome' },
      )
      .select('id'),
    'Não foi possível salvar a favorita.',
  );
}

export async function createFood(input: {
  name: string;
  group: FoodGroup;
  measure: Measure;
  per100: Macros;
}): Promise<Food> {
  const row = await run(
    supabase
      .from('alimentos')
      .insert({
        nome: input.name.trim(),
        grupo: input.group,
        kcal: input.per100.kcal,
        carbo_g: input.per100.carbs,
        proteina_g: input.per100.protein,
        gordura_g: input.per100.fat,
        fibra_g: input.per100.fiber || null,
        medidas: [{ nome: input.measure.name, g: input.measure.grams }],
        fonte: 'rotulo',
      })
      .select('*')
      .single(),
    'Não foi possível criar o alimento (o nome já existe?).',
  );
  if (!row) throw new DiaryError('Não foi possível criar o alimento.');
  return toFood(row);
}

export async function saveExpenditure(e: Expenditure): Promise<void> {
  await run(
    supabase
      .from('gasto_diario')
      .upsert(
        {
          data: e.date,
          kcal_total: e.total,
          kcal_ativas: e.active,
          kcal_repouso: e.rest,
          passos: e.steps,
          fonte: e.source,
          dia_completo: e.complete,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: 'data' },
      )
      .select('data'),
    'Não foi possível salvar o gasto.',
  );
}

export async function addActivity(a: Omit<Activity, 'id'>): Promise<void> {
  await run(
    supabase
      .from('atividades')
      .insert({
        data: a.date,
        tipo: a.type,
        duracao_min: a.minutes,
        kcal: a.kcal,
        distancia_km: a.km,
        fonte: a.source ?? 'estimativa',
      })
      .select('id'),
    'Não foi possível salvar o treino.',
  );
}

export async function deleteActivity(id: number): Promise<void> {
  await run(
    supabase.from('atividades').delete().eq('id', id).select('id'),
    'Não foi possível apagar o treino.',
  );
}

export async function addWeight(date: string, weightKg: number): Promise<void> {
  await run(
    supabase
      .from('medidas')
      .insert({ data: date, peso_kg: weightKg, fonte: 'balanca' })
      .select('id'),
    'Não foi possível salvar o peso.',
  );
}
