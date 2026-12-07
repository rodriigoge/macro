import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  ErrorBanner,
  IconButton,
  Screen,
} from '../../../src/design-system/components';
import { useColors } from '../../../src/design-system/theme';
import { fonts, radii, type } from '../../../src/design-system/tokens';
import {
  monthName,
  parseISODate,
  shortDate,
  toISODate,
  today,
} from '../../../src/shared/dates';
import { LegendItem } from '../../../src/features/diary/components';
import {
  useDiary,
  useDiaryQuery,
} from '../../../src/features/diary/DiaryProvider';
import {
  balanceClass,
  formatKcal,
} from '../../../src/features/diary/nutrition';
import * as repo from '../../../src/features/diary/repository';

const WEEK_HEAD = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export default function Calendar() {
  const colors = useColors();
  const { selectedDate, setSelectedDate } = useDiary();
  const sel = parseISODate(selectedDate);
  const [month, setMonth] = useState({
    y: sel.getFullYear(),
    m: sel.getMonth(),
  });
  const [picked, setPicked] = useState(selectedDate);

  const first = new Date(month.y, month.m, 1);
  const days = new Date(month.y, month.m + 1, 0).getDate();
  const from = toISODate(first);
  const to = toISODate(new Date(month.y, month.m, days));
  const { data, error } = useDiaryQuery(`month:${from}`, () =>
    repo.fetchSummaries(from, to),
  );
  const byDate = new Map((data ?? []).map((d) => [d.date, d] as const));
  const logged = (data ?? []).filter(
    (d) => d.meals > 0 || d.eaten.kcal > 0,
  ).length;

  const offset = (first.getDay() + 6) % 7;
  const now = today();
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) =>
      toISODate(new Date(month.y, month.m, i + 1)),
    ),
  ];
  while (cells.length % 7) cells.push(null);

  const fill = (date: string) => {
    const d = byDate.get(date);
    if (!d || (d.meals === 0 && d.eaten.kcal === 0)) return null;
    switch (balanceClass(d.balance)) {
      case 'veryHigh':
        return colors.dayVeryHigh;
      case 'high':
        return colors.dayHigh;
      case 'target':
        return colors.dayOnTarget;
      case 'light':
        return colors.surfaceMuted;
      default:
        return 'none';
    }
  };

  const move = (delta: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const pickedDay = byDate.get(picked);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text
            style={[type.small, { color: colors.inkSecondary, fontSize: 14 }]}
          >
            {logged} {logged === 1 ? 'dia registrado' : 'dias registrados'}
          </Text>
          <Text
            accessibilityRole="header"
            style={[type.screenTitle, { color: colors.ink }]}
          >
            {monthName(month.m)} {month.y}
          </Text>
        </View>
        <IconButton
          icon="back"
          label="Mês anterior"
          onPress={() => move(-1)}
          size={44}
        />
        <IconButton
          icon="chevronRight"
          label="Próximo mês"
          onPress={() => move(1)}
          size={44}
        />
      </View>

      {error && !data ? <ErrorBanner message={error} /> : null}

      <View
        style={{
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          borderRadius: radii.hero,
          padding: 14,
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row' }}>
          {WEEK_HEAD.map((w) => (
            <Text
              key={w}
              style={[
                type.caption,
                { flex: 1, textAlign: 'center', color: colors.inkSecondary },
              ]}
            >
              {w}
            </Text>
          ))}
        </View>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 6 }}>
            {cells.slice(row * 7, row * 7 + 7).map((date, i) => {
              if (!date)
                return <View key={`e${i}`} style={{ flex: 1, height: 44 }} />;
              const f = fill(date);
              const on = date === picked;
              const isToday = date === now;
              const n = parseISODate(date).getDate();
              return (
                <Pressable
                  key={date}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${n} de ${monthName(month.m).toLowerCase()}${f ? ', registrado' : ''}`}
                  onPress={() => setPicked(date)}
                  style={{
                    flex: 1,
                    height: 44,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: f && f !== 'none' ? f : 'transparent',
                    borderWidth: on
                      ? 2.5
                      : isToday
                        ? 2
                        : f === 'none'
                          ? 1.5
                          : 0,
                    borderStyle:
                      f === 'none' && !on && !isToday ? 'dashed' : 'solid',
                    borderColor:
                      on || isToday ? colors.ink : colors.inkSecondary,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: fonts.semibold,
                      fontSize: 15,
                      color:
                        f && f !== 'none' && f !== colors.surfaceMuted
                          ? colors.dayInk
                          : f
                            ? colors.ink
                            : colors.inkSecondary,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          rowGap: 10,
          justifyContent: 'space-between',
        }}
      >
        <LegendItem
          color={colors.dayOnTarget}
          label="Déficit no alvo (−300 a −600)"
        />
        <LegendItem
          color={colors.dayHigh}
          label="Déficit alto (−600 a −1.000)"
        />
        <LegendItem
          color={colors.dayVeryHigh}
          label="Abaixo de −1.000 (atenção)"
        />
        <LegendItem
          color={colors.surfaceMuted}
          label="Déficit pequeno ou superávit"
        />
        <LegendItem dashed label="Só refeições, sem gasto" />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${shortDate(picked)}`}
        onPress={() => {
          setSelectedDate(picked);
          router.navigate('/');
        }}
        style={({ pressed }) => ({
          backgroundColor: colors.meal.cafe,
          borderRadius: radii.card,
          padding: 18,
          gap: 10,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'baseline',
          }}
        >
          <Text style={[type.bodyStrong, { color: colors.ink }]}>
            {shortDate(picked)}
          </Text>
          <Text
            style={[
              type.smallStrong,
              { color: colors.ink, textDecorationLine: 'underline' },
            ]}
          >
            Abrir o dia
          </Text>
        </View>
        {pickedDay && (pickedDay.meals > 0 || pickedDay.eaten.kcal > 0) ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              [
                'Saldo',
                pickedDay.balance === null
                  ? 'sem gasto'
                  : formatKcal(pickedDay.balance, true),
              ],
              ['Consumido', formatKcal(pickedDay.eaten.kcal)],
              ['Proteína', `${Math.round(pickedDay.eaten.protein)} g`],
            ].map(([label, value]) => (
              <View key={label} style={{ flex: 1 }}>
                <Text style={[type.caption, { color: colors.inkOnTint }]}>
                  {label}
                </Text>
                <Text
                  style={{
                    fontFamily: fonts.display,
                    fontSize: 20,
                    color: colors.ink,
                  }}
                >
                  {value}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[type.small, { color: colors.inkOnTint }]}>
            Nada registrado neste dia.
          </Text>
        )}
      </Pressable>
    </Screen>
  );
}
