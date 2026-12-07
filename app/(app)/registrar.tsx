import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Button,
  Chip,
  ErrorBanner,
  IconButton,
  QtyStepper,
  Screen,
  ScreenHeader,
  Sheet,
  Tabs,
  TextField,
} from '../../src/design-system/components';
import { Icon } from '../../src/design-system/Icon';
import { useColors } from '../../src/design-system/theme';
import { fonts, radii, space, type } from '../../src/design-system/tokens';
import { shortDate, today } from '../../src/shared/dates';
import { useDiary } from '../../src/features/diary/DiaryProvider';
import { FoodSheet } from '../../src/features/diary/FoodSheet';
import {
  CARB_TARGETS,
  GROUP_LABELS,
  MEAL_ORDER,
  MEAL_SHORT,
} from '../../src/features/diary/goals';
import { NewFoodSheet } from '../../src/features/diary/NewFoodSheet';
import {
  carbCheck,
  defaultMeasure,
  formatGrams,
  formatQty,
  itemFromFood,
  mealTypeForTime,
  qtyStep,
  sumMacros,
  withQty,
} from '../../src/features/diary/nutrition';
import * as repo from '../../src/features/diary/repository';
import type {
  Food,
  FoodGroup,
  MealItem,
  MealType,
  Measure,
} from '../../src/features/diary/types';

const TYPES = MEAL_ORDER;
const DEFAULT_TIME: Record<MealType, string> = {
  cafe: '07:00',
  lanche_manha: '09:30',
  suplemento: '10:45',
  almoco: '12:30',
  lanche_tarde: '16:00',
  jantar: '20:00',
  ceia: '22:00',
  extra: '15:00',
};

type Tab = 'rec' | 'fav' | 'all';

