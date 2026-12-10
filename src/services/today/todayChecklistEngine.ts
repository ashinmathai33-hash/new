import {
  DailyProtocolsState,
  DailyQuest,
  HydrationState,
  NutritionLogEntry,
  TimetableEvent,
  XPTransaction
} from '../../types';
import { addDaysLocalKey, getLocalDateKey, timeToMinutes } from '../../utils/dateUtils';
import { storage } from '../storageService';

export type DayBucket = 'morning' | 'day' | 'evening';

export interface TodayChecklistEntry {
  id: string;
  sourceType: 'protocol_morning' | 'protocol_evening' | 'timetable' | 'quest';
  sourceId: string;
  bucket: DayBucket;
  title: string;
  detail?: string;
  time?: string;
  xp?: number;
  completed: boolean;
  completedAt?: string;
}

export interface UnifiedTodayLogItem {
  id: string;
  kind: 'water' | 'meal' | 'workout' | 'focus' | 'wake' | 'checklist';
  title: string;
  time: string;
  sortTs: number;
  xp?: number;
}

function classifyTimeBucket(hhmm: string): DayBucket {
  const mins = timeToMinutes(hhmm);
  if (mins < 720) return 'morning';
  if (mins < 1080) return 'day';
  return 'evening';
}

export function buildTodayChecklist(
  protocols: DailyProtocolsState,
  todayEvents: TimetableEvent[],
  dailyQuests: DailyQuest[]
): TodayChecklistEntry[] {
  const items: TodayChecklistEntry[] = [];

  for (const step of protocols.morning.steps) {
    items.push({
      id: `proto_m_${step.id}`,
      sourceType: 'protocol_morning',
      sourceId: step.id,
      bucket: 'morning',
      title: step.title,
      detail: step.subtitle,
      completed: step.isCompleted,
      completedAt: step.completedAt
    });
  }

  const sortedEvents = [...todayEvents].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );
  for (const ev of sortedEvents) {
    if (ev.isSkipped) continue;
    items.push({
      id: `ev_${ev.id}`,
      sourceType: 'timetable',
      sourceId: ev.id,
      bucket: classifyTimeBucket(ev.startTime),
      title: ev.title,
      detail: `${ev.startTime} – ${ev.endTime}`,
      time: ev.startTime,
      xp: ev.xpAwarded || 15,
      completed: Boolean(ev.isCompleted)
    });
  }

  for (const q of dailyQuests) {
    const bucket: DayBucket =
      q.category === 'routine'
        ? 'morning'
        : q.category === 'recovery'
        ? 'evening'
        : 'day';
    items.push({
      id: `quest_${q.id}`,
      sourceType: 'quest',
      sourceId: q.id,
      bucket,
      title: q.title,
      detail: q.description || q.category,
      xp: q.targetXp,
      completed: q.isCompleted,
      completedAt: q.completedAt
    });
  }

  for (const step of protocols.evening.steps) {
    items.push({
      id: `proto_e_${step.id}`,
      sourceType: 'protocol_evening',
      sourceId: step.id,
      bucket: 'evening',
      title: step.title,
      detail: step.subtitle,
      completed: step.isCompleted,
      completedAt: step.completedAt
    });
  }

  return items;
}

export function buildUnifiedTodayLog(
  todayKey: string,
  hydration: HydrationState,
  nutritionLogs: NutritionLogEntry[],
  checklist: TodayChecklistEntry[]
): UnifiedTodayLogItem[] {
  const log: UnifiedTodayLogItem[] = [];

  for (const w of hydration.logs || []) {
    const d = new Date(w.timestamp);
    log.push({
      id: `log_w_${w.id}`,
      kind: 'water',
      title: `Water ${w.ml} ml`,
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sortTs: d.getTime()
    });
  }

  for (const m of nutritionLogs.filter(n => n.date === todayKey)) {
    const d = new Date(m.timestamp);
    log.push({
      id: `log_m_${m.id}`,
      kind: 'meal',
      title: `${m.slot[0].toUpperCase() + m.slot.slice(1)} (${m.totalProteinGrams}g protein)`,
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sortTs: d.getTime(),
      xp: 15
    });
  }

  for (const w of storage.getCompletedFitnessSessions().filter(s => s.date === todayKey)) {
    log.push({
      id: `log_wo_${w.id}`,
      kind: 'workout',
      title: `${w.workoutName} (${w.totalDurationMinutes} min)`,
      time: w.endTime || 'Today',
      sortTs: Date.now() - 1000,
      xp: w.totalXpEarned
    });
  }

  for (const f of storage.getFocusSessions().filter(s => s.date === todayKey)) {
    const d = new Date(f.completedAt);
    log.push({
      id: `log_f_${f.id}`,
      kind: 'focus',
      title: `Focus ${f.durationMinutes} min`,
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      sortTs: d.getTime(),
      xp: f.xpEarned
    });
  }

  for (const a of storage.getAlarmLogs().filter(x => x.date === todayKey)) {
    log.push({
      id: `log_a_${a.id}`,
      kind: 'wake',
      title: `Wake (${a.outcome.replace('_', ' ')})`,
      time: a.resolvedAt,
      sortTs: Date.now() - 2000,
      xp: a.xpAwarded
    });
  }

  for (const c of checklist.filter(i => i.completed)) {
    const d = c.completedAt ? new Date(c.completedAt) : null;
    log.push({
      id: `log_c_${c.id}`,
      kind: 'checklist',
      title: c.title,
      time: d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : c.time || 'Done',
      sortTs: d ? d.getTime() : 0,
      xp: c.xp
    });
  }

  return log.sort((a, b) => b.sortTs - a.sortTs);
}

export function getLast7DaysActivity(
  transactions: XPTransaction[],
  todayKey: string = getLocalDateKey()
): { dateKey: string; label: string; active: boolean; isToday: boolean }[] {
  const activeDates = new Set(
    transactions
      .filter(t => t.amount > 0)
      .map(t => getLocalDateKey(new Date(t.timestamp)))
  );
  return Array.from({ length: 7 }, (_, i) => {
    const dk = addDaysLocalKey(-(6 - i), todayKey);
    const label = new Date(`${dk}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' });
    return {
      dateKey: dk,
      label,
      active: activeDates.has(dk),
      isToday: dk === todayKey
    };
  });
}
