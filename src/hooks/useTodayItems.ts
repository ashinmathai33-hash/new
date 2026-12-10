import { useState } from 'react';
import {
  AtomicHabit,
  DailyProtocolsState,
  DailyQuest,
  TimetableEvent
} from '../types';
import { AppRoutePath } from '../router/routes';
import { storage } from '../services/storageService';
import { sounds } from '../services/soundEffects';
import { useAppContext } from '../context/AppContext';
import { getLocalDateKey, timeToMinutes } from '../utils/dateUtils';
import { DayBucket } from '../services/today/todayChecklistEngine';

export interface TodayChecklistItem {
  id: string;
  group: DayBucket;
  title: string;
  detail?: string;
  time?: string;
  route: AppRoutePath;
  done: boolean;
  doneAt?: string;
  xp?: number;
  source: 'protocol_morning' | 'protocol_evening' | 'timetable' | 'quest' | 'habit';
  sourceId: string;
}

function timeBucket(hhmm: string): DayBucket {
  const m = timeToMinutes(hhmm);
  if (m < 720) return 'morning';
  if (m < 1080) return 'day';
  return 'evening';
}

export function buildTodayItems(params: {
  todayKey: string;
  protocols: DailyProtocolsState;
  todayEvents: TimetableEvent[];
  dailyQuests: DailyQuest[];
  atomicHabits: AtomicHabit[];
}): TodayChecklistItem[] {
  const items: TodayChecklistItem[] = [];

  for (const step of params.protocols.morning.steps) {
    items.push({
      id: `pm_${step.id}`,
      group: 'morning',
      title: step.title,
      detail: step.subtitle,
      route: '/today',
      done: step.isCompleted,
      doneAt: step.completedAt,
      source: 'protocol_morning',
      sourceId: step.id
    });
  }

  const sortedEvents = [...params.todayEvents].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );
  for (const ev of sortedEvents) {
    if (ev.isSkipped) continue;
    items.push({
      id: `ev_${ev.id}`,
      group: timeBucket(ev.startTime),
      title: ev.title,
      detail: `${ev.startTime} – ${ev.endTime}`,
      time: ev.startTime,
      route: '/schedule/timetable',
      done: Boolean(ev.isCompleted),
      xp: ev.xpAwarded || 15,
      source: 'timetable',
      sourceId: ev.id
    });
  }

  for (const q of params.dailyQuests) {
    const group: DayBucket =
      q.category === 'routine' ? 'morning' : q.category === 'recovery' ? 'evening' : 'day';
    items.push({
      id: `q_${q.id}`,
      group,
      title: q.title,
      detail: q.description || q.category,
      route: '/planning/quests',
      done: q.isCompleted,
      doneAt: q.completedAt,
      xp: q.targetXp,
      source: 'quest',
      sourceId: q.id
    });
  }

  for (const h of params.atomicHabits) {
    items.push({
      id: `hab_${h.id}`,
      group: h.category === 'routine' || h.category === 'health' ? 'morning' : 'day',
      title: h.title,
      detail: h.category,
      route: '/today',
      done: Boolean(h.history?.[params.todayKey]),
      xp: h.xpReward || 15,
      source: 'habit',
      sourceId: h.id
    });
  }

  for (const step of params.protocols.evening.steps) {
    items.push({
      id: `pe_${step.id}`,
      group: 'evening',
      title: step.title,
      detail: step.subtitle,
      route: '/today',
      done: step.isCompleted,
      doneAt: step.completedAt,
      source: 'protocol_evening',
      sourceId: step.id
    });
  }

  return items;
}

export function useTodayItems() {
  const {
    dailyQuests,
    todayEvents,
    handleToggleDailyQuest,
    handleToggleTimetableEvent,
    handleAwardXP,
    pushUndoToast
  } = useAppContext();

  const todayKey = getLocalDateKey();
  const [protocols, setProtocols] = useState<DailyProtocolsState>(() => storage.getDailyProtocols(todayKey));
  const [habits, setHabits] = useState<AtomicHabit[]>(() => storage.getAtomicHabits());

  const items = buildTodayItems({
    todayKey,
    protocols,
    todayEvents,
    dailyQuests,
    atomicHabits: habits
  });

  const toggleItem = (item: TodayChecklistItem, isUndo = false) => {
    const wasDone = item.done;
    if (item.source === 'quest') {
      handleToggleDailyQuest(item.sourceId);
    } else if (item.source === 'timetable') {
      handleToggleTimetableEvent(item.sourceId);
    } else if (item.source === 'habit') {
      const res = storage.toggleHabit(item.sourceId, todayKey);
      setHabits([...res.habits]);
      if (res.xpAwarded) {
        handleAwardXP(res.xpAwarded, `Completed habit: ${item.title}`, res.habit.statTarget || 'discipline');
      } else {
        sounds.playClick();
      }
    } else {
      const side = item.source === 'protocol_morning' ? 'morning' : 'evening';
      const res = storage.toggleProtocolStep(side, item.sourceId);
      setProtocols({ ...res.state });
      if (res.xpAwarded) {
        handleAwardXP(res.xpAwarded, `${side === 'morning' ? 'Morning' : 'Evening'} steps complete`, side === 'morning' ? 'discipline' : 'recovery');
      } else {
        sounds.playClick();
      }
    }

    if (!wasDone && !isUndo) {
      try {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(15);
        }
      } catch {}
      pushUndoToast(
        `Done: ${item.title}`,
        item.xp ? `+${item.xp} XP` : 'Moved to Done today',
        () => toggleItem({ ...item, done: true }, true)
      );
    }
  };

  return {
    items,
    doneItems: items.filter(i => i.done),
    pendingItems: items.filter(i => !i.done),
    toggleItem
  };
}
