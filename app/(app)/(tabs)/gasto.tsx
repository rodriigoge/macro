import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  BigNumber,
  Button,
  ErrorBanner,
  IconButton,
  Screen,
  SectionHeader,
  TextField,
} from '../../../src/design-system/components';
import { Icon } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { radii, type } from '../../../src/design-system/tokens';
import { longDate, today, weekdayOf } from '../../../src/shared/dates';
import {
  useDiary,
  useDiaryQuery,
} from '../../../src/features/diary/DiaryProvider';
import {
  ACTIVITY_LABELS,
  ACTIVITY_PRESETS,
  BMR,
  WEEK_PLAN,
} from '../../../src/features/diary/goals';
import {
  estimatedBurn,
  formatKcal,
  totalFromActive,
} from '../../../src/features/diary/nutrition';
import * as repo from '../../../src/features/diary/repository';
import type { Activity } from '../../../src/features/diary/types';

const parseNum = (s: string): number | null => {
  const t = s.replace(/\./g, '').replace(',', '.').trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

export default function Burn() {
  const colors = useColors();
  const { selectedDate: date, changed } = useDiary();
  const { data, error, loading, reload } = useDiaryQuery(
    `burn:${date}`,
    async () => {
      const [exp, activities] = await Promise.all([
        repo.fetchExpenditure(date),
        repo.fetchActivities(date, date),
      ]);
      return { exp, activities };
    },
  );

  const [total, setTotal] = useState('');
  const [active, setActive] = useState('');
  const [steps, setSteps] = useState('');
  const [complete, setComplete] = useState(date < today());
  const [busy, setBusy] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const exp = data?.exp ?? null;
  const activities = data?.activities ?? [];
  // Refill the form when the day or its saved values change.
  const source = `${date}|${JSON.stringify(exp)}`;
  const [filledFrom, setFilledFrom] = useState<string | null>(null);
  if (filledFrom !== source) {
    setFilledFrom(source);
    setTotal(exp ? String(Math.round(exp.total)) : '');
    setActive(exp?.active != null ? String(Math.round(exp.active)) : '');
    setSteps(exp?.steps != null ? String(exp.steps) : '');
    setComplete(exp ? exp.complete : date < today());
  }

  const workoutKcal = activities.reduce((a, x) => a + (x.kcal ?? 0), 0);
  const shown = exp?.total ?? estimatedBurn(workoutKcal);
  const plan = WEEK_PLAN[weekdayOf(date)];

  const save = async () => {
    const t = parseNum(total);
    const a = parseNum(active);
    const s = parseNum(steps);
    if ([t, a, s].some((v) => Number.isNaN(v)))
      return setFormError('Use só números nos campos.');
    if (t === null && a === null)
      return setFormError('Informe as calorias totais ou as ativas do Zepp.');
    const now = new Date();
    const hours =
      complete || date < today() ? 24 : now.getHours() + now.getMinutes() / 60;
    const finalTotal = t ?? totalFromActive(a ?? 0, hours);
    setBusy('save');
    setFormError(null);
    try {
      await repo.saveExpenditure({
        date,
        total: Math.round(finalTotal),
        active: a,
        rest: t !== null && a !== null ? Math.max(0, Math.round(t - a)) : null,
        steps: s === null ? null : Math.round(s),
        source: 'zepp',
        complete,
      });
      changed();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setBusy(null);
    }
  };

  const addPreset = async (p: (typeof ACTIVITY_PRESETS)[number]) => {
    setBusy(p.label);
    try {
      await repo.addActivity({
        date,
        type: p.type,
        minutes: p.minutes,
        km: p.km,
        kcal: p.kcal,
        source: 'estimativa',
      });
      changed();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setBusy(null);
    }
  };

  const removeActivity = (a: Activity) =>
    Alert.alert('Apagar treino?', ACTIVITY_LABELS[a.type], [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await repo.deleteActivity(a.id);
            changed();
          } catch (e) {
            setFormError(
              e instanceof Error ? e.message : 'Não foi possível apagar.',
            );
          }
        },
      },
    ]);

  return (
    <Screen refreshing={loading && !!data} onRefresh={reload}>
      <View>
        <Text
          style={[type.small, { color: colors.inkSecondary, fontSize: 14 }]}
        >
          {longDate(date)}
        </Text>
        <Text
          accessibilityRole="header"
          style={[type.screenTitle, { color: colors.ink }]}
        >
          Gasto do dia
        </Text>
      </View>

      {error && !data ? <ErrorBanner message={error} /> : null}

      <View
        style={{
          backgroundColor: colors.meal.jantar,
          borderRadius: radii.hero,
          padding: 22,
          gap: 12,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <View
            style={{
              backgroundColor: colors.canvas,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Text style={[type.captionStrong, { color: colors.ink }]}>
              {exp
                ? exp.source === 'zepp'
                  ? 'Zepp · Amazfit Active 2'
                  : 'Informado'
                : 'Estimativa'}
            </Text>
          </View>
          <Text style={[type.caption, { color: colors.inkOnTint }]}>
            {exp
              ? exp.complete
                ? 'dia completo'
                : 'parcial'
              : 'sem dados do relógio'}
          </Text>
        </View>
        <BigNumber value={formatKcal(shown)} unit="kcal gastas" size={46} />
        <Text style={[type.small, { color: colors.inkOnTint }]}>
          {exp
            ? 'O total do relógio já inclui os treinos: eles ficam só como histórico.'
            : `Sem o Zepp: TMB (${formatKcal(BMR)}) × 1,3 + treinos. O saldo muda quando os dados chegam.`}
        </Text>
      </View>

      <View style={{ gap: 12 }}>
        <SectionHeader title="Dados do Zepp" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Calorias totais"
              value={total}
              onChangeText={setTotal}
              keyboardType="number-pad"
              placeholder="ex.: 2860"
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="Calorias ativas"
              value={active}
              onChangeText={setActive}
              keyboardType="number-pad"
              placeholder="opcional"
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <TextField
              label="Passos"
              value={steps}
              onChangeText={setSteps}
              keyboardType="number-pad"
              placeholder="meta 7–9 mil"
            />
          </View>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: complete }}
            accessibilityLabel="Dia completo"
            onPress={() => setComplete((c) => !c)}
            style={{
              flex: 1,
              minHeight: 50,
              borderRadius: 14,
              paddingHorizontal: 14,
              justifyContent: 'center',
              backgroundColor: complete ? colors.primary : colors.surface,
              borderWidth: 1,
              borderStyle: complete ? 'solid' : 'dashed',
              borderColor: complete ? colors.primary : colors.dashed,
            }}
          >
            <Text
              style={[
                type.caption,
                { color: complete ? colors.onPrimary : colors.inkSecondary },
              ]}
            >
              Situação do dia
            </Text>
            <Text
              style={[
                type.bodyStrong,
                { color: complete ? colors.onPrimary : colors.ink },
              ]}
            >
              {complete ? 'Dia completo' : 'Parcial'}
            </Text>
          </Pressable>
        </View>
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          Só calorias ativas? O app soma a TMB proporcional às horas do dia.
        </Text>
        {formError ? <ErrorBanner message={formError} /> : null}
        <Button
          label={exp ? 'Atualizar gasto' : 'Salvar gasto'}
          loading={busy === 'save'}
          onPress={() => void save()}
        />
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader
          title="Treinos"
          hint={
            plan
              ? `${['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][weekdayOf(date)]} = ${ACTIVITY_LABELS[plan].toLowerCase()}`
              : 'dia de descanso'
          }
        />
        {activities.map((a) => (
          <View
            key={a.id}
            style={{
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.surfaceBorder,
              borderRadius: radii.card,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: colors.meal.lanche_tarde,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="flame" size={20} color={colors.ink} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[type.itemTitle, { color: colors.ink }]}>
                {ACTIVITY_LABELS[a.type]}
              </Text>
              <Text style={[type.small, { color: colors.inkSecondary }]}>
                {[
                  a.minutes ? `${a.minutes} min` : null,
                  a.km ? `${String(a.km).replace('.', ',')} km` : null,
                  a.source === 'zepp'
                    ? 'Zepp'
                    : a.source === 'estimativa'
                      ? 'estimativa'
                      : a.source,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <Text style={[type.bodyStrong, { color: colors.ink }]}>
              {a.kcal != null ? `${Math.round(a.kcal)} kcal` : '—'}
            </Text>
            <IconButton
              icon="trash"
              label={`Apagar ${ACTIVITY_LABELS[a.type]}`}
              variant="muted"
              size={40}
              onPress={() => removeActivity(a)}
            />
          </View>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ACTIVITY_PRESETS.map((p) => (
            <Button
              key={p.label}
              label={`+ ${p.label}`}
              variant="outline"
              loading={busy === p.label}
              onPress={() => void addPreset(p)}
              style={{ minHeight: 44, paddingHorizontal: 14 }}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}
