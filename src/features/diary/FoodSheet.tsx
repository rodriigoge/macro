import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BigNumber, Button, Sheet } from '../../design-system/components';
import { Icon } from '../../design-system/Icon';
import { useColors } from '../../design-system/theme';
import { fonts, radii, type } from '../../design-system/tokens';
import { GROUP_LABELS, PLAN_SUBSTITUTIONS } from './goals';
import {
  formatGrams,
  formatQty,
  gramsOf,
  itemFromFood,
  measuresOf,
  qtyStep,
} from './nutrition';
import type { Food, MealItem, Measure } from './types';

const SHORTCUTS = [0.5, 1, 1.5, 2, 3, 4];
const GRAM_SHORTCUTS = [50, 80, 100, 120, 150, 200];

/**
 * Pick a measure and a quantity, with the result computed live:
 * "4 × col sopa cheia (25 g) = 100 g → 128 kcal".
 */
export function FoodSheet({
  food,
  initial,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  food: Food | null;
  initial?: { measure: Measure; qty: number };
  confirmLabel: string;
  onConfirm: (item: MealItem) => void;
  onClose: () => void;
}) {
  return (
    <Sheet visible={!!food} onClose={onClose} title={food?.name ?? ''}>
      {food ? (
        <FoodPicker
          key={food.id}
          food={food}
          initial={initial}
          confirmLabel={confirmLabel}
          onConfirm={onConfirm}
        />
      ) : null}
    </Sheet>
  );
}

function FoodPicker({
  food,
  initial,
  confirmLabel,
  onConfirm,
}: {
  food: Food;
  initial?: { measure: Measure; qty: number };
  confirmLabel: string;
  onConfirm: (item: MealItem) => void;
}) {
  const colors = useColors();
  const measures = measuresOf(food);
  const [measure, setMeasure] = useState<Measure>(
    initial?.measure ?? measures[0],
  );
  const [qty, setQty] = useState(initial?.qty ?? 1);
  const isGrams = measure.grams === 1;
  const step = qtyStep(measure);
  const grams = gramsOf(qty, measure);
  const item = itemFromFood(food, measure, qty);
  const sub = food.planGroup ? PLAN_SUBSTITUTIONS[food.planGroup] : null;

  const pickMeasure = (m: Measure) => {
    setMeasure(m);
    setQty(m.grams === 1 ? 100 : 1);
  };

  const card = isGrams
    ? `${Math.round(grams)} g`
    : `${formatQty(qty)} × ${measure.name} (${formatGrams(measure.grams)} g) = ${formatGrams(grams)} g`;

  return (
    <View style={{ gap: 18 }}>
      <Text
        style={[type.small, { color: colors.inkSecondary, marginTop: -10 }]}
      >
        {GROUP_LABELS[food.group]}
        {food.planGroup ? ` · Grupo ${food.planGroup} do plano` : ''}
        {food.source === 'estimativa' ? ' · estimativa' : ''}
      </Text>

      <View
        style={{
          backgroundColor: colors.meal.cafe,
          borderRadius: radii.hero,
          padding: 20,
          gap: 14,
        }}
      >
        <Text style={[type.small, { color: colors.inkOnTint }]}>{card}</Text>
        <BigNumber value={String(item.kcal)} unit="kcal" size={48} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(
            [
              ['Carbo', item.carbs],
              ['Proteína', item.protein],
              ['Gordura', item.fat],
              ['Fibra', item.fiber],
            ] as const
          ).map(([label, v]) => (
            <View
              key={label}
              style={{
                flex: 1,
                backgroundColor: colors.canvas,
                borderRadius: 14,
                padding: 10,
                gap: 2,
              }}
            >
              <Text style={[type.caption, { color: colors.inkSecondary }]}>
                {label}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 16,
                  color: colors.ink,
                }}
              >
                {formatGrams(v)} g
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[type.label, { color: colors.ink }]}>Medida</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {measures.map((m) => {
            const on = m.name === measure.name && m.grams === measure.grams;
            return (
              <Pressable
                key={`${m.name}-${m.grams}`}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => pickMeasure(m)}
                style={{
                  width: '48.5%',
                  minHeight: 56,
                  borderRadius: 18,
                  paddingHorizontal: 14,
                  justifyContent: 'center',
                  gap: 2,
                  backgroundColor: on ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: on ? colors.primary : colors.surfaceBorder,
                }}
              >
                <Text
                  style={[
                    type.label,
                    { color: on ? colors.onPrimary : colors.ink },
                  ]}
                >
                  {m.grams === 1 ? 'gramas' : m.name}
                </Text>
                <Text
                  style={[
                    type.caption,
                    { color: on ? colors.onPrimary : colors.inkSecondary },
                  ]}
                >
                  {m.grams === 1 ? 'peso livre' : `${formatGrams(m.grams)} g`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={[type.label, { color: colors.ink }]}>Quantidade</Text>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.surfaceBorder,
            borderRadius: 22,
            padding: 6,
          }}
        >
          <StepButton
            label="Diminuir quantidade"
            icon="minus"
            onPress={() => setQty((q) => Math.max(step, q - step))}
          />
          <Text
            accessibilityLabel={`Quantidade: ${isGrams ? `${qty} gramas` : formatQty(qty)}`}
            style={{
              fontFamily: fonts.display,
              fontSize: 28,
              color: colors.ink,
            }}
          >
            {isGrams ? `${Math.round(qty)} g` : formatQty(qty)}
          </Text>
          <StepButton
            label="Aumentar quantidade"
            icon="plus"
            onPress={() => setQty((q) => q + step)}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(isGrams ? GRAM_SHORTCUTS : SHORTCUTS).map((v) => {
            const on = v === qty;
            return (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={isGrams ? `${v} gramas` : formatQty(v)}
                onPress={() => setQty(v)}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.peach : colors.surface,
                  borderWidth: 1,
                  borderColor: on ? colors.peach : colors.surfaceBorder,
                }}
              >
                <Text
                  style={[
                    type.label,
                    { color: on ? colors.peachInk : colors.ink },
                  ]}
                >
                  {isGrams ? v : formatQty(v)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {sub ? (
        <Text
          style={[
            type.small,
            {
              color: colors.inkOnTint,
              backgroundColor: colors.surface,
              borderRadius: 18,
              padding: 14,
              overflow: 'hidden',
            },
          ]}
        >
          Substitui no plano: {sub}
        </Text>
      ) : null}

      <Button label={confirmLabel} onPress={() => onConfirm(item)} />
    </View>
  );
}

function StepButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'plus' | 'minus';
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 52,
        height: 52,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceMuted,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={22} color={colors.ink} strokeWidth={2.4} />
    </Pressable>
  );
}
