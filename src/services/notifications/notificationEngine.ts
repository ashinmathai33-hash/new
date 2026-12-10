import { AppSettings, HydrationState, Reminder, TimetableEvent, UserProfile } from '../../types';
import { getLocalDateKey, getLocalTimeHHMM, timeToMinutes } from '../../utils/dateUtils';
import { evaluateHydrationReminder } from '../health/hydrationReminders';

export interface NotificationDispatchEvent {
  key: string;
  title: string;
  body: string;
  tag: string;
}

export async function dispatchSystemNotification(
  title: string,
  body: string,
  tag: string = 'levelup-general'
): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, {
          body,
          tag,
          icon: '/icon-192.png',
          badge: '/icon-192.png'
        } as NotificationOptions);
        return true;
      }
    }
    new Notification(title, { body, tag, icon: '/icon-192.png' });
    return true;
  } catch {
    return false;
  }
}

export function evaluateDueNotifications(params: {
  now?: Date;
  settings: AppSettings;
  profile: UserProfile;
  hydration: HydrationState;
  reminders: Reminder[];
  todayEvents: TimetableEvent[];
  sentKeys: Set<string>;
}): NotificationDispatchEvent[] {
  if (!params.settings.notificationsEnabled) return [];
  const now = params.now ?? new Date();
  const todayKey = getLocalDateKey(now);
  const nowHHMM = getLocalTimeHHMM(now);
  const nowMin = timeToMinutes(nowHHMM);
  const out: NotificationDispatchEvent[] = [];

  // 1. Due Reminders
  for (const rem of params.reminders) {
    if (rem.isCompleted) continue;
    const isTodayOrDaily = rem.recurringType === 'daily' || rem.dueDate === todayKey;
    if (!isTodayOrDaily) continue;
    if (rem.dueTime === nowHHMM) {
      const key = `rem_${rem.id}_${todayKey}_${nowHHMM}`;
      if (!params.sentKeys.has(key)) {
        out.push({
          key,
          title: `Reminder: ${rem.title}`,
          body: rem.notes || `Scheduled for ${rem.dueTime}`,
          tag: `levelup-rem-${rem.id}`
        });
      }
    }
  }

  // 2. Upcoming Timetable Events (10 mins before start, or custom reminderMinutes)
  for (const ev of params.todayEvents) {
    if (ev.isCompleted || ev.isSkipped) continue;
    const leadMin = ev.reminderMinutes ?? 10;
    if (leadMin <= 0) continue;
    const diff = timeToMinutes(ev.startTime) - nowMin;
    if (diff === leadMin) {
      const key = `ev_${ev.id}_${todayKey}_${ev.startTime}`;
      if (!params.sentKeys.has(key)) {
        out.push({
          key,
          title: `Up next in ${leadMin} min: ${ev.title}`,
          body: `${ev.startTime} – ${ev.endTime}`,
          tag: `levelup-ev-${ev.id}`
        });
      }
    }
  }

  // 3. Smart Hydration Check (bucketed per interval so it never spams)
  const hydStatus = evaluateHydrationReminder(
    params.hydration,
    params.profile,
    params.settings,
    params.todayEvents,
    now
  );
  if (hydStatus.shouldNudge) {
    const interval = params.settings.hydrationReminderIntervalMinutes || 90;
    const bucket = Math.floor(nowMin / interval);
    const key = `hyd_${todayKey}_${bucket}`;
    if (!params.sentKeys.has(key)) {
      out.push({
        key,
        title: 'Water check',
        body: `${params.hydration.currentMl} / ${params.hydration.targetMl} ml · ${hydStatus.nextHint}`,
        tag: 'levelup-hydration'
      });
    }
  }

  // 4. Night Wind-down & Bedside Mode reminder (15 mins before target bedtime)
  const sleepMin = timeToMinutes(params.profile.sleepTime || '22:30');
  const reminderMin = (sleepMin - 15 + 1440) % 1440;
  if (nowMin === reminderMin) {
    const key = `bedside_prep_${todayKey}`;
    if (!params.sentKeys.has(key)) {
      out.push({
        key,
        title: 'Wind down & arm Bedside Mode',
        body: `Target sleep at ${params.profile.sleepTime || '22:30'}. Plug charger in and tap to open Bedside Mode.`,
        tag: 'levelup-bedside-prep'
      });
    }
  }

  return out;
}
