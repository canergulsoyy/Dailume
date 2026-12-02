import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Screen } from '../../components/Screen';
import { SettingSection } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Icon, IconName, ListRow, Text } from '../../components/ui';
import { contentVersion } from '../../db/client';
import { lastStartupMs } from '../../features/app/perf';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';

export default function SettingsIndex() {
  const t = useTheme();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  const [startup] = useState(lastStartupMs);
  const row = (icon: IconName, title: string, href: string) => (
    <ListRow title={title} left={<Icon name={icon} color={t.colors.accentText} />} onPress={() => router.push(href as never)} />
  );
  return (
    <Screen edges={[]}>
      <SettingSection>
        {row('color-palette-outline', tr.settings.appearance, '/settings/appearance')}
        {row('school-outline', tr.settings.learning, '/settings/learning')}
        {row('notifications-outline', tr.settings.notifications, '/settings/notifications')}
        {row('apps-outline', tr.settings.widget, '/settings/widget')}
        {row('volume-medium-outline', tr.settings.audio, '/settings/audio')}
      </SettingSection>
      <SettingSection>
        {row('information-circle-outline', tr.settings.about, '/settings/about')}
        {row('shield-checkmark-outline', tr.settings.privacy, '/settings/privacy')}
        <ListRow title={tr.settings.resetOnboarding} left={<Icon name="refresh-outline" color={t.colors.accentText} />} onPress={() => set({ onboardingDone: false })} />
      </SettingSection>
      <Text variant="footnote" color="textMuted" align="center">
        {tr.settings.version(Constants.expoConfig?.version ?? '1.0.0', String(contentVersion()))}
      </Text>
      {startup !== null ? (
        <Text variant="footnote" color="textMuted" align="center">
          {tr.settings.startup(startup)}
        </Text>
      ) : null}
    </Screen>
  );
}
