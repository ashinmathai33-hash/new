import {
  AlarmConfig,
  HydrationState,
  MealSlot,
  NutritionLogEntry,
  RecoveryCheckIn,
  TimetableEvent,
  UserProfile
} from '../../types';
import { getLocalTimeHHMM, timeToMinutes } from '../../utils/dateUtils';

export interface NextActionRecommendation {
  kind:
    | 'alarm'
    | 'overdue_event'
    | 'water_behind'
    | 'meal'
    | 'workout'
    | 'next_event'
    | 'wind_down';
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetTab: string;
  targetSubTab?: string;
  accent: 'rose' | 'amber' | 'cyan' | 'emerald' | 'orange' | 'indigo';
}

export interface NextActionContext {
  now?: Date;
  profile: UserProfile;
  todayEvents: TimetableEvent[];
  hydration: HydrationState;
  todayNutritionLogs: NutritionLogEntry[];
  todayRecovery?: RecoveryCheckIn;
  workoutDoneToday: boolean;
  alarms: AlarmConfig[];
  foodModuleEnabled?: boolean;
  timetablePaused?: boolean;
  activeAlarmState?: {
    isRinging: boolean;
    inWakeWindow: boolean;
    pendingCheckIn: boolean;
    alarmLabel?: string;
  };
}

export function getExpectedMealSlot(nowMinutes: number): { slot: MealSlot; label: string; windowLabel: string } | null {
  if (nowMinutes >= timeToMinutes('07:15') && nowMinutes <= timeToMinutes('09:45')) {
    return { slot: 'breakfast', label: 'Breakfast', windowLabel: '07:15 – 09:45' };
  }
  if (nowMinutes >= timeToMinutes('12:15') && nowMinutes <= timeToMinutes('14:30')) {
    return { slot: 'lunch', label: 'Lunch', windowLabel: '12:15 – 14:30' };
  }
  if (nowMinutes >= timeToMinutes('16:30') && nowMinutes <= timeToMinutes('18:00')) {
    return { slot: 'snack', label: 'Evening Snack', windowLabel: '16:30 – 18:00' };
  }
  if (nowMinutes >= timeToMinutes('19:30') && nowMinutes <= timeToMinutes('21:30')) {
    return { slot: 'dinner', label: 'Dinner', windowLabel: '19:30 – 21:30' };
  }
  return null;
}

export function isWaterBehindSchedule(
  hydration: HydrationState,
  wakeTime: string,
  sleepTime: string,
  nowMinutes: number
): { isBehind: boolean; expectedMl: number; deficitMl: number } {
  const target = hydration.targetMl || 2000;
  if (hydration.currentMl >= target) {
    return { isBehind: false, expectedMl: target, deficitMl: 0 };
  }
  const wakeMin = timeToMinutes(wakeTime || '07:00');
  let sleepMin = timeToMinutes(sleepTime || '23:00');
  if (sleepMin <= wakeMin) sleepMin += 1440;

  if (nowMinutes < wakeMin || nowMinutes > sleepMin) {
    return { isBehind: false, expectedMl: 0, deficitMl: 0 };
  }
  const totalWaking = Math.max(60, sleepMin - wakeMin);
  const elapsed = Math.max(0, nowMinutes - wakeMin);
  const expectedMl = Math.round((elapsed / totalWaking) * target);
  const deficitMl = expectedMl - hydration.currentMl;
  return {
    isBehind: deficitMl >= 250,
    expectedMl,
    deficitMl: Math.max(0, deficitMl)
  };
}

