import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { OnboardingStep } from '../../components/OnboardingStep';
import { useTheme } from '../../components/theme';
import { Button, Card, Text } from '../../components/ui';
import { WidgetGuide } from '../../components/WidgetGuide';
import { track } from '../../features/analytics';
import { useSettings } from '../../features/settings/store';
import { tr } from '../../lib/i18n/tr';

/** 6. Widget ekleme rehberi (iOS ve Android için ayrı adımlar). Bildirim reddedildiyse ana kanal vurgulanır. */
export default function WidgetStep() {
  const t = useTheme();
  const router = useRouter();
  const permission = useSettings((s) => s.notificationPermission);
  const set = useSettings((s) => s.set);
  return (
    <OnboardingStep
      step={6}
      title={tr.onboarding.widgetTitle}
      subtitle={tr.onboarding.widgetBody}
      footer={
        <View style={{ gap: t.space.sm }}>
          <Button
            label={tr.onboarding.widgetDone}
            icon="checkmark"
            onPress={() => {
              set({ widgetAdded: true });
              track('widget_added');
              router.push('/onboarding/first');
            }}
          />
          <Button label={tr.common.skip} variant="ghost" onPress={() => router.push('/onboarding/first')} />
        </View>
      }
    >
      {permission !== 'granted' ? (
        <Card tone="accent" style={{ marginBottom: t.space.lg }}>
          <Text variant="callout">{tr.onboarding.widgetNotifOff}</Text>
        </Card>
      ) : null}
      <WidgetGuide />
    </OnboardingStep>
  );
}
