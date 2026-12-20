import { Platform } from 'react-native';
import { isExpoGo } from '@/lib/runtime/isExpoGo';
import { log } from '@/lib/log';
import { API_BASE_URL } from '@/constants/api';
import AsyncStorageStatic from '@react-native-async-storage/async-storage';
import {
  getNotificationPreferences,
  evaluateNotificationAlertBehavior,
} from '@/lib/notifications/notificationPreferences';

export const DEFAULT_NOTIFICATION_CHANNEL_ID = 'default';
export const FCM_FALLBACK_CHANNEL_ID = 'fcm_fallback_notification_channel';

const SCOPE = 'Push';

let handlerConfigured = false;
let channelsConfigured = false;

async function getNotificationsModule() {
  return import('expo-notifications');
}

export async function ensureNotificationHandler(): Promise<void> {
  if (handlerConfigured) return;

  const Notifications = await getNotificationsModule();
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data;
      const scheduleId = data?.relatedScheduleItemId || data?.id;
      const petId = data?.petId;

      if (scheduleId && petId) {
        try {
          let isMuted = false;
          let scheduleFound = false;

          // 1. Check local database/cache first
          const localCacheStr = await AsyncStorageStatic.getItem(`@today_schedule_cache_${petId}`);
          if (localCacheStr) {
            try {
              const schedulesObj = JSON.parse(localCacheStr);
              const allScheds = Object.values(schedulesObj).flat() as any[];
              const sched = allScheds.find((s: any) => String(s._id || s.id) === String(scheduleId));
              if (sched) {
                scheduleFound = true;
                if (sched.status === 'done' || sched.status === 'skipped' || sched.isComplete === true) {
                  isMuted = true;
                }
              }
            } catch (err) {
              log.warn(SCOPE, 'Error parsing local cache in guard', err instanceof Error ? err.message : String(err));
            }
          }

          // 2. Fallback to API if not resolved from local cache
          if (!scheduleFound || isMuted) {
            const token = await AsyncStorageStatic.getItem('auth_token');
            if (token) {
              const url = `${API_BASE_URL}/schedules/today?petId=${petId}`;
              const response = await fetch(url, {
                headers: {
                  Authorization: `Bearer ${token}`,
                  Accept: 'application/json',
                },
              });
              if (response.ok) {
                const schedules = await response.json();
                let apiSchedule = null;

                if (Array.isArray(schedules)) {
                  apiSchedule = schedules.find((s: any) => String(s._id || s.id) === String(scheduleId)) as any;
                } else if (schedules && typeof schedules === 'object') {
                  const allScheds = Object.values(schedules).flat();
                  apiSchedule = allScheds.find((s: any) => String(s._id || s.id) === String(scheduleId)) as any;
                }

                // If schedule no longer exists in database or is marked complete/skipped, mute it
                if (!apiSchedule) {
                  isMuted = true;
                } else if (
                  apiSchedule.status === 'done' ||
                  apiSchedule.status === 'skipped' ||
                  apiSchedule.isComplete === true
                ) {
                  isMuted = true;
                }
              }
            }
          }

          if (isMuted) {
            log.info(SCOPE, `Suppressing notification for completed/skipped/deleted schedule: ${scheduleId}`);
            return {
              shouldShowAlert: false,
              shouldPlaySound: false,
              shouldSetBadge: false,
              shouldShowBanner: false,
              shouldShowList: false,
            };
          }
        } catch (err) {
          log.warn(SCOPE, 'SmartGuard check failed, displaying fallback', err instanceof Error ? err.message : String(err));
        }
      }

      // Apply user notification preferences and Quiet Hours
      try {
        const prefs = await getNotificationPreferences();
        return evaluateNotificationAlertBehavior(notification, prefs);
      } catch (prefErr) {
        log.warn(SCOPE, 'Error evaluating notification preferences', prefErr instanceof Error ? prefErr.message : String(prefErr));
      }

      return {
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      };
    },
  });

  if (Platform.OS !== 'web') {
    Notifications.setNotificationCategoryAsync('care-alert', []).catch(() => {});
  }
  handlerConfigured = true;
}

