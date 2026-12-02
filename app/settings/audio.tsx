import { Screen } from '../../components/Screen';
import { SettingBlock, SettingSection, SwitchRow } from '../../components/SettingRow';
import { Segmented } from '../../components/ui';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';

export default function AudioSettings() {
  const s = useSettings();
  return (
    <Screen edges={[]}>
      <SettingSection footer={tr.settings.audioFooter}>
        <SettingBlock title={tr.settings.accent2}>
          <Segmented
            value={s.audioAccent}
            onChange={(v) => s.set({ audioAccent: v })}
            options={[
              { value: 'us', label: tr.word.us },
              { value: 'uk', label: tr.word.uk },
            ]}
          />
        </SettingBlock>
        <SwitchRow title={tr.settings.autoPlay} value={s.autoPlayAudio} onChange={(v) => s.set({ autoPlayAudio: v })} />
      </SettingSection>
    </Screen>
  );
}
