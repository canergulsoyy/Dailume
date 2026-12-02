import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { SettingBlock, SettingSection, SwitchRow } from '../../components/SettingRow';
import { useTheme } from '../../components/theme';
import { Card, haptic, Segmented, Text } from '../../components/ui';
import { servicesSync } from '../../features/app/services';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';
import { ACCENTS, AccentName } from '../../lib/theme/tokens';
import { syncWidget } from '../../widgets/sync';

/** Tema ayarları (PLAN 5.11): mod, 6 vurgu paleti, yazı boyutu, kart stili, animasyonları azalt. */
export default function AppearanceSettings() {
  const t = useTheme();
  const s = useSettings();
  const update = (patch: Parameters<typeof s.set>[0]) => {
    s.set(patch);
    // Widget uygulama vurgu rengini izler
    setTimeout(() => syncWidget(servicesSync(), new Date(), { recordSeen: false }), 0);
  };
  return (
    <Screen edges={[]}>
      <SettingSection>
        <SettingBlock title={tr.settings.theme}>
          <Segmented
            value={s.theme}
            onChange={(v) => update({ theme: v })}
            options={[
              { value: 'light', label: tr.settings.themeLight },
              { value: 'dark', label: tr.settings.themeDark },
              { value: 'system', label: tr.settings.themeSystem },
            ]}
          />
        </SettingBlock>
        <SettingBlock title={tr.settings.accent}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.md }} accessibilityRole="radiogroup">
            {(Object.keys(ACCENTS) as AccentName[]).map((name) => {
              const selected = s.accent === name;
              const color = ACCENTS[name][t.mode].accent;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={ACCENTS[name].nameTr}
                  onPress={() => {
                    haptic.selection();
                    update({ accent: name });
                  }}
                  style={{ alignItems: 'center', gap: 4, width: 72 }}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderWidth: selected ? 3 : 0, borderColor: t.colors.text }}>
                    {selected ? <Ionicons name="checkmark" size={22} color={ACCENTS[name][t.mode].onAccent} /> : null}
                  </View>
                  <Text variant="caption" color={selected ? 'text' : 'textSecondary'}>
                    {ACCENTS[name].nameTr}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SettingBlock>
        <SettingBlock title={tr.settings.fontSize}>
          <Segmented
            value={s.fontSize}
            onChange={(v) => update({ fontSize: v })}
            options={[
              { value: 'small', label: tr.settings.fontSmall },
              { value: 'normal', label: tr.settings.fontNormal },
              { value: 'large', label: tr.settings.fontLarge },
            ]}
          />
        </SettingBlock>
        <SettingBlock title={tr.settings.cardStyle}>
          <Segmented
            value={s.cardStyle}
            onChange={(v) => update({ cardStyle: v })}
            options={[
              { value: 'flat', label: tr.settings.cardFlat },
              { value: 'gradient', label: tr.settings.cardGradient },
            ]}
          />
        </SettingBlock>
        <SwitchRow title={tr.settings.reduceMotion} description={tr.settings.reduceMotionDesc} value={s.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
      </SettingSection>
      {/* Önizleme */}
      <Card>
        <Text variant="caption" color="textMuted">
          {tr.word.pronunciation}
        </Text>
        <Text variant="title1">commute</Text>
        <Text variant="title3" color="accentText">
          kı-MYUUT
        </Text>
        <Text variant="body" color="textSecondary">
          işe gidip gelmek
        </Text>
      </Card>
    </Screen>
  );
}
