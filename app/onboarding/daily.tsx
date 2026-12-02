import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, Text } from '../../components/ui';
import { useOnboarding } from '../../features/onboarding/store';
import { tr } from '../../lib/i18n/tr';

const OPTIONS = [3, 5, 10, 15];

/** 4. Günlük kelime hedefi (3 / 5 / 10 / 15); varsayılan 5 (PLAN 1). */
export default function DailyStep() {
  const t = useTheme();
  const router = useRouter();
  const value = useOnboarding((s) => s.dailyNewWords);
  const set = useOnboarding((s) => s.set);
  return (
    <OnboardingStep step={4} title={tr.onboarding.dailyTitle} subtitle={tr.onboarding.dailyHint} footer={<Button label={tr.common.continue} onPress={() => router.push('/onboarding/notifications')} />}>
      <View style={{ gap: t.space.md }} accessibilityRole="radiogroup">
        {OPTIONS.map((n) => {
          const selected = n === value;
          return (
            <Card key={n} tone={selected ? 'accent' : 'default'} onPress={() => set({ dailyNewWords: n })} accessibilityLabel={`${tr.onboarding.dailyOption(n)}, ${tr.onboarding.dailyDesc[n]}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
                <Text variant="title3" style={{ flex: 1 }}>
                  {tr.onboarding.dailyOption(n)}
                </Text>
                <Text variant="footnote" color="textSecondary">
                  {tr.onboarding.dailyDesc[n]}
                </Text>
                <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? t.colors.accentText : t.colors.textMuted} />
              </View>
            </Card>
          );
        })}
      </View>
    </OnboardingStep>
  );
}
