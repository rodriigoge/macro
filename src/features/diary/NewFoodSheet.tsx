import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  Button,
  Chip,
  ErrorBanner,
  Sheet,
  TextField,
} from '../../design-system/components';
import { useColors } from '../../design-system/theme';
import { type } from '../../design-system/tokens';
import { GROUP_LABELS } from './goals';
import { per100From } from './nutrition';
import * as repo from './repository';
import type { Food, FoodGroup } from './types';

const GROUPS = Object.keys(GROUP_LABELS) as FoodGroup[];

const parse = (s: string) => {
  const n = Number(s.replace(',', '.').trim());
  return Number.isFinite(n) ? n : NaN;
};

/** A food that is not in the list, from its label: one portion's values. */
export function NewFoodSheet({
  visible,
  initialName,
  onClose,
  onCreated,
}: {
  visible: boolean;
  initialName: string;
  onClose: () => void;
  onCreated: (food: Food) => void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Novo alimento">
      {visible ? (
        <Form initialName={initialName} onCreated={onCreated} />
      ) : null}
    </Sheet>
  );
}

function Form({
  initialName,
  onCreated,
}: {
  initialName: string;
  onCreated: (food: Food) => void;
}) {
  const colors = useColors();
  const [name, setName] = useState(initialName);
  const [group, setGroup] = useState<FoodGroup>('outros');
  const [measure, setMeasure] = useState('porção');
  const [grams, setGrams] = useState('');
  const [kcal, setKcal] = useState('');
  const [carbs, setCarbs] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const g = parse(grams);
    const values = {
      kcal: parse(kcal),
      carbs: parse(carbs || '0'),
      protein: parse(protein || '0'),
      fat: parse(fat || '0'),
      fiber: parse(fiber || '0'),
    };
    if (!name.trim()) return setError('Dê um nome ao alimento.');
    if (!measure.trim())
      return setError('Diga qual é a medida (ex.: unidade).');
    if (!(g > 0)) return setError('Informe quantos gramas tem a medida.');
    if (Object.values(values).some((v) => !(v >= 0)))
      return setError('Confira os números: use só dígitos e vírgula.');
    setBusy(true);
    setError(null);
    try {
      const food = await repo.createFood({
        name,
        group,
        measure: { name: measure.trim(), grams: g },
        per100: per100From(g, values),
      });
      onCreated(food);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  const num = (label: string, value: string, set: (v: string) => void) => (
    <View style={{ flex: 1 }}>
      <TextField
        label={label}
        value={value}
        onChangeText={set}
        keyboardType="decimal-pad"
      />
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      <TextField label="Nome" value={name} onChangeText={setName} />
      <View style={{ gap: 6 }}>
        <Text style={[type.small, { color: colors.inkSecondary }]}>Grupo</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {GROUPS.map((g) => (
            <Chip
              key={g}
              label={GROUP_LABELS[g]}
              selected={g === group}
              onPress={() => setGroup(g)}
            />
          ))}
        </ScrollView>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1.4 }}>
          <TextField label="Medida" value={measure} onChangeText={setMeasure} />
        </View>
        {num('Gramas da medida', grams, setGrams)}
      </View>
      <Text style={[type.small, { color: colors.inkSecondary }]}>
        Valores de 1 medida (do rótulo):
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {num('kcal', kcal, setKcal)}
        {num('Carbo (g)', carbs, setCarbs)}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {num('Proteína (g)', protein, setProtein)}
        {num('Gordura (g)', fat, setFat)}
        {num('Fibra (g)', fiber, setFiber)}
      </View>
      {error ? <ErrorBanner message={error} /> : null}
      <Button
        label="Salvar e adicionar"
        loading={busy}
        onPress={() => void save()}
      />
    </View>
  );
}
