import { Screen } from '../../components/Screen';
import { SettingSection, SwitchRow } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Card, Text } from '../../components/ui';
import { setAnalyticsConsent } from '../../features/analytics';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';

/**
 * Gizlilik ve KVKK (PLAN 8.3): aydınlatma metni özeti + analitik için açık rıza.
 * Not: Bu metin bir taslaktır; yayın öncesi hukuki inceleme gerekir.
 */

export default function Privacy() {
  const t = useTheme();
  const consent = useSettings((s) => s.analyticsConsent);
  return (
    <Screen edges={[]}>
      <SettingSection>
        <SwitchRow title={tr.settings.analytics} description={tr.settings.analyticsDesc} value={!!consent} onChange={setAnalyticsConsent} />
      </SettingSection>
      <Card style={{ gap: t.space.md }}>
        <Text variant="headline">{tr.privacy.kvkkTitle}</Text>
        {tr.privacy.kvkk.map((p) => (
          <Text key={p} variant="callout" color="textSecondary">
            {p}
          </Text>
        ))}
      </Card>
    </Screen>
  );
}
