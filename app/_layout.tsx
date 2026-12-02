import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BadgeToast } from '../components/BadgeToast';
import { ThemeProvider, useTheme } from '../components/theme';
import { ErrorState, LoadingState } from '../components/ui';
import { getServices, servicesSync } from '../features/app/services';
import { runStartup } from '../features/app/startup';
import { useSettings } from '../features/settings/store';
import { dayKey } from '../lib/core/date';
import { tr } from '../lib/i18n/tr';
import { captureError } from '../features/analytics';
import { configureNotifications } from '../notifications/categories';
import { handleNotificationResponse } from '../notifications/responses';
import { listenWidgetInteractions } from '../widgets/sync';

/**
 * Kök düzen: tema, DB hazırlığı, bildirim dinleyicileri (PLAN 3.1).
 * Veritabanı hazır olana kadar yükleniyor, hata olursa "Tekrar dene" gösterilir.
 */
// Açılış görseli, veritabanı hazır olana (veya hata ekranına) kadar kalır; "Yükleniyor" anlık görünmez.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Bootstrap />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Bootstrap() {
  const t = useTheme();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const open = useCallback(
    () =>
      getServices()
        .then(() => setState('ready'))
        .catch((e) => {
          console.error('açılış hatası', e);
          setState('error');
        }),
    [],
  );
  useEffect(() => {
    open();
  }, [open]);
  const load = () => {
    setState('loading');
    open();
  };

  useEffect(() => {
    if (state !== 'loading') SplashScreen.hideAsync().catch(() => undefined);
  }, [state]);

  if (state !== 'ready') {
    return (
      <View style={{ flex: 1, backgroundColor: t.colors.background }}>
        {state === 'loading' ? <LoadingState /> : <ErrorState onRetry={load} />}
      </View>
    );
  }
  return <AppNavigator />;
}

function AppNavigator() {
  const t = useTheme();
  const router = useRouter();
  const onboardingDone = useSettings((s) => s.onboardingDone);

  // Açılış işleri + gün değişiminde (ön plana dönüş) tazeleme
  useEffect(() => {
    if (!onboardingDone) return;
    const s = servicesSync();
    runStartup(s, { registerTasks: true }).catch((e) => console.warn(e));
    let lastDay = dayKey(new Date());
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      const today = dayKey(new Date());
      if (today !== lastDay) lastDay = today;
      runStartup(s).catch((e) => console.warn(e));
    });
    return () => sub.remove();
  }, [onboardingDone]);

  // Bildirimden derin bağlantı (expo-router) + mini sınav cevapları
  useEffect(() => {
    configureNotifications().catch(() => undefined);
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const out = handleNotificationResponse(response, servicesSync());
      if (out.url && useSettings.getState().onboardingDone) router.push(out.url as never);
    };
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      open(r);
      Notifications.clearLastNotificationResponse();
    });
    const widgetSub = listenWidgetInteractions(() => servicesSync());
    return () => {
      sub.remove();
      widgetSub.remove();
    };
  }, [router]);

  const headerOptions = {
    headerShown: true,
    headerTitle: '',
    headerBackTitle: tr.common.back,
    headerShadowVisible: false,
    headerStyle: { backgroundColor: t.colors.background },
    headerTintColor: t.colors.accentText,
  };

  return (
    <>
      <StatusBar style={t.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
        <Stack.Protected guard={onboardingDone}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="word/[id]" options={headerOptions} />
          <Stack.Screen name="dialog/[id]" options={headerOptions} />
          <Stack.Screen name="category/[id]" options={headerOptions} />
          <Stack.Screen name="review/session" options={{ ...headerOptions, headerTitle: tr.review.title, gestureEnabled: false }} />
          <Stack.Screen name="game/[type]" options={{ ...headerOptions, gestureEnabled: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboardingDone}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
      <BadgeToast />
    </>
  );
}

/**
 * Beklenmeyen render hatalarında uygulama çökmez: hata ekranı + "Tekrar dene" (expo-router ErrorBoundary).
 */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  console.error('ekran hatası', error);
  captureError(error);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ErrorBoundaryView onRetry={() => void retry()} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function ErrorBoundaryView({ onRetry }: { onRetry: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ErrorState onRetry={onRetry} />
    </View>
  );
}
