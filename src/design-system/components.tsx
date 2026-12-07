import { forwardRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { makeStyles, useColors } from './theme';
import { fonts, radii, space, touch, type } from './tokens';

/* Buttons */

type ButtonVariant = 'primary' | 'peach' | 'outline' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  color,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** Text and icon color, for buttons placed on a dark or tinted card. */
  color?: string;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useButtonStyles();
  const colors = useColors();
  const blocked = disabled || loading;
  const fg =
    color ??
    (variant === 'primary'
      ? colors.onPrimary
      : variant === 'peach'
        ? colors.peachInk
        : variant === 'danger'
          ? colors.danger
          : colors.ink);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !blocked && { opacity: 0.8 },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Icon name={icon} size={18} color={fg} strokeWidth={2.4} />
          ) : null}
          <Text style={[styles.label, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const useButtonStyles = makeStyles((c) => ({
  base: {
    minHeight: 52,
    borderRadius: radii.pill,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: c.primary },
  peach: { backgroundColor: c.peach },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.surfaceBorder,
  },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: c.surfaceBorder,
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
}));

export function IconButton({
  icon,
  label,
  onPress,
  variant = 'surface',
  size = touch + 4,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  variant?: 'surface' | 'peach' | 'muted';
  size?: number;
}) {
  const colors = useColors();
  const bg =
    variant === 'peach'
      ? colors.peach
      : variant === 'muted'
        ? colors.surfaceMuted
        : colors.surface;
  const fg = variant === 'peach' ? colors.peachInk : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg,
        borderWidth: variant === 'surface' ? 1 : 0,
        borderColor: colors.surfaceBorder,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={20} color={fg} strokeWidth={2.1} />
    </Pressable>
  );
}

/* Surfaces */

