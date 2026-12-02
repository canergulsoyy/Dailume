import { ReactNode } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { tr } from '../lib/i18n/tr';
import { useTheme } from './theme';
import { haptic, Text } from './ui';

/** Ayar satırları: başlık + açıklama + kontrol. Tüm satır dokunulabilir (≥ 56dp). */

export function SettingSection({ title, children, footer }: { title?: string; children: ReactNode; footer?: string }) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: t.space.xl }}>
      {title ? (
        <Text variant="label" color="textSecondary" style={{ marginBottom: t.space.sm, marginLeft: t.space.xs }} accessibilityRole="header">
          {title.toUpperCase()}
        </Text>
      ) : null}
      <View style={{ borderRadius: t.radius.lg, backgroundColor: t.colors.surface, overflow: 'hidden' }}>{children}</View>
      {footer ? (
        <Text variant="footnote" color="textSecondary" style={{ marginTop: t.space.sm, marginHorizontal: t.space.xs }}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export function SettingBlock({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ padding: t.space.lg, gap: t.space.sm, borderBottomWidth: 0.5, borderBottomColor: t.colors.border }}>
      <Text variant="headline">{title}</Text>
      {description ? (
        <Text variant="footnote" color="textSecondary">
          {description}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function SwitchRow({ title, description, value, onChange }: { title: string; description?: string; value: boolean; onChange: (v: boolean) => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={() => {
        haptic.selection();
        onChange(!value);
      }}
      style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: t.space.md, padding: t.space.lg, borderBottomWidth: 0.5, borderBottomColor: t.colors.border }}
    >
      <View style={{ flex: 1 }}>
        <Text variant="headline">{title}</Text>
        {description ? (
          <Text variant="footnote" color="textSecondary">
            {description}
          </Text>
        ) : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: t.colors.accent, false: t.colors.border }} thumbColor={t.colors.surface} importantForAccessibility="no" />
    </Pressable>
  );
}

/** Değer adımlayıcı: - [değer] + (kaydırıcı yerine; tek elle ve ekran okuyucuyla kolay) */
export function Stepper({ value, min, max, step = 1, format, onChange, label }: { value: number; min: number; max: number; step?: number; format?: (v: number) => string; onChange: (v: number) => void; label: string }) {
  const t = useTheme();
  const btn = (delta: number, icon: string, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta > 0 ? tr.a11y.increase(label) : tr.a11y.decrease(label)}
      disabled={disabled}
      onPress={() => {
        haptic.selection();
        onChange(Math.min(max, Math.max(min, value + delta)));
      }}
      style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accentSoft, opacity: disabled ? 0.4 : 1 }}
    >
      <Text variant="title2" color="accentText">
        {icon}
      </Text>
    </Pressable>
  );
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format ? format(value) : String(value) }} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.lg }}>
      {btn(-step, '−', value <= min)}
      <Text variant="title3" style={{ minWidth: 96, textAlign: 'center' }}>
        {format ? format(value) : value}
      </Text>
      {btn(step, '+', value >= max)}
    </View>
  );
}
