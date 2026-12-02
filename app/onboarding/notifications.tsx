import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { Stepper } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Button, Card, Text } from '../../components/ui';
import { track } from '../../features/analytics';
import { useSettings } from '../../features/settings/store';
import { formatHm, parseHm } from '../../lib/core/date';
import { tr } from '../../lib/i18n/tr';
import { requestPermission } from '../../notifications/categories';

/**
 * 5. Bildirim saatleri ve izin (PLAN 5.3): izin, değeri anlatıldıktan SONRA istenir.
 * Reddedilirse widget ana kanal olarak öne çıkarılır (sonraki adım).
 */
export default function NotificationStep() {
  const t = useTheme();
  const router = useRouter();
  const s = useSettings();
  const [busy, setBusy] = useState(false);

  const allow = async () => {
    setBusy(true);
    const state = await requestPermission().catch(() => 'denied' as const);
    s.set({ notificationPermission: state });
    track('notification_permission', { granted: state === 'granted' });
    setBusy(false);
    router.push('/onboarding/widget');
  };

  return (
    <OnboardingStep
      step={5}
      title={tr.onboarding.notifTitle}
      subtitle={tr.onboarding.notifBody}
      footer={
        <View style={{ gap: t.space.sm }}>
          <Button label={tr.onboarding.notifAllow} icon="notifications-outline" loading={busy} onPress={allow} />
          <Button
            label={tr.onboarding.notifLater}
            variant="ghost"
            onPress={() => {
              track('notification_permission', { granted: false });
              router.push('/onboarding/widget');
            }}
          />
        </View>
      }
    >
      <Card style={{ gap: t.space.md }}>
        {(['sparkles-outline', 'help-circle-outline', 'flame-outline'] as const)
          .map((icon, i) => ({ icon, text: tr.onboarding.notifExamples[i] }))
          .map((n) => (
          <View key={n.text} style={{ flexDirection: 'row', gap: t.space.md, alignItems: 'center' }}>
            <Ionicons name={n.icon} size={22} color={t.colors.accentText} />
            <Text variant="callout" style={{ flex: 1 }}>
              {n.text}
            </Text>
          </View>
        ))}
      </Card>
      <View style={{ marginTop: t.space.xl, gap: t.space.lg }}>
        <Text variant="headline">{tr.settings.notifPerDay}</Text>
        <Stepper label={tr.settings.notifPerDay} value={s.notificationsPerDay} min={0} max={12} onChange={(v) => s.set({ notificationsPerDay: v })} />
        <Text variant="headline">{tr.settings.quietHours}</Text>
        <Stepper label={tr.settings.quietStart} value={parseHm(s.quietStart)} min={18 * 60} max={23 * 60 + 30} step={30} format={(v) => `${tr.settings.quietStart} ${formatHm(v)}`} onChange={(v) => s.set({ quietStart: formatHm(v) })} />
        <Stepper label={tr.settings.quietEnd} value={parseHm(s.quietEnd)} min={5 * 60} max={11 * 60} step={30} format={(v) => `${tr.settings.quietEnd} ${formatHm(v)}`} onChange={(v) => s.set({ quietEnd: formatHm(v) })} />
      </View>
    </OnboardingStep>
  );
}