async function createAndroidChannel(
  channelId: string,
  name: string,
): Promise<void> {
  const Notifications = await getNotificationsModule();
  await Notifications.setNotificationChannelAsync(channelId, {
    name,
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1B4D3E',
    sound: 'default',
    enableVibrate: true,
    showBadge: true,
  });
}

/** Android 13+ requires channels before the permission prompt or FCM token request. */
export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (channelsConfigured || Platform.OS !== 'android' || isExpoGo()) return;

  const Notifications = await getNotificationsModule();
  await createAndroidChannel(DEFAULT_NOTIFICATION_CHANNEL_ID, 'Pet Horizon');
  await createAndroidChannel(FCM_FALLBACK_CHANNEL_ID, 'Pet Horizon alerts');

  // Register dedicated silent channel for Quiet Hours & non-audible alerts
  await Notifications.setNotificationChannelAsync('silent_channel', {
    name: 'Pet Horizon Quiet Alerts',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
    showBadge: true,
  });

  channelsConfigured = true;
}

export async function requestPushPermission(force = false): Promise<boolean> {
  if (isExpoGo()) return false;

  const Notifications = await getNotificationsModule();
  const { status: existing, canAskAgain } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  // If permission has already been denied and we are not forcing a request,
  // respect the decision and do not trigger the prompt again.
  if (existing === 'denied' && !force) {
    log.info(SCOPE, 'Notification permission was previously denied. Respecting user preference.');
    return false;
  }

  // If the OS indicates we cannot ask again, and we aren't forcing, do not attempt to show the prompt.
  if (!canAskAgain && !force) {
    log.info(SCOPE, 'Notification permission cannot be asked again. Respecting OS status.');
    return false;
  }

  // If force is true and we cannot ask via OS prompt (e.g. denied or canAskAgain is false), open settings.
  if (force && (existing === 'denied' || !canAskAgain)) {
    log.info(SCOPE, 'Forcing permission request - redirecting to OS settings');
    const { Linking } = require('react-native');
    await Linking.openSettings().catch((err: any) => {
      log.fail(SCOPE, 'Failed to open system settings', err?.message || String(err));
    });
    return false;
  }

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });
  return status === 'granted';
}

/** Prepare handler, channels, and permission in the order Android expects. */
export async function preparePushNotifications(): Promise<boolean> {
  if (isExpoGo() || Platform.OS === 'web') return false;

  await ensureNotificationHandler();
  await ensureAndroidNotificationChannels();
  return requestPushPermission(false);
}

/**
 * Request the native FCM/APNs token so Firebase can target this device.
 * Must run after channels + permission on Android 13+.
 * If permission has not been granted yet, only prompts if requestIfMissing is explicitly true.
 */
export async function acquireDevicePushToken(requestIfMissing = false): Promise<string | null> {
  if (isExpoGo() || Platform.OS === 'web') {
    log.info(SCOPE, 'Token acquisition skipped in Expo Go / web');
    return null;
  }

  await ensureNotificationHandler();
  await ensureAndroidNotificationChannels();

  const Notifications = await getNotificationsModule();
  const perm = await Notifications.getPermissionsAsync();
  let granted = perm.status === 'granted';

  if (!granted && requestIfMissing) {
    granted = await requestPushPermission(false);
  }

  if (!granted) {
    log.info(SCOPE, 'Notification permission not granted yet — skipping token acquisition');
    return null;
  }

  try {
    const Notifications = await getNotificationsModule();
    
    // Safety timeout: Native token retrieval might hang if FCM credentials are misconfigured
    const tokenResult = await Promise.race([
      Notifications.getDevicePushTokenAsync(),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error('FCM token request timed out after 15s')), 15000))
    ]);

    const token = tokenResult?.data?.trim() ?? '';

    if (!token) {
      log.warn(SCOPE, 'No native push token returned');
      return null;
    }

    log.ok(SCOPE, 'Native push token acquired', {
      platform: Platform.OS,
      tokenPreview: `${token.slice(0, 12)}…`,
    });
    return token;
  } catch (error) {
    log.fail(SCOPE, 'Native push token failed', error instanceof Error ? error.message : String(error));
    return null;
  }
}


