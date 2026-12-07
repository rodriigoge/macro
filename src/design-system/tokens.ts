import type { TextStyle } from 'react-native';

// Layout v1 (canvas "Macro — Layout v1"): warm off-white ground, a peach
// summary card and one pastel tint per meal. The dark theme keeps the peach
// summary and darkens each meal tint, on a warm graphite ground.

export type MealTint = {
  cafe: string;
  lanche_manha: string;
  almoco: string;
  lanche_tarde: string;
  jantar: string;
  ceia: string;
  suplemento: string;
  extra: string;
};

export type ColorPalette = {
  canvas: string;
  surface: string;
  /** Inputs, steppers and rows inside cards. */
  surfaceMuted: string;
  surfaceBorder: string;
  ink: string;
  inkSecondary: string;
  /** Text on a meal tint (secondary line). */
  inkOnTint: string;
  /** Dark fill for primary actions and selected chips. */
  primary: string;
  onPrimary: string;
  /** Peach: summary card, add button, selected day. */
  peach: string;
  peachSoft: string;
  peachInk: string;
  peachInkSecondary: string;
  meal: MealTint;
  /** Under the meal's carb target / over it. */
  good: string;
  warn: string;
  /** Calendar: balance classes. */
  dayOnTarget: string;
  dayHigh: string;
  dayVeryHigh: string;
  /** Text on the calendar fills (dark in both themes). */
  dayInk: string;
  danger: string;
  navBackground: string;
  navIdle: string;
  navActive: string;
  dashed: string;
  overlay: string;
};

export const lightColors: ColorPalette = {
  canvas: '#FBF8F3',
  surface: '#FFFFFF',
  surfaceMuted: '#F1ECE3',
  surfaceBorder: '#EAE4DA',
  ink: '#1F1D1A',
  inkSecondary: '#6E6A62',
  inkOnTint: '#4A463F',
  primary: '#1F1D1A',
  onPrimary: '#FBF8F3',
  peach: '#F5C98C',
  peachSoft: '#FBE2BD',
  peachInk: '#1F1D1A',
  peachInkSecondary: '#4F3F2A',
  meal: {
    cafe: '#F8E3C7',
    lanche_manha: '#DDE6D2',
    almoco: '#DCD4CD',
    lanche_tarde: '#EADCEB',
    jantar: '#D5E2E6',
    ceia: '#EDE5D3',
    suplemento: '#E3E6F0',
    extra: '#F1ECE3',
  },
  good: '#3F5A36',
  warn: '#9A3F12',
  dayOnTarget: '#CFE0C3',
  dayHigh: '#F5C98C',
  dayVeryHigh: '#D9875A',
  dayInk: '#1F1D1A',
  danger: '#B42318',
  navBackground: '#1F1D1A',
  navIdle: '#B9B3A8',
  navActive: '#F5C98C',
  dashed: '#CFC6B8',
  overlay: 'rgba(31,29,26,0.4)',
};

export const darkColors: ColorPalette = {
  canvas: '#151412',
  surface: '#201E1B',
  surfaceMuted: '#2A2724',
  surfaceBorder: '#2E2B27',
  ink: '#F3EEE6',
  inkSecondary: '#A8A196',
  inkOnTint: '#C9C2B6',
  primary: '#F3EEE6',
  onPrimary: '#151412',
  peach: '#EDBB7A',
  peachSoft: '#F5D3A4',
  peachInk: '#1F1D1A',
  peachInkSecondary: '#4F3F2A',
  meal: {
    cafe: '#3A2F22',
    lanche_manha: '#283024',
    almoco: '#322D29',
    lanche_tarde: '#332A34',
    jantar: '#222E31',
    ceia: '#34301F',
    suplemento: '#272A33',
    extra: '#2A2724',
  },
  good: '#A9C99A',
  warn: '#F0A47A',
  dayOnTarget: '#9DBA8C',
  dayHigh: '#E0AE6E',
  dayVeryHigh: '#D98258',
  dayInk: '#151412',
  danger: '#FF8A80',
  navBackground: '#2A2724',
  navIdle: '#A8A196',
  navActive: '#F5C98C',
  dashed: '#4A453F',
  overlay: 'rgba(0,0,0,0.6)',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Poppins_600SemiBold',
  displayMedium: 'Poppins_500Medium',
} as const;

export const type = {
  screenTitle: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  section: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24 },
  itemTitle: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  captionStrong: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const radii = {
  hero: 28,
  card: 22,
  tile: 18,
  field: 14,
  pill: 999,
};

export const touch = 44;
