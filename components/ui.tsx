import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ComponentProps, memo, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextProps as RNTextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { tr } from '../lib/i18n/tr';
import { ColorTokens, TypeName } from '../lib/theme/tokens';
import { useTheme } from './theme';

// ---------------------------------------------------------------------------
// Haptik: önem derecesine göre (touch-psychology): seçim < onay < başarı/hata
// ---------------------------------------------------------------------------
export const haptic = {
  selection: () => Haptics.selectionAsync().catch(() => undefined),
  light: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined),
  medium: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
  error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined),
};

// ---------------------------------------------------------------------------
// Metin
// ---------------------------------------------------------------------------
type ColorKey = keyof Pick<
  ColorTokens,
  'text' | 'textSecondary' | 'textMuted' | 'accentText' | 'onAccent' | 'success' | 'danger' | 'warning' | 'streak'
>;

export interface TextProps extends RNTextProps {
  variant?: TypeName;
  color?: ColorKey;
  weight?: TextStyle['fontWeight'];
  align?: TextStyle['textAlign'];
}

export const Text = memo(function Text({ variant = 'body', color = 'text', weight, align, style, ...rest }: TextProps) {
  const t = useTheme();
  return (
    <RNText
      // Dinamik Yazı / sp ölçeklemesi açık; düzen bozulmasın diye üst sınır.
      allowFontScaling
      maxFontSizeMultiplier={1.6}
      style={[t.type[variant], { color: t.colors[color] }, weight ? { fontWeight: weight } : null, align ? { textAlign: align } : null, style]}
      {...rest}
    />
  );
});

// ---------------------------------------------------------------------------
// İkon
// ---------------------------------------------------------------------------
export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={color ?? t.colors.text} />;
}

// ---------------------------------------------------------------------------
// Buton
// ---------------------------------------------------------------------------
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: 'md' | 'lg';
  icon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  hapticStyle?: keyof typeof haptic | null;
}

export function Button({
  label,
  variant = 'primary',
  size = 'lg',
  icon,
  loading,
  fullWidth = true,
  disabled,
  style,
  hapticStyle = 'light',
  onPress,
  ...rest
}: ButtonProps) {
  const t = useTheme();
  const c = t.colors;
  const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.accent, fg: c.onAccent },
    secondary: { bg: c.accentSoft, fg: c.accentText },
    ghost: { bg: 'transparent', fg: c.accentText, border: c.border },
    danger: { bg: c.dangerSoft, fg: c.danger },
    success: { bg: c.successSoft, fg: c.success },
  };
  const p = palette[variant];
  const minHeight = size === 'lg' ? t.touch.primary : t.touch.min;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading}
      onPress={(e) => {
        if (hapticStyle) haptic[hapticStyle]();
        onPress?.(e);
      }}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight,
          backgroundColor: p.bg,
          borderColor: p.border ?? 'transparent',
          borderWidth: p.border ? StyleSheet.hairlineWidth * 2 : 0,
          borderRadius: t.radius.md,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !t.reduceMotion ? 0.98 : 1 }],
          alignSelf: fullWidth ? 'stretch' : 'auto',
          paddingHorizontal: t.space.lg,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={20} color={p.fg} /> : null}
          <Text variant="headline" style={{ color: p.fg }} numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// İkon butonu: görsel 22–24, dokunma alanı 48
// ---------------------------------------------------------------------------
export function IconButton({
  icon,
  label,
  onPress,
  color,
  active,
  size = 24,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  active?: boolean;
  size?: number;
  disabled?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      hitSlop={4}
      disabled={disabled}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: t.touch.min,
          height: t.touch.min,
          borderRadius: t.radius.pill,
          backgroundColor: active ? t.colors.accentSoft : pressed ? t.colors.surfaceRaised : 'transparent',
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? (active ? t.colors.accentText : t.colors.text)} />
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Kart: tema "Düz / Gradyan" ayarını izler
// ---------------------------------------------------------------------------
export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  padded = true,
  tone = 'default',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  tone?: 'default' | 'accent';
}) {
  const t = useTheme();
  const base: ViewStyle = {
    borderRadius: t.radius.lg,
    padding: padded ? t.space.lg : 0,
    backgroundColor: tone === 'accent' ? t.colors.accentSoft : t.colors.surface,
    borderWidth: t.mode === 'light' ? StyleSheet.hairlineWidth : 0,
    borderColor: t.colors.border,
    overflow: 'hidden',
  };
  const content =
    t.cardStyle === 'gradient' && tone === 'default' ? (
      <LinearGradient colors={[t.colors.gradientFrom, t.colors.gradientTo]} style={[base, style]}>
        {children}
      </LinearGradient>
    ) : (
      <View style={[base, style]}>{children}</View>
    );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed && !t.reduceMotion ? 0.99 : 1 }] })}
    >
      {content}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Rozetler, çipler, segment
