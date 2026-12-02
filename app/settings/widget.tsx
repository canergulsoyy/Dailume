import { Screen } from '../../components/Screen';
import { SettingBlock, SettingSection, SwitchRow } from '../../components/SettingRow';
import { Segmented } from '../../components/ui';
import { WidgetGuide } from '../../components/WidgetGuide';
import { servicesSync } from '../../features/app/services';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';
import { syncWidget } from '../../widgets/sync';

const INTERVALS = [60, 90, 120, 180];

/** Widget ayarları (PLAN 5.2): varyant (Kelime / Cümle / Mini sınav), kart sıklığı, görünüm. */
export default function WidgetSettings() {
  const s = useSettings();
  const update = (patch: Parameters<typeof s.set>[0]) => {
    s.set(patch);
    setTimeout(() => syncWidget(servicesSync(), new Date(), { recordSeen: false }), 0);
  };
  return (
    <Screen edges={[]}>
      <SettingSection footer={tr.settings.widgetFooter}>
        <SettingBlock title={tr.settings.widgetVariant}>
          <Segmented
            value={s.widgetVariant}
            onChange={(v) => update({ widgetVariant: v })}
            options={[
              { value: 'word', label: tr.settings.variantWord },
              { value: 'sentence', label: tr.settings.variantSentence },
              { value: 'quiz', label: tr.settings.variantQuiz },
            ]}
          />
        </SettingBlock>
        <SettingBlock title={tr.settings.widgetInterval} description={tr.settings.widgetIntervalDesc}>
          <Segmented value={s.widgetIntervalMinutes} onChange={(v) => update({ widgetIntervalMinutes: v })} options={INTERVALS.map((m) => ({ value: m, label: tr.settings.intervalShort(m) }))} />
        </SettingBlock>
        <SwitchRow title={tr.settings.widgetAccent} description={tr.settings.widgetPlain} value={s.widgetUseAccent} onChange={(v) => update({ widgetUseAccent: v })} />
        <SwitchRow title={tr.settings.widgetOnHome} description={tr.settings.widgetOnHomeDesc} value={s.widgetAdded} onChange={(v) => s.set({ widgetAdded: v })} />
      </SettingSection>
      <SettingSection title={tr.settings.widgetGuide}>
        <SettingBlock title={tr.onboarding.widgetTitle} description={tr.onboarding.widgetBody}>
          <WidgetGuide />
        </SettingBlock>
      </SettingSection>
    </Screen>
  );
}
