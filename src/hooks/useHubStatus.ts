import { storage } from '../services/storageService';
import { useSchedule, useSettings } from '../context/AppContext';
import { formatDurationMinutes, getLocalDateKey } from '../utils/dateUtils';

export interface HubStatusSummary {
  timetable: string;
  reminders: string;
  pendingReminders: number;
  alarms: string;
  alarmTime: string;
  bedside: string;
  water: string;
  waterCurrentMl: number;
  waterTargetMl: number;
  food: string;
  proteinToday: number;
  proteinTarget: number;
  sleep: string;
  sleepText: string;
  trainSession: string;
  workoutDoneToday: boolean;
}

export function computeHubStatusSummary(params: {
  todayKey: string;
  activeTemplateName: string;
  todayEventsCount: number;
  pendingReminders: number;
  proteinGoalGrams?: number;
}): HubStatusSummary {
  const hydration = storage.getHydrationState();
  const waterTargetMl = hydration.targetMl || 2000;
  const waterCurrentMl = hydration.currentMl || 0;

  const nutritionLogs = storage.getNutritionLogs().filter(l => l.date === params.todayKey);
  const proteinToday = nutritionLogs.reduce((s, l) => s + l.totalProteinGrams, 0);
  const proteinTarget = params.proteinGoalGrams || storage.getNutritionSettings().proteinTargetGrams || 70;

  const sleepLogs = storage.getSleepLogs();
  const latestSleep = sleepLogs.find(s => s.date === params.todayKey) || sleepLogs[0] || null;
  const sleepText = latestSleep ? formatDurationMinutes(latestSleep.durationMinutes) : 'Not logged';

  const alarms = storage.getAlarms();
  const primaryAlarm = alarms.find(a => a.enabled) || alarms[0];
  const alarmTime = primaryAlarm ? primaryAlarm.time : '06:30';
  const alarmsStatus = primaryAlarm
    ? primaryAlarm.enabled
      ? `${primaryAlarm.time} · ${primaryAlarm.wakeWindowMinutes}m window`
      : `Paused (${primaryAlarm.time})`
    : 'Not set';

  const fitnessProfile = storage.getFitnessProfile();
  const workoutDoneToday = fitnessProfile.lastWorkoutDate === params.todayKey;
  const tierLabel =
    fitnessProfile.preferredDurationTier.charAt(0).toUpperCase() +
    fitnessProfile.preferredDurationTier.slice(1);

  return {
    timetable: `${params.activeTemplateName} mode · ${params.todayEventsCount} blocks today`,
    reminders: params.pendingReminders > 0 ? `${params.pendingReminders} pending` : 'All clear',
    pendingReminders: params.pendingReminders,
    alarms: alarmsStatus,
    alarmTime,
    bedside: 'Tap to arm overnight',
    water: `${waterCurrentMl} of ${waterTargetMl} ml`,
    waterCurrentMl,
    waterTargetMl,
    food: `${proteinToday} of ${proteinTarget} g protein`,
    proteinToday,
    proteinTarget,
    sleep: latestSleep ? `Last night ${sleepText}` : 'Not logged yet',
    sleepText,
    trainSession: workoutDoneToday ? `Done · ${tierLabel}` : `Not started · ${tierLabel}`,
    workoutDoneToday
  };
}

export function useHubStatus(): HubStatusSummary {
  const { activeTemplateName, todayEvents, reminders } = useSchedule();
  const { settings } = useSettings();
  const todayKey = getLocalDateKey();
  const pendingReminders = reminders.filter(r => !r.isCompleted).length;

  return computeHubStatusSummary({
    todayKey,
    activeTemplateName,
    todayEventsCount: todayEvents.length,
    pendingReminders,
    proteinGoalGrams: settings.proteinGoalGrams
  });
}