const pad = (n: number) => String(n).padStart(2, '0');
const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Register() {
  const params = useLocalSearchParams<{
    id?: string;
    tipo?: string;
    data?: string;
  }>();
  const editingId = params.id ? Number(params.id) : undefined;
  const colors = useColors();
  const diary = useDiary();
  const { foods, foodById, favorites, recentFoodIds, changed } = diary;

  const now = new Date();
  const startDate = params.data ?? diary.selectedDate;
  const startType: MealType =
    (params.tipo as MealType | undefined) ??
    (startDate === today()
      ? mealTypeForTime(now.getHours(), now.getMinutes())
      : 'almoco');

  const [loading, setLoading] = useState(editingId !== undefined);
  const [date, setDate] = useState(startDate);
  const [time, setTime] = useState(
    startDate === today() && !params.tipo
      ? `${pad(now.getHours())}:${pad(now.getMinutes())}`
      : DEFAULT_TIME[startType],
  );
  const [mealType, setMealType] = useState<MealType>(startType);
  const [items, setItems] = useState<MealItem[]>([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>(recentFoodIds.length ? 'rec' : 'all');
  const [group, setGroup] = useState<FoodGroup | null>(null);
  const [picking, setPicking] = useState<{
    food: Food;
    index?: number;
    measure?: Measure;
    qty?: number;
  } | null>(null);
  const [creating, setCreating] = useState(false);
  const [timeSheet, setTimeSheet] = useState(false);
  const [favSheet, setFavSheet] = useState(false);
  const [busy, setBusy] = useState<'save' | 'delete' | 'fav' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingId === undefined) return;
    let active = true;
    repo
      .fetchMeal(editingId)
      .then((meal) => {
        if (!active) return;
        if (!meal) {
          setError('Refeição não encontrada.');
          return;
        }
        setDate(meal.date);
        setTime(meal.time ?? DEFAULT_TIME[meal.type]);
        setMealType(meal.type);
        setItems(meal.items);
      })
      .catch(
        (e: unknown) =>
          active &&
          setError(e instanceof Error ? e.message : 'Erro ao carregar.'),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [editingId]);

  const shownFoods = useMemo(() => {
    const q = normalize(query.trim());
    if (q)
      return foods.filter((f) => normalize(f.name).includes(q)).slice(0, 40);
    if (tab === 'rec')
      return recentFoodIds
        .map((id) => foodById.get(id))
        .filter((f): f is Food => !!f)
        .slice(0, 20);
    if (tab === 'all')
      return group ? foods.filter((f) => f.group === group) : foods;
    return [];
  }, [query, tab, group, foods, foodById, recentFoodIds]);

  const groups = useMemo(
    () =>
      (Object.keys(GROUP_LABELS) as FoodGroup[]).filter((g) =>
        foods.some((f) => f.group === g),
      ),
    [foods],
  );

  const total = sumMacros(items);
  const target = CARB_TARGETS[mealType];
  const over = carbCheck(mealType, total.carbs) === 'over';

  const addFood = (food: Food) => {
    setItems((list) => {
      const i = list.findIndex(
        (it) =>
          it.foodId === food.id && it.measure === defaultMeasure(food).name,
      );
      if (i >= 0) {
        const it = list[i];
        const next = [...list];
        next[i] = withQty(
          it,
          (it.qty ?? 1) + qtyStep(defaultMeasure(food)),
          food,
        );
        return next;
      }
      return [...list, itemFromFood(food, defaultMeasure(food), 1)];
    });
  };

  const changeQty = (index: number, delta: -1 | 1) => {
    setItems((list) => {
      const it = list[index];
      const food =
        it.foodId !== undefined ? foodById.get(it.foodId) : undefined;
      const step =
        it.measureGrams !== undefined
          ? qtyStep({ name: it.measure ?? '', grams: it.measureGrams })
          : 0.5;
      const qty = Math.round(((it.qty ?? 1) + delta * step) * 100) / 100;
      if (qty <= 0) return list.filter((_, n) => n !== index);
      const next = [...list];
      next[index] = withQty(it, qty, food);
      return next;
    });
  };

  const save = async () => {
    if (!items.length) return setError('Adicione pelo menos um alimento.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      return setError('Horário inválido (use HH:MM).');
    setBusy('save');
    setError(null);
    try {
      await repo.saveMeal(
        { date, time, type: mealType, items, source: 'manual' },
        editingId,
      );
      changed();
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
      setBusy(null);
    }
  };

  const remove = () => {
    if (editingId === undefined) return;
    Alert.alert('Apagar refeição?', 'Ela sai do diário (no app e no chat).', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          setBusy('delete');
          try {
            await repo.deleteMeal(editingId);
            changed();
            router.back();
          } catch (e) {
            setError(
              e instanceof Error ? e.message : 'Não foi possível apagar.',
            );
            setBusy(null);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.canvas,
        }}
      >
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <Screen
      withTabBar={false}
      footer={
        <View
          style={{
            backgroundColor: colors.primary,
            borderRadius: 26,
            padding: 18,
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
            }}
          >
            <View>
              <Text
                style={[type.small, { color: colors.onPrimary, opacity: 0.75 }]}
              >
                Total da refeição
              </Text>
              <Text
                style={{
                  fontFamily: fonts.display,
                  fontSize: 32,
                  lineHeight: 38,
                  color: colors.onPrimary,
                }}
              >
                {total.kcal}
                <Text style={{ fontFamily: fonts.displayMedium, fontSize: 15 }}>
                  {' '}
                  kcal
                </Text>
              </Text>
            </View>
            <View
              style={{
                borderRadius: 12,
                paddingHorizontal: 10,
                paddingVertical: 6,
                backgroundColor: !target
                  ? colors.surfaceMuted
                  : over
                    ? colors.dayVeryHigh
                    : colors.dayOnTarget,
              }}
            >
              <Text
                style={[
                  type.captionStrong,
                  { color: target ? colors.dayInk : colors.ink },
                ]}
              >
                {target
                  ? `${Math.round(total.carbs)} de ${target} g de carbo`
                  : 'sem meta de carbo'}
              </Text>
            </View>
          </View>
          <Text
            style={[type.small, { color: colors.onPrimary, opacity: 0.85 }]}
          >
            Carbo {formatGrams(total.carbs)} g · Proteína{' '}
            {formatGrams(total.protein)} g · Gordura {formatGrams(total.fat)} g
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label="Favorita"
              icon="star"
              variant="outline"
              disabled={!items.length}
              onPress={() => setFavSheet(true)}
              color={colors.onPrimary}
              style={{ flex: 1, borderColor: colors.onPrimary }}
            />
            <Button
              label={editingId ? 'Salvar alterações' : 'Salvar'}
              variant="peach"
              loading={busy === 'save'}
              onPress={() => void save()}
              style={{ flex: 1.4 }}
            />
          </View>
        </View>
      }
    >
      <ScreenHeader
        title={editingId ? 'Editar refeição' : 'Registrar refeição'}
        subtitle={`${shortDate(date)} · ${time}`}
        onBack={() => router.back()}
        right={
          <IconButton
            icon="edit"
            label="Mudar horário"
            onPress={() => setTimeSheet(true)}
            size={44}
          />
        }
      />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {TYPES.map((t) => (
          <Chip
            key={t}
            label={MEAL_SHORT[t]}
            selected={t === mealType}
            onPress={() => setMealType(t)}
          />
        ))}
      </View>

      {error ? <ErrorBanner message={error} /> : null}

      {items.length ? (
        <View
          style={{
            backgroundColor: colors.meal[mealType],
            borderRadius: 26,
            padding: 18,
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <Text style={[type.section, { color: colors.ink, fontSize: 17 }]}>
              Nesta refeição
            </Text>
            <Text style={[type.small, { color: colors.inkOnTint }]}>
              {items.length} {items.length === 1 ? 'item' : 'itens'}
            </Text>
          </View>
          {items.map((it, index) => {
            const food =
              it.foodId !== undefined ? foodById.get(it.foodId) : undefined;
            return (
              <View
                key={`${it.name}-${index}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityHint={
                    food ? 'Muda medida e quantidade' : undefined
                  }
                  disabled={!food}
                  onPress={() =>
                    food &&
                    setPicking({
                      food,
                      index,
                      measure:
                        it.measure !== undefined &&
                        it.measureGrams !== undefined
                          ? { name: it.measure, grams: it.measureGrams }
                          : undefined,
                      qty: it.qty,
                    })
                  }
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Text
                    style={[type.label, { color: colors.ink }]}
                    numberOfLines={1}
                  >
                    {it.name}
                  </Text>
                  <Text
                    style={[type.caption, { color: colors.inkOnTint }]}
                    numberOfLines={1}
                  >
                    {it.portion} · {it.kcal} kcal · {formatGrams(it.carbs)} g C
                  </Text>
                </Pressable>
                <QtyStepper
                  label={it.name}
                  value={
                    it.measureGrams === 1
                      ? `${Math.round(it.qty ?? 0)}g`
                      : formatQty(it.qty ?? 1)
                  }
                  onMinus={() => changeQty(index, -1)}
                  onPlus={() => changeQty(index, 1)}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          borderRadius: radii.tile,
          paddingHorizontal: 14,
          height: 50,
        }}
      >
        <Icon name="search" size={18} color={colors.inkSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          accessibilityLabel="Buscar alimento"
          placeholder="Buscar alimento (arroz, frango, pão…)"
          placeholderTextColor={colors.inkSecondary}
          autoCorrect={false}
          style={{
            flex: 1,
            color: colors.ink,
            fontFamily: fonts.medium,
            fontSize: 15,
          }}
        />
        {query ? (
          <IconButton
            icon="close"
            label="Limpar busca"
            variant="muted"
            size={32}
            onPress={() => setQuery('')}
          />
        ) : null}
      </View>

      {!query ? (
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'rec', label: 'Recentes' },
            { value: 'fav', label: 'Favoritas' },
            { value: 'all', label: 'Todos os alimentos' },
          ]}
        />
      ) : null}

      {!query && tab === 'all' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          style={{ marginHorizontal: -space.xl }}
        >
          <View style={{ width: space.xl - 8 }} />
          <Chip
            label="Todos"
            selected={group === null}
            onPress={() => setGroup(null)}
          />
          {groups.map((g) => (
            <Chip
              key={g}
              label={GROUP_LABELS[g]}
              selected={g === group}
              onPress={() => setGroup(g)}
            />
          ))}
          <View style={{ width: space.xl - 8 }} />
        </ScrollView>
      ) : null}

      <View style={{ gap: 8 }}>
        {!query && tab === 'fav' ? (
          favorites.length ? (
            favorites.map((f) => (
              <Row
                key={f.id}
                title={f.name}
                subtitle={`${f.description} · ${Math.round(f.kcal)} kcal`}
                addLabel={`Adicionar ${f.name}`}
                onAdd={() => setItems((list) => [...list, ...f.items])}
              />
            ))
          ) : (
            <Hint text="Nenhuma favorita ainda. Monte uma refeição e toque em Favorita para salvar." />
          )
        ) : null}

        {!query && tab === 'rec' && !shownFoods.length ? (
          <Hint text="Os alimentos que você registrar pelo app aparecem aqui." />
        ) : null}

        {shownFoods.map((f) => {
          const m = defaultMeasure(f);
          const it = itemFromFood(f, m, 1);
          return (
            <Row
              key={f.id}
              title={f.name}
              subtitle={`1 ${m.grams === 1 ? '100 g' : m.name} · ${it.kcal} kcal · ${formatGrams(it.carbs)} g C`}
              addLabel={`Adicionar ${f.name}`}
              onOpen={() => setPicking({ food: f })}
              onAdd={() => addFood(f)}
            />
          );
        })}

        <Pressable
          accessibilityRole="button"
          onPress={() => setCreating(true)}
          style={({ pressed }) => ({
            minHeight: 48,
            borderRadius: radii.tile,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.dashed,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 16,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={[type.label, { color: colors.inkOnTint }]}>
            {query
              ? `Criar “${query.trim()}” com o rótulo`
              : 'Alimento fora da lista? Criar com o rótulo'}
          </Text>
        </Pressable>

        {editingId !== undefined ? (
          <Button
            label="Apagar refeição"
            variant="danger"
            icon="trash"
            loading={busy === 'delete'}
            onPress={remove}
            style={{ marginTop: space.md }}
          />
        ) : null}
      </View>

      <FoodSheet
        food={picking?.food ?? null}
        initial={
          picking?.measure && picking.qty
            ? { measure: picking.measure, qty: picking.qty }
            : undefined
        }
        confirmLabel={
          picking?.index !== undefined
            ? 'Atualizar'
            : `Adicionar a ${MEAL_SHORT[mealType].toLowerCase()}`
        }
        onClose={() => setPicking(null)}
        onConfirm={(item) => {
          const index = picking?.index;
          setItems((list) =>
            index !== undefined
              ? list.map((x, n) => (n === index ? item : x))
              : [...list, item],
          );
          setPicking(null);
        }}
      />

      <NewFoodSheet
        visible={creating}
        initialName={query.trim()}
        onClose={() => setCreating(false)}
        onCreated={(food) => {
          diary.addFood(food);
          setItems((list) => [
            ...list,
            itemFromFood(food, defaultMeasure(food), 1),
          ]);
          setCreating(false);
          setQuery('');
          changed();
        }}
      />

      <TimeSheet
        visible={timeSheet}
        value={time}
        onClose={() => setTimeSheet(false)}
        onSave={(t) => {
          setTime(t);
          setTimeSheet(false);
        }}
      />

      <FavoriteSheet
        visible={favSheet}
        onClose={() => setFavSheet(false)}
        busy={busy === 'fav'}
        onSave={async (name) => {
          setBusy('fav');
          try {
            await repo.saveFavorite(name, mealType, items);
            changed();
            setFavSheet(false);
          } catch (e) {
            setError(
              e instanceof Error
                ? e.message
                : 'Não foi possível salvar a favorita.',
            );
            setFavSheet(false);
          } finally {
            setBusy(null);
          }
        }}
      />
    </Screen>
  );
}

function Row({
  title,
  subtitle,
  addLabel,
  onAdd,
  onOpen,
}: {
  title: string;
  subtitle: string;
  addLabel: string;
  onAdd: () => void;
  onOpen?: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
        borderRadius: radii.tile,
        paddingVertical: 10,
        paddingLeft: 14,
        paddingRight: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: escolher medida`}
        disabled={!onOpen}
        onPress={onOpen}
        style={{ flex: 1, minWidth: 0, gap: 2 }}
      >
        <Text style={[type.itemTitle, { color: colors.ink }]} numberOfLines={1}>
          {title}
        </Text>
        <Text
          style={[type.small, { color: colors.inkSecondary }]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      </Pressable>
      <IconButton
        icon="plus"
        label={addLabel}
        variant="peach"
        size={44}
        onPress={onAdd}
      />
    </View>
  );
}

function Hint({ text }: { text: string }) {
  const colors = useColors();
  return (
    <Text
      style={[type.small, { color: colors.inkSecondary, paddingVertical: 8 }]}
    >
      {text}
    </Text>
  );
}

function TimeSheet({
  visible,
  value,
  onClose,
  onSave,
}: {
  visible: boolean;
  value: string;
  onClose: () => void;
  onSave: (time: string) => void;
}) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) {
      setText(value);
      setError(null);
    }
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="Horário">
      <TextField
        label="Hora (HH:MM)"
        value={text}
        onChangeText={setText}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        error={error}
        autoFocus
      />
      <Button
        label="Usar este horário"
        onPress={() => {
          const t = text.trim().replace('h', ':').padStart(5, '0');
          if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
            return setError('Use o formato 12:40.');
          onSave(t);
        }}
      />
    </Sheet>
  );
}

function FavoriteSheet({
  visible,
  busy,
  onClose,
  onSave,
}: {
  visible: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState('');
  return (
    <Sheet visible={visible} onClose={onClose} title="Salvar como favorita">
      <TextField
        label="Nome (ex.: café de sempre)"
        value={name}
        onChangeText={setName}
        autoFocus
      />
      <Button
        label="Salvar favorita"
        loading={busy}
        disabled={!name.trim()}
        onPress={() => onSave(name)}
      />
    </Sheet>
  );
}