export function Card({
  children,
  style,
  tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Pastel fill instead of the plain surface. */
  tint?: string;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: tint ?? colors.surface,
          borderRadius: radii.card,
          borderWidth: tint ? 0 : 1,
          borderColor: colors.surfaceBorder,
          padding: space.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  hint,
  action,
  onAction,
}: {
  title: string;
  hint?: string;
  action?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: space.md,
      }}
    >
      <Text
        accessibilityRole="header"
        style={[type.section, { color: colors.ink }]}
      >
        {title}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10}>
          <Text style={[type.smallStrong, { color: colors.ink }]}>
            {action}
          </Text>
        </Pressable>
      ) : hint ? (
        <Text style={[type.small, { color: colors.inkSecondary }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 40,
        paddingHorizontal: 14,
        borderRadius: 20,
        justifyContent: 'center',
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.surfaceBorder,
      }}
    >
      <Text
        style={[
          type.label,
          { fontSize: 13, color: selected ? colors.onPrimary : colors.ink },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Underlined tabs (Recentes / Favoritas / Todos). */
export function Tabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        gap: 18,
        borderBottomWidth: 1,
        borderBottomColor: colors.surfaceBorder,
      }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={{
              paddingVertical: 10,
              minHeight: touch,
              justifyContent: 'center',
              borderBottomWidth: 2,
              marginBottom: -1,
              borderBottomColor: selected ? colors.ink : 'transparent',
            }}
          >
            <Text
              style={[
                type.label,
                { color: selected ? colors.ink : colors.inkSecondary },
              ]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Numbers and progress */

/** Big display number with a smaller unit: "−517 kcal". */
export function BigNumber({
  value,
  unit,
  size = 44,
  color,
  style,
}: {
  value: string;
  unit?: string;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  const colors = useColors();
  return (
    <Text
      style={[
        {
          fontFamily: fonts.display,
          fontSize: size,
          lineHeight: size * 1.12,
          letterSpacing: size > 30 ? -1.2 : -0.4,
          color: color ?? colors.ink,
        },
        style,
      ]}
    >
      {value}
      {unit ? (
        <Text
          style={{
            fontFamily: fonts.displayMedium,
            fontSize: Math.max(13, size * 0.36),
            letterSpacing: 0,
          }}
        >
          {` ${unit}`}
        </Text>
      ) : null}
    </Text>
  );
}

/** Ring from 0 to 1 with content in the middle. */
export function Ring({
  progress,
  size = 112,
  stroke = 10,
  color,
  track,
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  color: string;
  track: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} accessibilityElementsHidden>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        {p > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${length}`}
            strokeDashoffset={length * (1 - p)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <View
        style={{
          position: 'absolute',
          inset: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export function Bar({
  progress,
  color,
  track,
  height = 6,
}: {
  progress: number;
  color: string;
  track: string;
  height?: number;
}) {
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: track,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: `${p * 100}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

/* Screen scaffold: safe areas, pull to refresh and room for the tab bar. */

export function Screen({
  children,
  refreshing,
  onRefresh,
  withTabBar = true,
  contentStyle,
  footer,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  withTabBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Pinned under the scroll view (a primary action). */
  footer?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            paddingTop: insets.top + space.lg,
            paddingHorizontal: space.xl,
            paddingBottom: footer
              ? space.xl
              : insets.bottom + (withTabBar ? 120 : 40),
            gap: space.xl,
          },
          contentStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              tintColor={colors.ink}
              colors={[colors.ink]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            paddingHorizontal: space.xl,
            paddingTop: space.md,
            paddingBottom: insets.bottom + space.lg,
            backgroundColor: colors.canvas,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/** Back button, title and an optional subtitle. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {onBack ? (
        <IconButton icon="back" label="Voltar" onPress={onBack} size={44} />
      ) : null}
      <View style={{ flex: 1 }}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={[
            onBack ? type.title : type.screenTitle,
            { color: colors.ink },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[type.small, { color: colors.inkSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="alert"
      style={{
        borderRadius: radii.tile,
        padding: space.md,
        backgroundColor: colors.surfaceMuted,
        flexDirection: 'row',
        gap: space.sm,
        alignItems: 'center',
      }}
    >
      <Dot color={colors.danger} />
      <Text style={[type.small, { color: colors.ink, flex: 1 }]}>
        {message}
      </Text>
    </View>
  );
}

/** Calm note with a colored dot (warnings, tips). */
export function Note({
  children,
  color,
}: {
  children: ReactNode;
  color?: string;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
        borderRadius: radii.card,
        padding: space.lg,
        flexDirection: 'row',
        gap: space.md,
        alignItems: 'flex-start',
      }}
    >
      <View style={{ marginTop: 6 }}>
        <Dot color={color ?? colors.warn} />
      </View>
      <View style={{ flex: 1, gap: space.sm }}>{children}</View>
    </View>
  );
}

/* Inputs */

export const TextField = forwardRef<
  TextInput,
  TextInputProps & { label: string; error?: string | null }
>(function TextField({ label, error, style, ...props }, ref) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.small, { color: colors.inkSecondary }]}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.inkSecondary}
        style={[
          {
            minHeight: 50,
            borderRadius: radii.field,
            borderWidth: 1,
            borderColor: error ? colors.danger : colors.surfaceBorder,
            backgroundColor: colors.surface,
            paddingHorizontal: space.lg,
            color: colors.ink,
            fontFamily: fonts.medium,
            fontSize: 16,
          },
          style,
        ]}
        {...props}
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={[type.caption, { color: colors.danger }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
});

/** Compact − value + control on a white pill. */
export function QtyStepper({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const colors = useColors();
  const btn = (icon: IconName, onPress: () => void, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a11y} ${label}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: touch,
        height: touch,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={18} color={colors.ink} strokeWidth={2.4} />
    </Pressable>
  );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 22,
      }}
    >
      {btn('minus', onMinus, 'Diminuir')}
      <Text
        accessibilityLabel={`${label}: ${value}`}
        style={[
          type.bodyStrong,
          { minWidth: 30, textAlign: 'center', color: colors.ink },
        ]}
      >
        {value}
      </Text>
      {btn('plus', onPlus, 'Aumentar')}
    </View>
  );
}

/* Bottom sheet */

export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityLabel="Fechar"
        onPress={onClose}
        style={{ flex: 1, backgroundColor: colors.overlay }}
      />
      <View
        style={{
          backgroundColor: colors.canvas,
          borderTopLeftRadius: radii.hero,
          borderTopRightRadius: radii.hero,
          padding: space.xl,
          paddingBottom: insets.bottom + space.xl,
          gap: space.lg,
          maxHeight: '90%',
        }}
      >
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
        >
          <Text
            accessibilityRole="header"
            style={[type.title, { color: colors.ink, flex: 1 }]}
          >
            {title}
          </Text>
          <IconButton icon="close" label="Fechar" onPress={onClose} size={44} />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: space.lg }}
        >
          {children}
        </ScrollView>
        {footer}
      </View>
    </Modal>
  );
}
