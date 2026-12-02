import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { Screen } from '../../components/Screen';
import { SettingBlock, SettingSection, Stepper } from '../../components/SettingRow';
import { Button, Card, Text } from '../../components/ui';
import { servicesSync } from '../../features/app/services';
import { useSettings } from '../../features/settings/store';
import { formatHm, parseHm } from '../../lib/core/date';
import { tr } from '../../lib/i18n/tr';
import { getPermissionState, requestPermission } from '../../notifications/categories';
import { rescheduleNotifications } from '../../notifications/schedule';

/** Bildirim ayarları (PLAN 5.3): günlük sayı (0–12, varsayılan 4), sessiz saatler (22:30–08:00). */
export default function NotificationSettings() {
  const s = useSettings();
  const [permission, setPermission] = useState(s.notificationPermission);
  const [planned, setPlanned] = useState<number | null>(null);

  useEffect(() => {
    getPermissionState().then(setPermission).catch(() => undefined);
  }, []);

  // Ayar değişince 3 günlük plan yeniden kurulur
  useEffect(() => {
    const id = setTimeout(() => {
      rescheduleNotifications(servicesSync()).then(setPlanned);
    }, 400);
    return () => clearTimeout(id);
  }, [s.notificationsPerDay, s.quietStart, s.quietEnd, permission]);

  return (
    <Screen edges={[]}>
      {permission !== 'granted' ? (
        <Card tone="accent" style={{ marginBottom: 24, gap: 12 }}>
          <Text variant="body">{tr.settings.notifPermissionDenied}</Text>
          {permission === 'unknown' ? (
            <Button label={tr.onboarding.notifAllow} onPress={async () => setPermission(await requestPermission())} />
          ) : (
            <Button label={tr.settings.openSystemSettings} variant="secondary" onPress={() => Linking.openSettings()} />
          )}
        </Card>
      ) : null}
      <SettingSection footer={planned !== null && permission === 'granted' ? tr.settings.notifPlanned(planned) : undefined}>
        <SettingBlock title={tr.settings.notifPerDay}>
          <Stepper label={tr.settings.notifPerDay} value={s.notificationsPerDay} min={0} max={12} onChange={(v) => s.set({ notificationsPerDay: v })} />
        </SettingBlock>
        <SettingBlock title={tr.settings.quietHours}>
          <Stepper
            label={`${tr.settings.quietHours} ${tr.settings.quietStart}`}
            value={parseHm(s.quietStart)}
            min={18 * 60}
            max={23 * 60 + 30}
            step={30}
            format={(v) => `${tr.settings.quietStart} ${formatHm(v)}`}
            onChange={(v) => s.set({ quietStart: formatHm(v) })}
          />
          <Stepper
            label={`${tr.settings.quietHours} ${tr.settings.quietEnd}`}
            value={parseHm(s.quietEnd)}
            min={5 * 60}
            max={11 * 60}
            step={30}
            format={(v) => `${tr.settings.quietEnd} ${formatHm(v)}`}
            onChange={(v) => s.set({ quietEnd: formatHm(v) })}
          />
        </SettingBlock>
      </SettingSection>
    </Screen>
  );
}
