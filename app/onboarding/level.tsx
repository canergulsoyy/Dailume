import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, Text } from '../../components/ui';
import { useOnboarding } from '../../features/onboarding/store';
import { CefrLevel } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';

const LEVELS: CefrLevel[] = ['preA1', 'A1', 'A2'];

/** 3. Seviye seçimi veya 15 soruluk yerleştirme testi */
export default function LevelStep() {
  const t = useTheme();
  const router = useRouter();
  const level = useOnboarding((s) => s.level);
  const set = useOnboarding((s) => s.set);
  return (
    <OnboardingStep step={3} title={tr.onboarding.levelTitle} footer={<Button label={tr.common.continue} onPress={() => router.push('/onboarding/daily')} />}>
      <View style={{ gap: t.space.md }}>
        <Card tone="accent" onPress={() => router.push('/onboarding/placement')} accessibilityLabel={`${tr.onboarding.levelTest}, ${tr.onboarding.levelTestDesc}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
            <Ionicons name="clipboard-outline" size={26} color={t.colors.accentText} />
            <View style={{ flex: 1 }}>
              <Text variant="headline">{tr.onboarding.levelTest}</Text>
              <Text variant="footnote" color="textSecondary">
                {tr.onboarding.levelTestDesc}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={t.colors.accentText} />
          </View>
        </Card>
        {LEVELS.map((l) => {
          const selected = l === level;
          return (
            <Card key={l} tone={selected ? 'accent' : 'default'} onPress={() => set({ level: l })} accessibilityLabel={tr.levels[l]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
                <Text variant="headline" style={{ flex: 1 }}>
                  {tr.levels[l]}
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
