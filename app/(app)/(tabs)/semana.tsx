import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import {
  BigNumber,
  Button,
  Card,
  ErrorBanner,
  Screen,
  SectionHeader,
  Sheet,
  TextField,
} from '../../../src/design-system/components';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, type } from '../../../src/design-system/tokens';
import {
  addDays,
  dayMonth,
  parseISODate,
  today,
  WEEKDAYS_SHORT,
} from '../../../src/shared/dates';
import {
  useDiary,
  useDiaryQuery,
} from '../../../src/features/diary/DiaryProvider';
import {
  ACTIVITY_LABELS,
  GOALS,
  WEEK_PLAN,
} from '../../../src/features/diary/goals';
import { formatKcal, weekStats } from '../../../src/features/diary/nutrition';
import * as repo from '../../../src/features/diary/repository';

const SHORT_ACTIVITY = {
  musculacao: 'Musc',
  corrida: 'Corrida',
  pilates: 'Pilates',
  caminhada: 'Caminh.',
  outro: 'Outro',
} as const;

export default function Week() {
  const colors = useColors();
  const { selectedDate, changed } = useDiary();
  const end = selectedDate;
  const start = addDays(end, -6);
  const [weightSheet, setWeightSheet] = useState(false);

  const { data, error, loading, reload } = useDiaryQuery(
    `week:${end}`,
    async () => {
      const [days, activities, weights] = await Promise.all([
        repo.fetchSummaries(start, end),
        repo.fetchActivities(start, end),
        repo.fetchMeasurements(12),
      ]);
      return { days, activities, weights };
    },
  );

  const days = data?.days ?? [];
  const stats = weekStats(days);
  const window = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const byDate = new Map(days.map((d) => [d.date, d] as const));
  const maxAbs = Math.max(600, ...days.map((d) => Math.abs(d.balance ?? 0)));

  const weights = [...(data?.weights ?? [])].reverse().slice(-6);
  const last = data?.weights[0];

  return (
    <Screen refreshing={loading && !!data} onRefresh={reload}>
      <View>
        <Text
          style={[type.small, { color: colors.inkSecondary, fontSize: 14 }]}
        >
          {dayMonth(start)} – {dayMonth(end)} · {stats.days} de 7 dias
          registrados
        </Text>
        <Text
          accessibilityRole="header"
          style={[type.screenTitle, { color: colors.ink }]}
        >
          Semana
        </Text>
      </View>

      {error && !data ? <ErrorBanner message={error} /> : null}

      <View
        style={{
          backgroundColor: colors.meal.lanche_manha,
          borderRadius: radii.hero,
          padding: 22,
          gap: 14,
        }}
      >
        <Text style={[type.small, { color: colors.inkOnTint }]}>
          Saldo médio por dia
        </Text>
        <BigNumber
          value={
            stats.avgBalance === null ? '—' : formatKcal(stats.avgBalance, true)
          }
          unit="kcal"
          style={{ marginTop: -8 }}
        />
        <View
          accessibilityRole="image"
          accessibilityLabel={`Saldo de cada dia: ${window
            .map(
              (d) =>
                `${dayMonth(d)} ${byDate.get(d)?.balance != null ? formatKcal(byDate.get(d)!.balance!) : 'sem gasto'}`,
            )
            .join(', ')}`}
          style={{
            flexDirection: 'row',
            gap: 8,
            alignItems: 'flex-end',
            height: 120,
          }}
        >
          {window.map((d) => {
            const b = byDate.get(d)?.balance ?? null;
            const h =
              b === null
                ? 4
                : Math.max(4, Math.round((Math.abs(b) / maxAbs) * 72));
            const color =
              b === null
                ? colors.surfaceMuted
                : b <= GOALS.bigDeficit
                  ? colors.warn
                  : b <= -600
                    ? colors.good
                    : colors.ink;
            return (
              <View
                key={d}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 6,
                  justifyContent: 'flex-end',
                  height: '100%',
                }}
              >
                <Text
                  style={[
                    type.captionStrong,
                    { fontSize: 11, color: colors.ink },
                  ]}
                >
                  {b === null
                    ? ''
                    : (b / 1000).toFixed(1).replace('.', ',').replace('-', '−')}
                </Text>
                <View
                  style={{
                    width: '100%',
                    maxWidth: 28,
                    height: h,
                    borderRadius: 8,
                    backgroundColor: color,
                  }}
                />
                <Text
                  style={[
                    type.caption,
                    { color: colors.inkOnTint, textTransform: 'lowercase' },
                  ]}
                >
                  {WEEKDAYS_SHORT[parseISODate(d).getDay()]}
                </Text>
              </View>
            );
          })}
        </View>
        {stats.bigDeficitDays.length ? (
          <Text style={[type.small, { color: colors.inkOnTint }]}>
            {stats.bigDeficitDays.length === 1
              ? '1 dia'
              : `${stats.bigDeficitDays.length} dias`}{' '}
            abaixo de −1.000 ({stats.bigDeficitDays.map(dayMonth).join(', ')}).
            Com DM1, déficit grande aumenta o risco de hipo e de perder massa
            magra.
          </Text>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 6 }}>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            Consumo médio
          </Text>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 24,
              color: colors.ink,
            }}
          >
            {stats.avgEaten === null ? '—' : formatKcal(stats.avgEaten)}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            gasto médio{' '}
            {stats.avgBurned === null ? '—' : formatKcal(stats.avgBurned)}
          </Text>
        </Card>
        <Card style={{ flex: 1, gap: 6 }}>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            Proteína média
          </Text>
          <Text
            style={{
              fontFamily: fonts.display,
              fontSize: 24,
              color: colors.ink,
            }}
          >
            {stats.avgProtein === null ? '—' : `${stats.avgProtein} g`}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary }]}>
            meta ≥ {GOALS.proteinMin} · ideal {GOALS.protein}+
          </Text>
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Treinos" />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {window.map((d) => {
            const plan = WEEK_PLAN[parseISODate(d).getDay()];
            const done = (data?.activities ?? []).filter(
              (a) => a.date === d && a.type !== 'outro',
            );
            const kcal = done.reduce((s, a) => s + (a.kcal ?? 0), 0);
            const label = done[0]
              ? SHORT_ACTIVITY[done[0].type]
              : plan
                ? SHORT_ACTIVITY[plan]
                : '·';
            return (
              <View
                key={d}
                accessibilityLabel={`${dayMonth(d)}: ${done[0] ? `${ACTIVITY_LABELS[done[0].type]} feito` : plan ? `${ACTIVITY_LABELS[plan]} previsto` : 'descanso'}`}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 2,
                  paddingVertical: 8,
                  borderRadius: 14,
                  backgroundColor: done.length
                    ? colors.meal.lanche_tarde
                    : colors.surface,
                  borderWidth: done.length ? 0 : 1,
                  borderColor: colors.surfaceBorder,
                }}
              >
                <Text
                  style={[
                    type.caption,
                    { color: colors.inkOnTint, textTransform: 'lowercase' },
                  ]}
                >
                  {WEEKDAYS_SHORT[parseISODate(d).getDay()]}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[type.captionStrong, { color: colors.ink }]}
                >
                  {label}
                </Text>
                <Text
                  style={[
                    type.caption,
                    { fontSize: 11, color: colors.inkSecondary },
                  ]}
                >
                  {done.length
                    ? `${Math.round(kcal)}`
                    : d <= today() && plan
                      ? '—'
                      : ''}
                </Text>
              </View>
            );
          })}
        </View>
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          Seg/qua/sex musculação · ter pilates · sáb ou dom corrida. Lance os
          treinos em Gasto.
        </Text>
      </View>

      <Card style={{ gap: 12 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={[type.section, { color: colors.ink, fontSize: 16 }]}>
            Peso
          </Text>
          <Button
            label="Registrar peso"
            onPress={() => setWeightSheet(true)}
            style={{ minHeight: 40, paddingHorizontal: 14 }}
          />
        </View>
        {last?.weightKg != null ? (
          <BigNumber
            value={String(last.weightKg).replace('.', ',')}
            unit={`kg em ${dayMonth(last.date)}`}
            size={30}
          />
        ) : (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            Nenhuma pesagem ainda.
          </Text>
        )}
        {weights.length >= 2 ? (
          <WeightChart weights={weights.map((w) => w.weightKg ?? 0)} />
        ) : null}
        {weights.length >= 2 ? (
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            {weights.map((w) => (
              <Text
                key={w.id}
                style={[type.caption, { color: colors.inkSecondary }]}
              >
                {dayMonth(w.date)}
              </Text>
            ))}
          </View>
        ) : null}
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          O peso oscila 1–2 kg por água e glicogênio: olhe a tendência de 2–4
          semanas.
        </Text>
      </Card>

      <WeightSheet
        visible={weightSheet}
        onClose={() => setWeightSheet(false)}
        onSave={async (kg) => {
          await repo.addWeight(today(), kg);
          changed();
          setWeightSheet(false);
        }}
      />
    </Screen>
  );
}

