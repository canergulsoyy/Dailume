import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, EmptyState, haptic, Text } from '../../components/ui';
import { useOnboarding } from '../../features/onboarding/store';
import { LEVEL_LABEL } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { PLACEMENT_QUESTIONS, scorePlacement } from '../../lib/placement';

/** 15 soruluk yerleştirme testi. Doğru/yanlış gösterilmez (ölçüm amaçlı); "Bilmiyorum" seçeneği var. */
export default function PlacementTest() {
  const t = useTheme();
  const router = useRouter();
  const set = useOnboarding((s) => s.set);
  const [answers, setAnswers] = useState<number[]>([]);
  const index = answers.length;
  const q = PLACEMENT_QUESTIONS[index];

  if (!q) {
    const { level, correct } = scorePlacement(answers);
    return (
      <OnboardingStep
        step={3}
        title={tr.onboarding.testTitle}
        footer={
          <Button
            label={tr.common.continue}
            onPress={() => {
              set({ level });
              router.replace('/onboarding/daily');
            }}
          />
        }
      >
        <EmptyState icon="ribbon-outline" title={tr.onboarding.testResult(LEVEL_LABEL[level])} body={`${correct}/${PLACEMENT_QUESTIONS.length}`} />
      </OnboardingStep>
    );
  }

  const answer = (i: number) => {
    haptic.selection();
    setAnswers((a) => [...a, i]);
  };

  return (
    <OnboardingStep step={3} title={tr.onboarding.testQuestion(index + 1, PLACEMENT_QUESTIONS.length)} footer={<Button label={tr.onboarding.dontKnow} variant="ghost" onPress={() => answer(-1)} />}>
      <Card style={{ alignItems: 'center', paddingVertical: t.space.xxl, marginBottom: t.space.xl }}>
        <Text variant="display" align="center">
          {q.word}
        </Text>
      </Card>
      <View style={{ gap: t.space.md }}>
        {q.options.map((o, i) => (
          <Button key={o} label={o} variant="ghost" onPress={() => answer(i)} hapticStyle={null} />
        ))}
      </View>
    </OnboardingStep>
  );
}