export async function cancelTaskNotifications(scheduleId: string, metadata?: any): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = await getNotificationsModule();
    // 1. Try to cancel/dismiss directly using standard naming schemes
    await Promise.allSettled([
      Notifications.cancelScheduledNotificationAsync(scheduleId),
      Notifications.cancelScheduledNotificationAsync(`walk-done-${scheduleId}`),
      Notifications.cancelScheduledNotificationAsync(`feeding-${scheduleId}`),
      Notifications.cancelScheduledNotificationAsync(`medicine-${scheduleId}`),
      Notifications.cancelScheduledNotificationAsync(`vaccination-${scheduleId}`),

      Notifications.dismissNotificationAsync(scheduleId),
      Notifications.dismissNotificationAsync(`walk-done-${scheduleId}`),
      Notifications.dismissNotificationAsync(`feeding-${scheduleId}`),
      Notifications.dismissNotificationAsync(`medicine-${scheduleId}`),
      Notifications.dismissNotificationAsync(`vaccination-${scheduleId}`),
    ]);

    // Cancel explicit IDs stored in metadata if provided
    if (metadata) {
      const ids = metadata.notificationIds || (metadata.notificationId ? [metadata.notificationId] : []);
      if (Array.isArray(ids) && ids.length > 0) {
        await Promise.allSettled(ids.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
        await Promise.allSettled(ids.map(id => Notifications.dismissNotificationAsync(id).catch(() => {})));
      }
    }

    // 2. Query all scheduled notifications to find any identifier or payload that matches the scheduleId
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      const related = (n as any).content?.data?.relatedScheduleItemId;
      if (n.identifier === scheduleId || n.identifier.includes(scheduleId) || related === scheduleId) {
        await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
        await Notifications.dismissNotificationAsync(n.identifier).catch(() => {});
      }
    }
    log.ok(SCOPE, 'Cancelled and dismissed notifications for task', { scheduleId });
  } catch (error) {
    log.fail(SCOPE, `Failed to cancel/dismiss notifications for schedule ${scheduleId}`, error instanceof Error ? error.message : String(error));
  }
}

