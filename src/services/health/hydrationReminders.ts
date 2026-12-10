import { AppSettings, HydrationState, TimetableEvent, UserProfile } from '../../types';
import { getLocalTimeHHMM, timeToMinutes } from '../../utils/dateUtils';
import { isWaterBehindSchedule } from '../today/nextActionEngine';

export interface HydrationReminderStatus {
  shouldNudge: boolean;
  reason: 'met' | 'sleep_hours' | 'in_class' | 'on_track' | 'due';
  nextHint: string;
}

export function evaluateHydrationReminder(
  hydration: HydrationState,
  profile: UserProfile,
  settings: AppSettings,
  todayEvents: TimetableEvent[],
  now: Date = new Date()
): HydrationReminderStatus {
  if (settings.hydrationRemindersEnabled === false) {
    return { shouldNudge: false, reason: 'on_track', nextHint: 'Reminders paused in settings' };
  }

  const target = hydration.targetMl || 2000;
  if (hydration.currentMl >= target) {
    return { shouldNudge: false, reason: 'met', nextHint: 'Daily water target reached — no extra prompts' };
  }

  const nowMin = timeToMinutes(getLocalTimeHHMM(now));
  const wakeMin = timeToMinutes(profile.wakeTime || '07:00');
  let sleepMin = timeToMinutes(profile.sleepTime || '23:00');
  if (sleepMin <= wakeMin) sleepMin += 1440;
  const adjustedNow = nowMin < wakeMin ? nowMin + 1440 : nowMin;

  if (adjustedNow > sleepMin || nowMin < wakeMin) {
    return { shouldNudge: false, reason: 'sleep_hours', nextHint: 'Paused during sleep hours' };
  }

  const activeClass = todayEvents.find(
    e =>
      !e.isCompleted &&
      !e.isSkipped &&
      (e.category === 'college' || e.category === 'exam') &&
      nowMin >= timeToMinutes(e.startTime) &&
      nowMin < timeToMinutes(e.endTime)
  );
  if (activeClass) {
    return { shouldNudge: false, reason: 'in_class', nextHint: `Paused during ${activeClass.title}` };
  }

  const lastLog = hydration.logs?.[0];
  const intervalMin = settings.hydrationReminderIntervalMinutes || 90;
  const minsSinceLast = lastLog ? Math.round((now.getTime() - new Date(lastLog.timestamp).getTime()) / 60000) : intervalMin + 1;

  const pace = isWaterBehindSchedule(hydration, profile.wakeTime, profile.sleepTime, nowMin);
  if (!pace.isBehind && minsSinceLast < intervalMin * 1.5) {
    return { shouldNudge: false, reason: 'on_track', nextHint: 'On track — reminders reduced' };
  }

  if (minsSinceLast >= intervalMin || pace.isBehind) {
    return {
      shouldNudge: true,
      reason: 'due',
      nextHint: pace.isBehind ? `~${pace.deficitMl} ml behind daytime pace` : 'Time for a steady sip (+150–250 ml)'
    };
  }

  return {
    shouldNudge: false,
    reason: 'on_track',
    nextHint: `Next gentle reminder in ~${Math.max(5, intervalMin - minsSinceLast)}m`
  };
}
