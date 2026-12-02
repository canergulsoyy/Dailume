import { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { SettingBlock, SettingSection } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Chip, Segmented } from '../../components/ui';
import { servicesSync } from '../../features/app/services';
import { CefrLevel, Goal } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { syncWidget } from '../../widgets/sync';

const LEVEL_OPTIONS: CefrLevel[] = ['preA1', 'A1', 'A2'];
const DAILY = [3, 5, 10, 15];

/** Öğrenme profili: seviye (sonradan değiştirilebilir, PLAN 1.3), hedef, günlük yeni kelime. */
export default function LearningSettings() {
  const t = useTheme();
  const s = servicesSync();
  const [profile, setProfile] = useState(() => s.user.getProfile() ?? s.user.upsertProfile({}));
  const update = (patch: Parameters<typeof s.user.upsertProfile>[0]) => {
    const p = s.user.upsertProfile(patch);
    setProfile(p);
    // Bugünkü paket yeni ayarlarla yeniden üretilir (deterministik: aynı girdiler -> aynı paket).
    s.learning.ensureDailyPack(undefined, { force: true });
    syncWidget(s, new Date(), { recordSeen: false });
  };
  return (
    <Screen edges={[]}>
      <SettingSection footer={tr.settings.learningFooter}>
        <SettingBlock title={tr.settings.level}>
          <View style={{ gap: t.space.sm }}>
            {LEVEL_OPTIONS.map((l) => (
              <Chip key={l} label={tr.levels[l]} selected={profile.level === l} onPress={() => update({ level: l })} />
            ))}
          </View>
        </SettingBlock>
        <SettingBlock title={tr.settings.goal}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
            {(Object.keys(tr.goals) as Goal[]).map((g) => (
              <Chip key={g} label={tr.goals[g]} selected={profile.goal === g} onPress={() => update({ goal: g })} />
            ))}
          </View>
        </SettingBlock>
        <SettingBlock title={tr.settings.dailyWords}>
          <Segmented value={profile.dailyNewWords} onChange={(v) => update({ dailyNewWords: v })} options={DAILY.map((n) => ({ value: n, label: String(n) }))} />
        </SettingBlock>
      </SettingSection>
    </Screen>
  );
}