export async function scheduleLocalNotificationsForEntry(
  entry: any,
  key: string,
  petId: string,
): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  try {
    const Notifications = await getNotificationsModule();

    // Cancel any existing notifications for this entry first
    const scheduleId = entry.scheduleId || entry.recordId || entry.id;
    await cancelTaskNotifications(scheduleId, entry.metadata);

    const reminderEnabled = Boolean(entry.notificationsOn || entry.reminderOn);

    // Contextual permission prompt: If user enabled reminders for this entry, prompt now
    const permStatus = await Notifications.getPermissionsAsync();
    if (permStatus.status !== 'granted') {
      const granted = await requestPushPermission(false);
      if (!granted) {
        log.info(SCOPE, 'User declined notification permission when scheduling entry');
        return [];
      }
    }

    // Determine the reminder date/time and schedule type
    let baseTime: Date = new Date();
    let title = 'Pet Horizon Alert';
    let body = 'Time for your pet\'s task!';

    if (key === 'feeding') {
      baseTime = entry.feedingTime ? new Date(entry.feedingTime) : new Date();
      title = `🥣 Feeding Time`;
      body = `Time to feed your pet.`;
    } else if (key === 'walk') {
      baseTime = entry.walkClockTime ? new Date(entry.walkClockTime) : new Date();
      title = `🦮 Walk Time`;
      body = `Time for your pet's walk.`;
    } else if (key === 'medicine') {
      baseTime = entry.medicineTime ? new Date(entry.medicineTime) : new Date();
      title = `💊 Medicine Time`;
      body = `Time to give medicine: ${entry.medicineName || ''}`;
    } else if (key === 'vaccination') {
      baseTime = entry.reminderTime ? new Date(entry.reminderTime) : new Date();
      title = `💉 Vaccination Reminder`;
      body = `Vaccination due: ${entry.vaccineName || ''}`;
    } else if (key === 'grooming') {
      const singleDate = entry.scheduleDate?.singleDate || entry.scheduleDate?.startDate;
      if (singleDate) {
        baseTime = new Date(singleDate);
        baseTime.setHours(9, 0, 0, 0); // Default to 9 AM
      }
      title = `✂️ Grooming Time`;
      body = `${entry.groomingType || 'Grooming'} is scheduled.`;
    }

    const reminderMinutes = Math.max(0, Number(entry.reminderMinutes) || 0);
    const reminderTiming: 'before' | 'after' = entry.reminderTiming === 'after' ? 'after' : 'before';
    const offsetsToSchedule: Array<{ tag: string; offsetMinutes: number; bodyText: string }> = [
      { tag: 'exact', offsetMinutes: 0, bodyText: body },
    ];
    if (reminderEnabled && reminderMinutes > 0) {
      const signedOffset = reminderTiming === 'before' ? -reminderMinutes : reminderMinutes;
      const timingLabel = reminderTiming === 'before' ? `${reminderMinutes} min before` : `${reminderMinutes} min after`;
      offsetsToSchedule.push({
        tag: 'reminder',
        offsetMinutes: signedOffset,
        bodyText: `${body} (${timingLabel})`,
      });
    }

    const scheduleDateState = entry.scheduleDate;
    const mode = scheduleDateState?.mode || 'single';
    const notificationIds: string[] = [];

    for (const item of offsetsToSchedule) {
      const triggerTime = new Date(baseTime);
      triggerTime.setMinutes(triggerTime.getMinutes() + item.offsetMinutes);

      if (mode === 'single') {
        const singleDateVal = scheduleDateState?.singleDate;
        const finalTrigger = new Date(triggerTime);
        if (singleDateVal) {
          const d = new Date(singleDateVal as any);
          if (!Number.isNaN(d.getTime())) {
            finalTrigger.setFullYear(d.getFullYear(), d.getMonth(), d.getDate());
          }
        }
        if (finalTrigger > new Date()) {
          const notifId = await Notifications.scheduleNotificationAsync({
            identifier: `${key}-${scheduleId}-${item.tag}-${notificationIds.length}`,
            content: {
              title,
              body: item.bodyText,
              data: { relatedScheduleItemId: scheduleId, id: scheduleId, petId, type: key },
              categoryIdentifier: 'care-alert',
            },
            trigger: finalTrigger as any,
          });
          notificationIds.push(notifId);
        }
      } else if (mode === 'ongoing') {
        const startDateVal = scheduleDateState?.startDate;
        const startDay = startDateVal ? new Date(startDateVal as any) : null;
        const todayMidnight = new Date();
        todayMidnight.setHours(0, 0, 0, 0);
        if (
          startDay &&
          !Number.isNaN(startDay.getTime()) &&
          startDay.getTime() > todayMidnight.getTime()
        ) {
          // Schedule starts in the future — do not turn on a daily trigger yet.
          const firstTrigger = new Date(triggerTime);
          firstTrigger.setFullYear(startDay.getFullYear(), startDay.getMonth(), startDay.getDate());
          if (firstTrigger > new Date()) {
            const notifId = await Notifications.scheduleNotificationAsync({
              identifier: `${key}-${scheduleId}-${item.tag}-start`,
              content: {
                title,
                body: item.bodyText,
                data: { relatedScheduleItemId: scheduleId, id: scheduleId, petId, type: key },
                categoryIdentifier: 'care-alert',
              },
              trigger: firstTrigger as any,
            });
            notificationIds.push(notifId);
          }
        } else {
          // Recurring daily (already started)
          const notifId = await Notifications.scheduleNotificationAsync({
            identifier: `${key}-${scheduleId}-${item.tag}-daily`,
            content: {
              title,
              body: item.bodyText,
              data: { relatedScheduleItemId: scheduleId, id: scheduleId, petId, type: key },
              categoryIdentifier: 'care-alert',
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour: triggerTime.getHours(),
              minute: triggerTime.getMinutes(),
            },
          });
          notificationIds.push(notifId);
        }
      } else if (mode === 'range') {
      const startDateStr = scheduleDateState?.startDate;
      const endDateStr = scheduleDateState?.endDate;
      if (startDateStr && endDateStr) {
        const start = new Date(startDateStr + 'T00:00:00');
        const end = new Date(endDateStr + 'T00:00:00');
        // Schedule for each day in range (up to 30 days to prevent overloading the system scheduler)
        let current = new Date(start);
        let count = 0;
        while (current <= end && count < 30) {
          const finalTrigger = new Date(triggerTime);
          finalTrigger.setFullYear(current.getFullYear(), current.getMonth(), current.getDate());
          if (finalTrigger > new Date()) {
            const notifId = await Notifications.scheduleNotificationAsync({
              identifier: `${key}-${scheduleId}-${notificationIds.length}`,
              content: {
                title,
                body,
                data: { relatedScheduleItemId: scheduleId, id: scheduleId, petId, type: key },
                categoryIdentifier: 'care-alert',
              },
              trigger: finalTrigger as any,
            });
            notificationIds.push(notifId);
          }
          current.setDate(current.getDate() + 1);
          count++;
        }
      }
    }
    }
    log.ok(SCOPE, `Scheduled ${notificationIds.length} local notifications for schedule ${scheduleId}`);
    return notificationIds;
  } catch (err) {
    log.fail(SCOPE, `Failed to schedule local notifications`, err instanceof Error ? err.message : String(err));
    return [];
  }
}

