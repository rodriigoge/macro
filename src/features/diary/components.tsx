import { Pressable, Text, View } from 'react-native';
import { Bar, BigNumber, Ring } from '../../design-system/components';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, space, type } from '../../design-system/tokens';
import {
  addDays,
  parseISODate,
  today,
  WEEKDAYS_SHORT,
  weekStart,
} from '../../shared/dates';
import { CARB_DAY, CARB_TARGETS, GOALS, MEAL_LABELS } from './goals';
import {
  BALANCE_LABELS,
  balanceClass,
  carbCheck,
  formatGrams,
  formatKcal,
  intakeTarget,
} from './nutrition';
import type { Macros, Meal, MealType } from './types';

/* Week strip: 7 days of the selected week, a dot on days with meals. */

export function WeekStrip({
  selected,
  logged,
  onSelect,
}: {
  selected: string;
  logged: Set<string>;
  onSelect: (date: string) => void;
}) {
  const colors = useColors();
  const start = weekStart(selected);
  const now = today();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const date = addDays(start, i);
        const d = parseISODate(date);
        const on = date === selected;
        const isToday = date === now;
        const has = logged.has(date);
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()}${has ? ', registrado' : ''}${isToday ? ', hoje' : ''}`}
            onPress={() => onSelect(date)}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 2,
              paddingTop: 10,
              paddingBottom: 8,
              borderRadius: 18,
              backgroundColor: on ? colors.peach : 'transparent',
              borderWidth: isToday && !on ? 1.5 : 0,
              borderColor: colors.surfaceBorder,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.displayMedium,
                fontSize: 19,
                lineHeight: 24,
                color: on ? colors.peachInk : colors.ink,
              }}
            >
              {d.getDate()}
            </Text>
            <Text
              style={[
                type.caption,
                {
                  color: on ? colors.peachInkSecondary : colors.inkSecondary,
                  textTransform: 'lowercase',
                },
              ]}
            >
              {WEEKDAYS_SHORT[d.getDay()]}
            </Text>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                marginTop: 2,
                backgroundColor: has
                  ? on
                    ? colors.peachInk
                    : colors.good
                  : 'transparent',
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

/* Summary card: balance, ring and macros against the goals. */

export function SummaryCard({
  eaten,
  burned,
  burnedLabel,
  estimated,
  onPressBurned,
}: {
  eaten: Macros;
  burned: number;
  burnedLabel: string;
  estimated: boolean;
  onPressBurned: () => void;
}) {
  const colors = useColors();
  const balance = eaten.kcal - burned;
  const cls = balanceClass(balance);
  const [low, high] = intakeTarget(burned);
  const ratio = burned > 0 ? eaten.kcal / burned : 0;
  const macros = [
    { label: 'Proteína', v: eaten.protein, goal: GOALS.protein },
    { label: 'Carbo', v: eaten.carbs, goal: CARB_DAY },
    { label: 'Gordura', v: eaten.fat, goal: GOALS.fat },
    { label: 'Fibra', v: eaten.fiber, goal: GOALS.fiber },
  ];
  const ink = colors.peachInk;
  const ink2 = colors.peachInkSecondary;
  return (
    <View
      style={{
        backgroundColor: colors.peach,
        borderRadius: radii.hero,
        padding: 22,
        gap: 18,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <Text style={[type.bodyStrong, { color: ink }]}>Resumo</Text>
        <Pressable
          accessibilityRole="button"
          onPress={onPressBurned}
          hitSlop={10}
        >
          <Text
            style={[
              type.smallStrong,
              { color: ink, textDecorationLine: 'underline' },
            ]}
          >
            Gasto
          </Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[type.small, { color: ink2 }]}>
            {estimated ? 'Saldo do dia (estimado)' : 'Saldo do dia'}
          </Text>
          <BigNumber
            value={formatKcal(balance, true)}
            unit="kcal"
            color={ink}
          />
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: colors.peachSoft,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 5,
            }}
          >
            <Text style={[type.captionStrong, { color: ink }]}>
              {BALANCE_LABELS[cls]}
            </Text>
          </View>
        </View>
        <Ring progress={ratio} color={ink} track={colors.peachSoft}>
          <Text style={{ fontFamily: fonts.display, fontSize: 22, color: ink }}>
            {Math.round(ratio * 100)}%
          </Text>
          <Text style={[type.caption, { color: ink2, fontSize: 11 }]}>
            do gasto
          </Text>
        </Ring>
      </View>
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          backgroundColor: colors.peachSoft,
          borderRadius: 18,
          padding: 12,
        }}
      >
        {[
          ['Consumido', formatKcal(eaten.kcal)],
          [burnedLabel, formatKcal(burned)],
          ['Alvo', `${formatKcal(low)}–${formatKcal(high)}`],
        ].map(([label, value]) => (
          <View key={label} style={{ flex: 1, gap: 2 }}>
            <Text style={[type.caption, { color: ink2 }]} numberOfLines={1}>
              {label}
            </Text>
            <Text
              style={{ fontFamily: fonts.bold, fontSize: 16, color: ink }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {value}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {macros.map((m) => (
          <View key={m.label} style={{ flex: 1, gap: 6 }}>
            <Text style={[type.captionStrong, { color: ink }]}>{m.label}</Text>
            <Bar progress={m.v / m.goal} color={ink} track={colors.peachSoft} />
            <Text style={[type.caption, { color: ink2 }]}>
              {Math.round(m.v)}/{m.goal} g
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/* Meal cards */

export function MealCard({
  meal,
  onPress,
}: {
  meal: Meal;
  onPress: () => void;
}) {
  const colors = useColors();
  const target = CARB_TARGETS[meal.type];
  const check = carbCheck(meal.type, meal.carbs);
  const hour = meal.time ? `${Number(meal.time.slice(0, 2))}h` : '—';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${MEAL_LABELS[meal.type]}, ${Math.round(meal.kcal)} quilocalorias`}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: colors.meal[meal.type],
        borderRadius: radii.card,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: colors.canvas,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{ fontFamily: fonts.display, fontSize: 15, color: colors.ink }}
        >
          {hour}
        </Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={[type.itemTitle, { color: colors.ink }]}>
          {MEAL_LABELS[meal.type]}
        </Text>
        <Text
          numberOfLines={1}
          style={[type.small, { color: colors.inkOnTint }]}
        >
          {meal.description}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text
          style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.ink }}
        >
          {Math.round(meal.kcal)}
          <Text style={{ fontFamily: fonts.medium, fontSize: 12 }}> kcal</Text>
        </Text>
        <Text
          style={[
            type.captionStrong,
            { color: check === 'over' ? colors.warn : colors.good },
          ]}
        >
          {target
            ? `${formatGrams(Math.round(meal.carbs))}/${target} g C`
            : `${formatGrams(Math.round(meal.protein))} g P`}
        </Text>
      </View>
    </Pressable>
  );
}