// ---------------------------------------------------------------------------
export function Pill({
  label,
  color,
  bg,
  icon,
  accessibilityLabel,
}: {
  label: string;
  color?: string;
  bg?: string;
  icon?: IconName;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: t.space.sm,
        paddingVertical: 3,
        borderRadius: t.radius.pill,
        backgroundColor: bg ?? t.colors.accentSoft,
        alignSelf: 'flex-start',
      }}
    >
      {icon ? <Ionicons name={icon} size={13} color={color ?? t.colors.accentText} /> : null}
      <Text variant="caption" style={{ color: color ?? t.colors.accentText }}>
        {label}
      </Text>
    </View>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.selection();
        onPress();
      }}
      style={({ pressed }) => ({
        minHeight: 40,
        // görsel 40, dikey hitSlop ile 48
        paddingHorizontal: t.space.md,
        borderRadius: t.radius.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: selected ? t.colors.accent : t.colors.surface,
        borderWidth: selected ? 0 : StyleSheet.hairlineWidth * 2,
        borderColor: t.colors.border,
        opacity: pressed ? 0.85 : 1,
      })}
      hitSlop={{ top: 4, bottom: 4 }}
    >
      {icon ? <Ionicons name={icon} size={16} color={selected ? t.colors.onAccent : t.colors.text} /> : null}
      <Text variant="label" style={{ color: selected ? t.colors.onAccent : t.colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ flexDirection: 'row', backgroundColor: t.colors.surfaceRaised, borderRadius: t.radius.md, padding: 4, gap: 4 }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => {
              haptic.selection();
              onChange(o.value);
            }}
            style={{
              flex: 1,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: t.radius.sm,
              backgroundColor: selected ? t.colors.surface : 'transparent',
              paddingHorizontal: 4,
            }}
          >
            <Text variant="label" color={selected ? 'text' : 'textSecondary'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const t = useTheme();
  const v = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height, borderRadius: height, backgroundColor: t.colors.surfaceRaised, overflow: 'hidden' }}
    >
      <View style={{ width: `${v * 100}%`, height, borderRadius: height, backgroundColor: color ?? t.colors.accent }} />
    </View>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: t.space.xl, marginBottom: t.space.sm }}>
      <Text variant="title3" accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={12} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="label" color="accentText">
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  left,
  right,
  onPress,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        paddingVertical: t.space.sm,
        paddingHorizontal: t.space.lg,
        backgroundColor: pressed ? t.colors.surfaceRaised : t.colors.surface,
      })}
    >
      {left}
      <View style={{ flex: 1 }}>
        <Text variant="headline" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" color="textSecondary" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} /> : null)}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Durum ekranları: yükleniyor / hata (yeniden dene) / boş
// ---------------------------------------------------------------------------
export function LoadingState({ label = tr.common.loading }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator color={t.colors.accent} size="large" />
      <Text variant="callout" color="textSecondary" style={{ marginTop: t.space.md }}>
        {label}
      </Text>
    </View>
  );
}

export function ErrorState({ title = tr.common.errorTitle, body = tr.common.errorBody, onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.center, { padding: t.space.xl }]} accessibilityRole="alert">
      <Ionicons name="cloud-offline-outline" size={48} color={t.colors.textMuted} />
      <Text variant="title3" align="center" style={{ marginTop: t.space.md }}>
        {title}
      </Text>
      <Text variant="body" color="textSecondary" align="center" style={{ marginTop: t.space.sm, marginBottom: t.space.xl }}>
        {body}
      </Text>
      {onRetry ? <Button label={tr.common.retry} icon="refresh" onPress={onRetry} fullWidth={false} /> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: { label: string; onPress: () => void } }) {
  const t = useTheme();
  return (
    <View style={[styles.center, { padding: t.space.xl }]}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={32} color={t.colors.accentText} />
      </View>
      <Text variant="title3" align="center" style={{ marginTop: t.space.lg }}>
        {title}
      </Text>
      {body ? (
        <Text variant="body" color="textSecondary" align="center" style={{ marginTop: t.space.sm }}>
          {body}
        </Text>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} style={{ marginTop: t.space.xl }} fullWidth={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
