import { AlarmConfig } from '../../types';
import { formatDurationMinutes, getLocalTimeHHMM, timeToMinutes } from '../../utils/dateUtils';

export interface WakeWindowEvaluation {
  inWakeWindow: boolean;
  isPastDeadline: boolean;
  minutesBeforeDeadline: number;
  sleepGuardPassed: boolean;
  potentialEarlyBirdXP: number;
  sleepWarning: string | null;
}

export function evaluateWakeWindow(
  alarm: AlarmConfig,
  now: Date = new Date(),
  lastSleepMinutes: number | null = null,
  plannedBedtimeHHMM: string = '23:30'
): WakeWindowEvaluation {
  const nowMin = timeToMinutes(getLocalTimeHHMM(now));
  const deadlineMin = timeToMinutes(alarm.time);
  const windowLen = Math.max(0, Math.min(120, alarm.wakeWindowMinutes));
  const windowStartMin = (deadlineMin - windowLen + 1440) % 1440;

  // Determine signed minutes until deadline in (-720..+720]
  let diffToDeadline = deadlineMin - nowMin;
  if (diffToDeadline > 720) diffToDeadline -= 1440;
  if (diffToDeadline < -720) diffToDeadline += 1440;

  const inWakeWindow = windowLen > 0 && diffToDeadline > 0 && diffToDeadline <= windowLen;
  const isPastDeadline = diffToDeadline <= 0 && diffToDeadline >= -alarm.maxRingMinutes;

  const sleepGoal = alarm.sleepGoalMinutes || 420;
  const sleepGuardPassed = lastSleepMinutes !== null && lastSleepMinutes >= sleepGoal;

  let potentialEarlyBirdXP = 0;
  if (inWakeWindow && sleepGuardPassed) {
    // 15 XP base + up to 30 XP scaled by how early inside the window
    potentialEarlyBirdXP = Math.min(45, 15 + Math.round((diffToDeadline / Math.max(30, windowLen)) * 30));
  }

  // Check if waking at windowStart from plannedBedtime cuts below sleepGoal
  const bedMin = timeToMinutes(plannedBedtimeHHMM);
  const sleepFromWindowStart = windowStartMin >= bedMin ? windowStartMin - bedMin : 1440 - bedMin + windowStartMin;
  const sleepWarning =
    windowLen > 0 && sleepFromWindowStart < sleepGoal
      ? `Waking at the start of your ${windowLen}m window (${String(Math.floor(windowStartMin / 60)).padStart(2, '0')}:${String(windowStartMin % 60).padStart(2, '0')}) gives ${formatDurationMinutes(sleepFromWindowStart)}, below your ${formatDurationMinutes(sleepGoal)} sleep goal.`
      : null;

  return {
    inWakeWindow,
    isPastDeadline,
    minutesBeforeDeadline: Math.max(0, diffToDeadline),
    sleepGuardPassed,
    potentialEarlyBirdXP,
    sleepWarning
  };
}