export function MissingMeal({
  type: mealType,
  onPress,
}: {
  type: MealType;
  onPress: () => void;
}) {
  const colors = useColors();
  const target = CARB_TARGETS[mealType];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Registrar ${MEAL_LABELS[mealType]}`}
      onPress={onPress}
      style={({ pressed }) => ({
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.dashed,
        borderRadius: radii.card,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="plus" size={20} color={colors.ink} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[type.itemTitle, { color: colors.ink }]}>
          {MEAL_LABELS[mealType]}
        </Text>
        <Text style={[type.small, { color: colors.inkSecondary }]}>
          Não registrado{target ? ` · meta ~${target} g de carbo` : ''}
        </Text>
      </View>
    </Pressable>
  );
}

/** Legend row for calendar colors. */
export function LegendItem({
  color,
  label,
  dashed,
}: {
  color?: string;
  label: string;
  dashed?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        width: '48%',
      }}
    >
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 5,
          backgroundColor: color ?? 'transparent',
          borderWidth: dashed ? 1.5 : 0,
          borderStyle: dashed ? 'dashed' : 'solid',
          borderColor: colors.inkSecondary,
        }}
      />
      <Text style={[type.caption, { color: colors.inkOnTint, flex: 1 }]}>
        {label}
      </Text>
    </View>
  );
}
