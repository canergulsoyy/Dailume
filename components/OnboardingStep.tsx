import { ReactNode } from 'react';
import { View } from 'react-native';
import { Screen } from './Screen';
import { useTheme } from './theme';
import { ProgressBar, Text } from './ui';

/** Onboarding adım kabuğu: üstte ilerleme, başlık; eylem butonları altta (başparmak bölgesi). */
export function OnboardingStep({ step, total = 7, title, subtitle, children, footer }: { step: number; total?: number; title: string; subtitle?: string; children?: ReactNode; footer: ReactNode }) {
  const t = useTheme();
  return (
    <Screen edges={['top', 'bottom']} footer={footer}>
      <ProgressBar value={step / total} height={6} />
      <View style={{ marginTop: t.space.xl, marginBottom: t.space.xl, gap: t.space.sm }}>
        <Text variant="title1" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body" color="textSecondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </Screen>
  );
}
