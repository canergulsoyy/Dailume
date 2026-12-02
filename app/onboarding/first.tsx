import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, Text } from '../../components/ui';
import { track } from '../../features/analytics';
import { servicesSync } from '../../features/app/services';
import { useOnboarding } from '../../features/onboarding/store';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';

/** 7. İlk 5 kelime ile ilk mini oturum: profil kaydedilir, ilk günlük paket üretilir. */
export default function FirstSession() {
  const t = useTheme();
  const router = useRouter();
  const draft = useOnboarding();
  const setSettings = useSettings((s) => s.set);

  const words = useMemo(() => {
    const s = servicesSync();
    s.user.upsertProfile({ level: draft.level, goal: draft.goal, dailyNewWords: draft.dailyNewWords });
    const pack = s.learning.ensureDailyPack(undefined, { force: true });
    return s.content.getWordsByIds(pack.newWordIds).slice(0, 5);
  }, [draft.level, draft.goal, draft.dailyNewWords]);

  const start = () => {
    track('onboarding_completed', { level: draft.level, goal: draft.goal, daily: draft.dailyNewWords });
    setSettings({ onboardingDone: true });
    const ids = words.map((w) => w.id);
    router.replace('/');
    if (ids.length) setTimeout(() => router.push({ pathname: '/word/[id]', params: { id: ids[0], ids: ids.join(',') } }), 50);
  };

  return (
    <OnboardingStep step={7} title={tr.onboarding.firstSessionTitle} subtitle={tr.onboarding.firstSessionBody} footer={<Button label={tr.onboarding.firstSessionCta} icon="play" onPress={start} />}>
      <View style={{ gap: t.space.sm }}>
        {words.map((w) => (
          <Card key={w.id} style={{ flexDirection: 'row', alignItems: 'baseline', gap: t.space.md }}>
            <Text variant="title3">{w.headword}</Text>
            <Text variant="callout" color="accentText" style={{ flex: 1 }}>
              {w.trPronunciation}
            </Text>
          </Card>
        ))}
      </View>
    </OnboardingStep>
  );
}
