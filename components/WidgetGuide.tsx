import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { tr } from '../lib/i18n/tr';
import { useTheme } from './theme';
import { Card, Text } from './ui';

/**
 * Widget ekleme rehberi (PLAN 5.12 adım 6): iOS ve Android için ayrı, sırayla vurgulanan
 * (animasyonlu) adımlar. "Animasyonları azalt" açıkken adımlar statik gösterilir.
 */
export function WidgetGuide() {
  const t = useTheme();
  const steps = Platform.OS === 'ios' ? tr.onboarding.iosSteps : tr.onboarding.androidSteps;
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (t.reduceMotion) return;
    const id = setInterval(() => setActive((a) => (a + 1) % steps.length), 1800);
    return () => clearInterval(id);
  }, [steps.length, t.reduceMotion]);
  return (
    <View style={{ gap: t.space.sm }}>
      {steps.map((step, i) => {
        const on = t.reduceMotion || i === active;
        return (
          <Animated.View key={step} entering={t.reduceMotion ? undefined : FadeIn.delay(i * 120)}>
            <Card tone={on ? 'accent' : 'default'} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.colors.accent : t.colors.surfaceRaised }}>
                <Text variant="label" style={{ color: on ? t.colors.onAccent : t.colors.text }}>
                  {i + 1}
                </Text>
              </View>
              <Text variant="body" style={{ flex: 1 }}>
                {step}
              </Text>
            </Card>
          </Animated.View>
        );
      })}
    </View>
  );
}