function WeightChart({ weights }: { weights: number[] }) {
  const colors = useColors();
  const [w, h, pad] = [310, 90, 10];
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  const span = Math.max(1, max - min);
  const pts = weights.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (weights.length - 1),
    pad + ((max - v) / span) * (h - 2 * pad),
  ]);
  return (
    <Svg
      width="100%"
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      accessibilityLabel={`Peso: ${weights.join(', ')} kg`}
    >
      <Polyline
        points={pts.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke={colors.ink}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {pts.map(([x, y], i) => (
        <Circle
          key={i}
          cx={x}
          cy={y}
          r={4.5}
          fill={i === pts.length - 1 ? colors.peach : colors.ink}
          stroke={colors.ink}
          strokeWidth={i === pts.length - 1 ? 2 : 0}
        />
      ))}
    </Svg>
  );
}

function WeightSheet({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (kg: number) => Promise<void>;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Sheet visible={visible} onClose={onClose} title="Peso de hoje">
      <TextField
        label="Peso (kg)"
        value={text}
        onChangeText={setText}
        keyboardType="decimal-pad"
        placeholder="ex.: 96,4"
        error={error}
        autoFocus
      />
      <Button
        label="Salvar"
        loading={busy}
        onPress={async () => {
          const kg = Number(text.replace(',', '.'));
          if (!(kg > 30 && kg < 250))
            return setError('Confira o peso (em kg).');
          setBusy(true);
          setError(null);
          try {
            await onSave(Math.round(kg * 10) / 10);
            setText('');
          } catch (e) {
            setError(
              e instanceof Error ? e.message : 'Não foi possível salvar.',
            );
          } finally {
            setBusy(false);
          }
        }}
      />
    </Sheet>
  );
}
