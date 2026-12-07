import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import {
  Button,
  ErrorBanner,
  IconButton,
  Note,
  Screen,
  SectionHeader,
} from '../../../src/design-system/components';
import { useColors } from '../../../src/design-system/theme';
import { type } from '../../../src/design-system/tokens';
import { addDays, longDate, today, weekStart } from '../../../src/shared/dates';
import {
  MealCard,
  MissingMeal,
  SummaryCard,
  WeekStrip,
} from '../../../src/features/diary/components';
import {
  useDiary,
  useDiaryQuery,
} from '../../../src/features/diary/DiaryProvider';
import {
  CARB_TARGETS,
  GOALS,
  MEAL_LABELS,
  MEAL_ORDER,
  PLAN_MEALS,
} from '../../../src/features/diary/goals';
import {
  carbCheck,
  estimatedBurn,
  formatKcal,
  itemFromFood,
  sumMacros,
} from '../../../src/features/diary/nutrition';
import * as repo from '../../../src/features/diary/repository';
import type { MealItem } from '../../../src/features/diary/types';

const SUPPLEMENT_TIME = 10 * 60 + 45;

export default function Today() {
  const colors = useColors();
  const { selectedDate: date, setSelectedDate, foods, changed } = useDiary();
  const [savingWhey, setSavingWhey] = useState(false);
  const [wheyError, setWheyError] = useState<string | null>(null);
  const start = weekStart(date);

  const { data, loading, error, reload } = useDiaryQuery(
    `day:${date}`,
    async () => {
      const [meals, week, activities] = await Promise.all([
        repo.fetchMeals(date, date),
        repo.fetchSummaries(start, addDays(start, 6)),
        repo.fetchActivities(date, date),
      ]);
      return { meals, week, activities };
    },
  );

  const meals = [...(data?.meals ?? [])].sort(
    (a, b) =>
      MEAL_ORDER.indexOf(a.type) - MEAL_ORDER.indexOf(b.type) ||
      (a.time ?? '').localeCompare(b.time ?? ''),
  );
  const summary = data?.week.find((d) => d.date === date);
  const logged = new Set(
    (data?.week ?? [])
      .filter((d) => d.meals > 0 || d.supplement)
      .map((d) => d.date),
  );
  const eaten = sumMacros(meals);
  const workoutKcal = (data?.activities ?? []).reduce(
    (a, x) => a + (x.kcal ?? 0),
    0,
  );
  const burned = summary?.burned ?? estimatedBurn(workoutKcal);
  const estimated = summary?.burned == null;
  const burnedLabel = estimated
    ? 'Gasto · estimativa'
    : summary?.complete
      ? 'Gasto · Zepp'
      : 'Gasto · parcial';

  const now = new Date();
  const isToday = date === today();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const hasSupplement = meals.some((m) => m.type === 'suplemento');
  const askWhey =
    isToday && minutesNow >= SUPPLEMENT_TIME && !hasSupplement && !!data;
  const missing =
    date <= today()
      ? PLAN_MEALS.filter((t) => !meals.some((m) => m.type === t))
      : [];

  const overCarbs = meals.filter((m) => carbCheck(m.type, m.carbs) === 'over');
  const balance = eaten.kcal - burned;
  const notes: string[] = [];
  if (!estimated && balance <= GOALS.bigDeficit && (summary?.complete ?? false))
    notes.push(
      `Saldo de ${formatKcal(balance)} kcal. Com DM1, déficit acima de 1.000 aumenta o risco de hipo e de perder massa magra.`,
    );
  if (overCarbs.length)
    notes.push(
      `${overCarbs
        .map(
          (m) =>
            `${MEAL_LABELS[m.type]} (${Math.round(m.carbs)} de ${CARB_TARGETS[m.type]} g)`,
        )
        .join(', ')} passou da meta de carbo.`,
    );
  if (summary?.complete && eaten.protein < GOALS.proteinMin)
    notes.push(
      `Proteína do dia: ${Math.round(eaten.protein)} g (mínimo ${GOALS.proteinMin} g).`,
    );

  const logWhey = async () => {
    setSavingWhey(true);
    setWheyError(null);
    try {
      const whey = foods.find((f) => f.name.startsWith('Whey'));
      const creatina = foods.find((f) => f.name.startsWith('Creatina'));
      const items: MealItem[] = [];
      if (whey)
        items.push(
          itemFromFood(
            whey,
            whey.measures[0] ?? { name: 'scoop', grams: 30 },
            1,
          ),
        );
      else
        items.push({
          name: 'Whey Max Titanium',
          portion: '1 scoop (30 g)',
          kcal: 120,
          carbs: 4,
          protein: 21,
          fat: 2,
          fiber: 0,
        });
      if (creatina)
        items.push(
          itemFromFood(
            creatina,
            creatina.measures[0] ?? { name: 'scoop', grams: 3 },
            1,
          ),
        );
      await repo.saveMeal({
        date,
        time: '10:45',
        type: 'suplemento',
        items,
        source: 'manual',
      });
      changed();
    } catch (e) {
      setWheyError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSavingWhey(false);
    }
  };

  return (
    <Screen refreshing={loading && !!data} onRefresh={reload}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text
            style={[type.small, { color: colors.inkSecondary, fontSize: 14 }]}
          >
            {longDate(date)}
          </Text>
          <Text
            accessibilityRole="header"
            style={[type.screenTitle, { color: colors.ink }]}
          >
            {isToday ? 'Hoje' : 'Seu dia'}
          </Text>
        </View>
        {!isToday ? (
          <IconButton
            icon="home"
            label="Voltar para hoje"
            onPress={() => setSelectedDate(today())}
          />
        ) : null}
        <IconButton
          icon="settings"
          label="Perfil e ajustes"
          onPress={() => router.push('/perfil')}
        />
      </View>

      <WeekStrip selected={date} logged={logged} onSelect={setSelectedDate} />

      {error && !data ? <ErrorBanner message={error} /> : null}

      <SummaryCard
        eaten={eaten}
        burned={burned}
        burnedLabel={burnedLabel}
        estimated={estimated}
        onPressBurned={() => router.navigate('/gasto')}
      />

      {askWhey ? (
        <Note color={colors.peach}>
          <Text style={[type.body, { color: colors.ink }]}>
            Já passou das 10h45. Tomou o whey e a creatina?
          </Text>
          {wheyError ? <ErrorBanner message={wheyError} /> : null}
          <Button
            label="Tomei: registrar"
            variant="peach"
            loading={savingWhey}
            onPress={() => void logWhey()}
          />
        </Note>
      ) : null}

      <View style={{ gap: 10 }}>
        <SectionHeader title="Refeições" hint="carbo × meta da nutri" />
        {meals.map((m) => (
          <MealCard
            key={m.id}
            meal={m}
            onPress={() =>
              router.push({
                pathname: '/registrar',
                params: { id: String(m.id) },
              })
            }
          />
        ))}
        {missing.map((t) => (
          <MissingMeal
            key={t}
            type={t}
            onPress={() =>
              router.push({
                pathname: '/registrar',
                params: { tipo: t, data: date },
              })
            }
          />
        ))}
      </View>

      {notes.length ? (
        <Note>
          {notes.map((n) => (
            <Text
              key={n}
              style={[type.body, { color: colors.ink, fontSize: 14 }]}
            >
              {n}
            </Text>
          ))}
        </Note>
      ) : null}
    </Screen>
  );
}
