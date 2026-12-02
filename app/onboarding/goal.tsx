import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, IconName, Text } from '../../components/ui';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../features/onboarding/store';
import { Goal } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';

const ICONS: Record<Goal, IconName> = { work: 'briefcase-outline', travel: 'airplane-outline', exam: 'school-outline', general: 'chatbubbles-outline' };

/** 2. Hedef: iş, seyahat, sınav, genel */
export default function GoalStep() {
  const t = useTheme();
  const router = useRouter();
  const goal = useOnboarding((s) => s.goal);
  const set = useOnboarding((s) => s.set);
  return (
    <OnboardingStep step={2} title={tr.onboarding.goalTitle} footer={<Button label={tr.common.continue} onPress={() => router.push('/onboarding/level')} />}>
      <View style={{ gap: t.space.md }} accessibilityRole="radiogroup">
        {(Object.keys(tr.goals) as Goal[]).map((g) => {
          const selected = g === goal;
          return (
            <Card key={g} tone={selected ? 'accent' : 'default'} onPress={() => set({ goal: g })} accessibilityLabel={`${tr.goals[g]}, ${tr.goalsDesc[g]}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
                <Ionicons name={ICONS[g]} size={26} color={t.colors.accentText} />
                <View style={{ flex: 1 }}>
                  <Text variant="headline">{tr.goals[g]}</Text>
                  <Text variant="footnote" color="textSecondary">
                    {tr.goalsDesc[g]}
                  </Text>
                </View>
                <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? t.colors.accentText : t.colors.textMuted} />
              </View>
            </Card>
          );
        })}
      </View>
    </OnboardingStep>
  );
}
