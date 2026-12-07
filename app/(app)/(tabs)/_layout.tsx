import { Tabs, router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../../src/design-system/Icon';
import { useColors } from '../../../src/design-system/theme';
import { fonts } from '../../../src/design-system/tokens';

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Hoje', icon: 'home' },
  { name: 'calendario', label: 'Mês', icon: 'calendar' },
  { name: 'semana', label: 'Semana', icon: 'chart' },
  { name: 'gasto', label: 'Gasto', icon: 'flame' },
];

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

// Dark floating bar with the peach "+" in the middle, as in the layout.
function NavBar({ state, navigation }: TabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const tab = (name: string) => {
    const index = state.routes.findIndex((r) => r.name === name);
    const route = state.routes[index];
    const meta = TABS.find((t) => t.name === name);
    if (!route || !meta) return null;
    const focused = state.index === index;
    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
    };
    const color = focused ? colors.navActive : colors.navIdle;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={meta.label}
        accessibilityState={{ selected: focused }}
        onPress={onPress}
        style={{
          width: 62,
          height: 56,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
        }}
      >
        <Icon name={meta.icon} size={22} color={color} strokeWidth={1.9} />
        <Text style={{ color, fontFamily: fonts.semibold, fontSize: 11 }}>
          {meta.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: insets.bottom + 12,
        height: 72,
        borderRadius: 36,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.navBackground,
        shadowColor: '#000000',
        shadowOpacity: 0.25,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 10,
      }}
    >
      {tab('index')}
      {tab('calendario')}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Registrar refeição"
        onPress={() => router.push('/registrar')}
        style={({ pressed }) => ({
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.peach,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Icon name="plus" size={26} color={colors.peachInk} strokeWidth={2.2} />
      </Pressable>
      {tab('semana')}
      {tab('gasto')}
    </View>
  );
}

export default function TabsLayout() {
  const colors = useColors();
  return (
    <Tabs
      tabBar={(props) => <NavBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}
