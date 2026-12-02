import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { getServices } from '../features/app/services';
import { handleNotificationResponse, processPendingQuizAnswers } from '../notifications/responses';
import { rescheduleNotifications } from '../notifications/schedule';
import { syncWidget } from '../widgets/sync';

/**
 * Arka plan işleri (PLAN 2.1 expo-background-task):
 * - Periyodik tazeleme: günlük paket (gece yarısı yenilenir), Android widget kartı, 3 günlük bildirim planı.
 * - Bildirim eylemleri: uygulama arka planda/kapalıyken mini sınav cevabı.
 *
 * Görevler modül düzeyinde tanımlanmalıdır; bu dosya index.ts giriş noktasında içe aktarılır.
 */

export const REFRESH_TASK = 'dailume.refresh';
export const NOTIFICATION_TASK = 'dailume.notification-response';

TaskManager.defineTask(REFRESH_TASK, async () => {
  try {
    const s = await getServices();
    processPendingQuizAnswers(s);
    s.learning.ensureDailyPack();
    syncWidget(s, new Date());
    await rescheduleNotifications(s);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('arka plan tazeleme başarısız', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

TaskManager.defineTask<Notifications.NotificationTaskPayload>(NOTIFICATION_TASK, async ({ data, error }) => {
  if (error || !data || !('actionIdentifier' in data)) return Notifications.BackgroundNotificationTaskResult.NoData;
  let services = null;
  try {
    services = await getServices();
  } catch {
    // DB açılamadı: cevap kuyruğa alınır (handleNotificationResponse içinde)
  }
  handleNotificationResponse(data, services);
  if (services) syncWidget(services, new Date());
  return Notifications.BackgroundNotificationTaskResult.NewData;
});

export async function registerBackgroundTasks() {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Available && !(await TaskManager.isTaskRegisteredAsync(REFRESH_TASK))) {
      // Android'de en sık ~15 dk; iOS'ta zamanlamayı sistem belirler (PLAN 2.2 madde 4).
      await BackgroundTask.registerTaskAsync(REFRESH_TASK, { minimumInterval: 30 });
    }
  } catch (e) {
    console.warn('arka plan görevi kaydedilemedi', e);
  }
  try {
    await Notifications.registerTaskAsync(NOTIFICATION_TASK);
  } catch {
    // Platform desteklemiyorsa ön plan dinleyicisi yeterli
  }
}