export async function cancelNotificationsByIds(ids: string[]): Promise<void> {
  if (Platform.OS === 'web' || !Array.isArray(ids) || ids.length === 0) return;
  try {
    const Notifications = await getNotificationsModule();
    await Promise.all(
      ids.map(async (id) => {
        if (id) {
          await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
          await Notifications.dismissNotificationAsync(id).catch(() => {});
        }
      })
    );
    log.ok(SCOPE, `Cancelled ${ids.length} notifications by explicit ID list`);
  } catch (error) {
    log.fail(SCOPE, 'Failed to cancel notifications by explicit ID list', error instanceof Error ? error.message : String(error));
  }
}

export async function cleanupPendingNotifications(activeScheduleIds: string[]): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = await getNotificationsModule();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const activeSet = new Set(activeScheduleIds);
    let cancelledCount = 0;

    for (const n of scheduled) {
      const identifier = n.identifier;
      // Derive the schedule id from the payload first (authoritative), then fall back to the identifier.
      let scheduleId = (n as any).content?.data?.relatedScheduleItemId || '';
      if (!scheduleId) {
        if (identifier.startsWith('walk-done-')) {
          scheduleId = identifier.replace('walk-done-', '');
        } else if (identifier.startsWith('feeding-')) {
          scheduleId = identifier.replace('feeding-', '');
        } else if (identifier.startsWith('medicine-')) {
          scheduleId = identifier.replace('medicine-', '');
        } else if (identifier.startsWith('vaccination-')) {
          scheduleId = identifier.replace('vaccination-', '');
        } else {
          scheduleId = identifier;
        }
      }

      if (scheduleId && !activeSet.has(scheduleId)) {
        await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => {});
        cancelledCount++;
      }
    }

    if (cancelledCount > 0) {
      log.ok(SCOPE, 'Cleaned up ghost notifications', { count: cancelledCount });
    }
  } catch (error) {
    log.fail(SCOPE, 'Failed to cleanup pending notifications', error instanceof Error ? error.message : String(error));
  }
}