export function computeNextAction(ctx: NextActionContext): NextActionRecommendation {
  const now = ctx.now ?? new Date();
  const nowHHMM = getLocalTimeHHMM(now);
  const nowMinutes = timeToMinutes(nowHHMM);

  // 1. Active alarm, Wake Window, or pending 30s stay-up check-in
  if (ctx.activeAlarmState?.isRinging || ctx.activeAlarmState?.pendingCheckIn || ctx.activeAlarmState?.inWakeWindow) {
    if (ctx.activeAlarmState.pendingCheckIn) {
      return {
        kind: 'alarm',
        badge: 'STAY-UP CHECK-IN',
        title: 'Confirm you are awake',
        subtitle: 'Complete the 30-second check-in so the full alarm does not ring.',
        ctaLabel: 'Confirm Awake',
        targetTab: 'schedule',
        targetSubTab: 'alarms',
        accent: 'rose'
      };
    }
    if (ctx.activeAlarmState.isRinging) {
      return {
        kind: 'alarm',
        badge: 'ALARM ACTIVE',
        title: ctx.activeAlarmState.alarmLabel || 'Morning Wake Alarm',
        subtitle: 'Complete the 3-stage wake game to silence the alarm.',
        ctaLabel: 'Start Wake Game',
        targetTab: 'schedule',
        targetSubTab: 'alarms',
        accent: 'rose'
      };
    }
    return {
      kind: 'alarm',
      badge: 'WAKE WINDOW OPEN',
      title: 'Ready to wake up early?',
      subtitle: 'Finish the wake game now for an Early Bird start if sleep goal was met.',
      ctaLabel: 'Open Wake Game',
      targetTab: 'schedule',
      targetSubTab: 'alarms',
      accent: 'amber'
    };
  }

  const sortedEvents = [...ctx.todayEvents].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const currentEvent = sortedEvents.find(
    e => !e.isCompleted && !e.isSkipped && nowMinutes >= timeToMinutes(e.startTime) && nowMinutes < timeToMinutes(e.endTime)
  );
  const overdueEvent = sortedEvents.find(
    e =>
      !e.isCompleted &&
      !e.isSkipped &&
      nowMinutes >= timeToMinutes(e.endTime) &&
      nowMinutes - timeToMinutes(e.endTime) <= 90
  );

  // 2. Overdue timetable item
  if (overdueEvent) {
    return {
      kind: 'overdue_event',
      badge: 'OVERDUE BLOCK',
      title: overdueEvent.title,
      subtitle: `Ended at ${overdueEvent.endTime}. Log completion or skip honestly.`,
      ctaLabel: 'Review in Schedule',
      targetTab: 'schedule',
      accent: 'amber'
    };
  }

  // 3. Water behind schedule (only outside class/exam blocks)
  const inClassBlock = currentEvent?.category === 'college' || currentEvent?.category === 'exam';
  const waterPace = isWaterBehindSchedule(ctx.hydration, ctx.profile.wakeTime, ctx.profile.sleepTime, nowMinutes);
  if (waterPace.isBehind && !inClassBlock) {
    return {
      kind: 'water_behind',
      badge: 'HYDRATION BEHIND PACE',
      title: `Drink a glass of water (${ctx.hydration.currentMl} / ${ctx.hydration.targetMl} ml)`,
      subtitle: `About ${waterPace.deficitMl} ml behind steady daytime pace.`,
      ctaLabel: 'Log Water in Health',
      targetTab: 'health',
      targetSubTab: 'hydration',
      accent: 'cyan'
    };
  }

  // 4. Next meal window (only when Food module is active)
  if (ctx.foodModuleEnabled) {
    const mealWindow = getExpectedMealSlot(nowMinutes);
    if (mealWindow) {
      const alreadyLoggedSlot = ctx.todayNutritionLogs.some(l => l.slot === mealWindow.slot);
      if (!alreadyLoggedSlot) {
        return {
          kind: 'meal',
          badge: `${mealWindow.label.toUpperCase()} WINDOW`,
          title: `Log ${mealWindow.label} & protein source`,
          subtitle: `Hostel window (${mealWindow.windowLabel}). Quick-log or check mess swaps.`,
          ctaLabel: `Log ${mealWindow.label}`,
          targetTab: 'health',
          targetSubTab: 'nutrition',
          accent: 'emerald'
        };
      }
    }
  }

  // 5. Today's workout (unless already done or rest day)
  if (!ctx.workoutDoneToday && !ctx.todayRecovery?.isRestDay) {
    return {
      kind: 'workout',
      badge: 'TODAY’S TRAINING',
      title: 'Run Express, Standard, or Full session',
      subtitle: 'Pick the tier that fits your energy and hostel schedule today.',
      ctaLabel: 'Open Train',
      targetTab: 'train',
      targetSubTab: 'today',
      accent: 'orange'
    };
  }

  // 6. Active or next timetable item
  if (currentEvent) {
    return {
      kind: 'next_event',
      badge: 'ACTIVE BLOCK',
      title: currentEvent.title,
      subtitle: `${currentEvent.startTime} – ${currentEvent.endTime}`,
      ctaLabel: 'Open Schedule',
      targetTab: 'schedule',
      accent: 'indigo'
    };
  }

  const upcomingEvent = sortedEvents.find(
    e => !e.isCompleted && !e.isSkipped && timeToMinutes(e.startTime) > nowMinutes
  );
  if (upcomingEvent) {
    return {
      kind: 'next_event',
      badge: 'UP NEXT',
      title: upcomingEvent.title,
      subtitle: `Starts at ${upcomingEvent.startTime} (${upcomingEvent.startTime} – ${upcomingEvent.endTime})`,
      ctaLabel: 'View Schedule',
      targetTab: 'schedule',
      accent: 'indigo'
    };
  }

  // 7. Evening Bedside / Recovery fallback
  const enabledAlarm = ctx.alarms.find(a => a.enabled) || ctx.alarms[0];
  const isNightWindow = nowMinutes >= timeToMinutes('21:00');
  if (isNightWindow || enabledAlarm?.enabled) {
    return {
      kind: 'wind_down',
      badge: isNightWindow ? 'BEDTIME PREP' : 'WIND DOWN & PREP',
      title: enabledAlarm ? `Start Bedside Mode for ${enabledAlarm.time}` : 'Journal, wind down & arm Bedside Mode',
      subtitle: ctx.timetablePaused
        ? 'Timetable paused for travel/hangout. Tap once to arm your morning alarm.'
        : 'Keep your phone charging and tap once so Bedside Mode runs automatically overnight.',
      ctaLabel: 'Start Bedside Mode',
      targetTab: 'schedule',
      targetSubTab: 'bedside',
      accent: 'indigo'
    };
  }
  return {
    kind: 'wind_down',
    badge: 'WIND DOWN & PREP',
    title: enabledAlarm ? `Review alarm (${enabledAlarm.time})` : 'Review recovery & sleep target',
    subtitle: 'Aim for 10:30 PM sleep (7–9 hours) for consistent morning energy.',
    ctaLabel: 'Open Sleep & Bedside',
    targetTab: 'schedule',
    targetSubTab: 'bedside',
    accent: 'indigo'
  };
}
