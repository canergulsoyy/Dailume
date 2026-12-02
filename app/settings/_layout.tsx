import { Stack } from 'expo-router';
import { useTheme } from '../../components/theme';
import { tr } from '../../lib/i18n/tr';

export default function SettingsLayout() {
  const t = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: t.colors.background },
        headerTintColor: t.colors.accentText,
        headerTitleStyle: { color: t.colors.text },
        headerBackTitle: tr.common.back,
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: tr.settings.title }} />
      <Stack.Screen name="appearance" options={{ title: tr.settings.appearance }} />
      <Stack.Screen name="learning" options={{ title: tr.settings.learning }} />
      <Stack.Screen name="notifications" options={{ title: tr.settings.notifications }} />
      <Stack.Screen name="widget" options={{ title: tr.settings.widget }} />
      <Stack.Screen name="audio" options={{ title: tr.settings.audio }} />
      <Stack.Screen name="about" options={{ title: tr.about.title }} />
      <Stack.Screen name="privacy" options={{ title: tr.privacy.title }} />
    </Stack>
  );
}
