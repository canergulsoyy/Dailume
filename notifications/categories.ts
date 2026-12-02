import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { tr } from '../lib/i18n/tr';

/**
 * Bildirim kanalı, ön plan davranışı ve eylem butonlu kategoriler (PLAN 5.3).
 * Mini sınav şıkları her bildirimde farklı olduğu için kategori bildirim başına
 * (quiz_0, quiz_1, ...) yeniden tanımlanır. Kimliklerde ':' ve '-' kullanılmaz.
 */

export const CHANNEL_ID = 'daily';
export const QUIZ_ACTION_PREFIX = 'opt_';

let configured = false;

export async function configureNotifications() {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: tr.notifications.channelName,
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 120],
      lightColor: '#0B63B6',
    }).catch(() => undefined);
  }
}

export async function setQuizCategory(identifier: string, options: [string, string]) {
  await Notifications.setNotificationCategoryAsync(
    identifier,
    options.map((title, i) => ({
      identifier: `${QUIZ_ACTION_PREFIX}${i}`,
      buttonTitle: title,
      // Cevap uygulama açılmadan işlenir (PLAN 5.3)
      options: { opensAppToForeground: false },
    })),
  );
}

/**
 * Artık kullanılmayan mini sınav kategorilerini siler. Kurulu planda veya bildirim merkezinde
 * hâlâ duran bir bildirimin kategorisi korunur (butonları bozulmasın).
 */
export async function pruneQuizCategories(inUse: Set<string>) {
  const [cats, presented] = await Promise.all([
    Notifications.getNotificationCategoriesAsync().catch(() => []),
    Notifications.getPresentedNotificationsAsync().catch(() => []),
  ]);
  for (const p of presented) {
    const c = p.request.content.categoryIdentifier;
    if (c) inUse.add(c);
  }
  await Promise.all(
    cats
      .filter((c) => c.identifier.startsWith('quiz_') && !inUse.has(c.identifier))
      .map((c) => Notifications.deleteNotificationCategoryAsync(c.identifier).catch(() => false)),
  );
}

export type PermissionState = 'granted' | 'denied' | 'unknown';

export async function getPermissionState(): Promise<PermissionState> {
  const s = await Notifications.getPermissionsAsync();
  if (s.granted || s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return s.canAskAgain ? 'unknown' : 'denied';
}

/** Onboarding sonunda, değeri anlatıldıktan sonra istenir (PLAN 5.3). */
export async function requestPermission(): Promise<PermissionState> {
  await configureNotifications();
  const s = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return s.granted || s.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ? 'granted' : 'denied';
}
