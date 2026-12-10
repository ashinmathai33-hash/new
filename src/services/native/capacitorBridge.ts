import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { AlarmConfig, AppSettings, Reminder, TimetableEvent } from '../../types';
import { getLocalDateKey, timeToMinutes } from '../../utils/dateUtils';

export interface ExactAlarmPlugin {
  scheduleExactAlarm(options: {
    id: string;
    timeHHMM: string;
    label: string;
    enabled: boolean;
    wakeWindowMinutes: number;
  }): Promise<{ scheduled: boolean }>;
  cancelExactAlarm(options: { id: string }): Promise<{ cancelled: boolean }>;
}

export interface StepCounterPlugin {
  isAvailable(): Promise<{ available: boolean }>;
  start(): Promise<{ started: boolean }>;
  stop(): Promise<void>;
  addListener(
    eventName: 'stepCount',
    listenerFunc: (data: { deltaSteps: number; totalSteps: number }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const ExactAlarmNative = registerPlugin<ExactAlarmPlugin>('ExactAlarm');
const StepCounterNative = registerPlugin<StepCounterPlugin>('StepCounter');

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function registerAndroidBackHandler(
  onBack: () => void,
  canNavigateUp: () => boolean
): Promise<() => void> {
  if (!isNativeAndroid()) return () => {};
  try {
    const handle = await CapApp.addListener('backButton', () => {
      if (canNavigateUp()) {
        onBack();
      } else {
        CapApp.exitApp();
      }
    });
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

export async function scheduleNativeExactAlarm(alarm: AlarmConfig): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    if (!alarm.enabled) {
      await ExactAlarmNative.cancelExactAlarm({ id: alarm.id });
      return false;
    }
    const res = await ExactAlarmNative.scheduleExactAlarm({
      id: alarm.id,
      timeHHMM: alarm.time,
      label: alarm.label || 'Level Up Wake Alarm',
      enabled: alarm.enabled,
      wakeWindowMinutes: alarm.wakeWindowMinutes
    });
    return Boolean(res.scheduled);
  } catch {
    return false;
  }
}

export async function startNativeHardwareStepCounter(
  onDeltaSteps: (delta: number) => void
): Promise<{ active: boolean; stop: () => void }> {
  if (!isNativeAndroid()) {
    return { active: false, stop: () => {} };
  }
  try {
    const avail = await StepCounterNative.isAvailable();
    if (!avail.available) {
      return { active: false, stop: () => {} };
    }
    let lastTotal: number | null = null;
    const listener = await StepCounterNative.addListener('stepCount', data => {
      if (data.deltaSteps > 0) {
        onDeltaSteps(data.deltaSteps);
      } else if (lastTotal !== null && data.totalSteps > lastTotal) {
        onDeltaSteps(data.totalSteps - lastTotal);
      }
      lastTotal = data.totalSteps;
    });
    const res = await StepCounterNative.start();
    if (!res.started) {
      await listener.remove();
      return { active: false, stop: () => {} };
    }
    return {
      active: true,
      stop: () => {
        listener.remove().catch(() => {});
        StepCounterNative.stop().catch(() => {});
      }
    };
  } catch {
    return { active: false, stop: () => {} };
  }
}

export async function syncNativeLocalNotifications(params: {
  settings: AppSettings;
  reminders: Reminder[];
  todayEvents: TimetableEvent[];
}): Promise<number> {
  if (!isNativeAndroid()) return 0;
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 0;

    // Cancel existing Level Up scheduled items before re-syncing cleanly
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }

    if (!params.settings.notificationsEnabled) return 0;

    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const toSchedule: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date; allowWhileIdle?: boolean };
      extra?: Record<string, string>;
    }> = [];

    let nextId = 1001;

    for (const rem of params.reminders) {
      if (rem.isCompleted) continue;
      if (rem.recurringType !== 'daily' && rem.dueDate && rem.dueDate !== todayKey) continue;
      const mins = timeToMinutes(rem.dueTime);
      const fireAt = new Date(now);
      fireAt.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
      if (fireAt.getTime() <= now.getTime()) continue;
      toSchedule.push({
        id: nextId++,
        title: `Reminder: ${rem.title}`,
        body: rem.notes || `Scheduled for ${rem.dueTime}`,
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { route: '/schedule/reminders' }
      });
    }

    for (const ev of params.todayEvents) {
      if (ev.isCompleted || ev.isSkipped) continue;
      const lead = ev.reminderMinutes ?? 10;
      if (lead <= 0) continue;
      const fireMin = timeToMinutes(ev.startTime) - lead;
      if (fireMin < 0) continue;
      const fireAt = new Date(now);
      fireAt.setHours(Math.floor(fireMin / 60), fireMin % 60, 0, 0);
      if (fireAt.getTime() <= now.getTime()) continue;
      toSchedule.push({
        id: nextId++,
        title: `Up next in ${lead} min: ${ev.title}`,
        body: `${ev.startTime} - ${ev.endTime}`,
        schedule: { at: fireAt, allowWhileIdle: true },
        extra: { route: '/schedule/timetable' }
      });
    }

    if (toSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: toSchedule });
    }
    return toSchedule.length;
  } catch {
    return 0;
  }
}
