import { router } from 'expo-router';
import { Text, View } from 'react-native';
import {
  Button,
  Card,
  Screen,
  ScreenHeader,
  SectionHeader,
  Tabs,
} from '../../src/design-system/components';
import { Logo } from '../../src/design-system/Logo';
import {
  useColors,
  useTheme,
  type ThemePreference,
} from '../../src/design-system/theme';
import { type } from '../../src/design-system/tokens';
import { signOut, useAuth } from '../../src/features/auth/AuthProvider';
import { useDiary } from '../../src/features/diary/DiaryProvider';
import {
  BMR,
  CARB_DAY,
  CARB_SNACK_2,
  CARB_TARGETS,
  GOALS,
  MEAL_LABELS,
} from '../../src/features/diary/goals';
import { formatGrams, formatKcal } from '../../src/features/diary/nutrition';
import type { MealType } from '../../src/features/diary/types';

export default function Profile() {
  const colors = useColors();
  const { preference, setPreference } = useTheme();
  const { user } = useAuth();
  const { foods, favorites } = useDiary();

  const line = (label: string, value: string) => (
    <View
      key={label}
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 6,
      }}
    >
      <Text style={[type.body, { color: colors.inkSecondary, flex: 1 }]}>
        {label}
      </Text>
      <Text style={[type.bodyStrong, { color: colors.ink }]}>{value}</Text>
    </View>
  );

  return (
    <Screen withTabBar={false}>
      <ScreenHeader title="Perfil e ajustes" onBack={() => router.back()} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Logo size={56} />
        <View style={{ flex: 1 }}>
          <Text style={[type.title, { color: colors.ink }]}>Macro</Text>
          <Text
            style={[type.small, { color: colors.inkSecondary }]}
            numberOfLines={1}
          >
            {user?.email}
          </Text>
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Tema" />
        <Tabs<ThemePreference>
          value={preference}
          onChange={setPreference}
          options={[
            { value: 'system', label: 'Do celular' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Escuro' },
          ]}
        />
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Metas do dia" hint="plano da nutri" />
        <Card>
          {line('TMB estimada', `${formatKcal(BMR)} kcal`)}
          {line(
            'Calorias',
            `gasto − ${GOALS.deficitMin} a ${GOALS.deficitMax}`,
          )}
          {line('Consumo mínimo', `${formatKcal(GOALS.minIntake)} kcal`)}
          {line(
            'Proteína',
            `≥ ${GOALS.proteinMin} g · ideal ${GOALS.protein}+`,
          )}
          {line('Gordura', `~${GOALS.fat} g`)}
          {line('Fibras', `≥ ${GOALS.fiber} g`)}
          {line('Carbo (soma das refeições)', `~${CARB_DAY} g`)}
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <SectionHeader title="Carbo por refeição" />
        <Card>
          {(Object.keys(CARB_TARGETS) as MealType[]).map((t) =>
            line(MEAL_LABELS[t], `~${CARB_TARGETS[t]} g`),
          )}
          {line('Lanche 2 (16h, opcional)', `~${formatGrams(CARB_SNACK_2)} g`)}
        </Card>
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          Plano da nutri de 14/01/2026. O Lanche 2 é registrado como outro
          lanche da tarde.
        </Text>
      </View>

      <Card style={{ gap: 4 }}>
        {line('Alimentos na lista', String(foods.length))}
        {line('Favoritas', String(favorites.length))}
      </Card>

      <Text style={[type.caption, { color: colors.inkSecondary }]}>
        O Macro usa o mesmo banco do Diário Fitness: o que você registrar no
        chat aparece aqui e vice-versa. Dose de insulina fica com a sua equipe
        médica.
      </Text>

      <Button
        label="Sair"
        variant="outline"
        icon="logout"
        onPress={() => void signOut()}
      />
    </Screen>
  );
}
