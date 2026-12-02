import { Screen } from '../../components/Screen';
import { SettingSection } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Card, ListRow, Text } from '../../components/ui';
import { tr } from '../../lib/i18n/tr';

/**
 * Hakkında / Lisanslar (PLAN 4.1, 8.3). Atıf listesi content-pipeline/LICENSES.md ile birebir eşleşmelidir:
 * yalnızca içerikte GERÇEKTEN kullanılan dış kaynaklar burada listelenir.
 */
const SOURCES: { name: string; license: string }[] = [];

export default function About() {
  const t = useTheme();
  return (
    <Screen edges={[]}>
      <Card style={{ marginBottom: t.space.xl }}>
        <Text variant="title3">{tr.appName}</Text>
        <Text variant="body" color="textSecondary" style={{ marginTop: t.space.sm }}>
          {tr.about.body}
        </Text>
      </Card>
      <SettingSection title={tr.about.sources} footer={tr.about.contentNote}>
        {SOURCES.length === 0 ? (
          <ListRow title={tr.about.noExternalSources} />
        ) : (
          SOURCES.map((src) => <ListRow key={src.name} title={src.name} subtitle={src.license} />)
        )}
        <ListRow title={tr.about.tts} />
      </SettingSection>
    </Screen>
  );
}
