import { describe, it, expect, beforeEach } from 'vitest';

const memoryStore = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (memoryStore.has(k) ? memoryStore.get(k)! : null),
  setItem: (k: string, v: string) => memoryStore.set(k, String(v)),
  removeItem: (k: string) => memoryStore.delete(k),
  clear: () => memoryStore.clear(),
  key: (i: number) => Array.from(memoryStore.keys())[i] ?? null,
  get length() {
    return memoryStore.size;
  }
};

import {
  getLocalDateKey,
  getLocalYesterdayKey,
  addDaysLocalKey,
  computeSleepDurationMinutes,
  formatDurationMinutes
} from '../src/utils/dateUtils';
import { processXPGain } from '../src/services/rpgEngine';
import { storage } from '../src/services/storageService';
import { computeNextAction } from '../src/services/today/nextActionEngine';
import {
  getFilteredCatalog,
  getHostelMessSwapBackups
} from '../src/services/health/keralaFoodCatalog';
import { evaluateWakeWindow } from '../src/services/wake/alarmEngine';

describe('dateUtils', () => {
  it('formats local date keys without UTC drift', () => {
    const d = new Date(2026, 11, 10, 0, 15, 0);
    expect(getLocalDateKey(d)).toBe('2026-12-10');
    expect(getLocalYesterdayKey(d)).toBe('2026-12-09');
    expect(addDaysLocalKey(2, '2026-12-10')).toBe('2026-12-12');
  });

  it('computes overnight sleep durations accurately', () => {
    expect(computeSleepDurationMinutes('23:30', '06:30')).toBe(420);
    expect(computeSleepDurationMinutes('01:00', '07:15')).toBe(375);
    expect(formatDurationMinutes(435)).toBe('7h 15m');
  });
});

describe('rpgEngine', () => {
  it('applies soft cap and updates speed stat using local date', () => {
    const now = new Date(2026, 11, 10, 8, 0, 0);
    const baseProfile = {
      ...storage.getProfile(),
      level: 1,
      currentXP: 0,
      totalXP: 0,
      todayXP: 340,
      todayDate: '2026-12-10',
      lastActiveDate: '2026-12-10'
    };
    const res = processXPGain(baseProfile, 30, 'speed', 350, now);
    expect(res.actualXpAdded).toBe(18);
    expect(res.softCapped).toBe(true);
    expect(res.updatedProfile.stats.speed).toBeGreaterThan(baseProfile.stats.speed);
  });
});

describe('hydration & backup migrations', () => {
  beforeEach(() => {
    memoryStore.clear();
  });

  it('defaults to 2000ml, clamps 1000..5000, records logs[], and awards XP once without mutating profile', () => {
    const initialProfile = storage.getProfile();
    const initialXP = initialProfile.totalXP;

    let h = storage.getHydrationState();
    expect(h.targetMl).toBe(2000);
    expect(h.logs).toEqual([]);

    h = storage.setHydrationTarget(9000);
    expect(h.targetMl).toBe(5000);
    h = storage.setHydrationTarget(500);
    expect(h.targetMl).toBe(1000);
    h = storage.setHydrationTarget(2000);

    const r1 = storage.addHydrationLog(1200, 'morning');
    expect(r1.xpAwarded).toBeUndefined();
    expect(r1.state.currentMl).toBe(1200);
    expect(r1.state.logs?.length).toBe(1);

    const r2 = storage.addHydrationLog(900, 'afternoon');
    expect(r2.xpAwarded).toBe(25);
    expect(r2.state.currentMl).toBe(2100);
    expect(storage.getProfile().totalXP).toBe(initialXP);

    const entryId = r2.state.logs![0].id;
    const afterDelete = storage.deleteHydrationLog(entryId);
    expect(afterDelete.currentMl).toBe(1200);
    const r3 = storage.addHydrationLog(900);
    expect(r3.xpAwarded).toBeUndefined();
  });

  it('migrates v2.0.0 backups to v3.0.0 and backfills speed stat', () => {
    const v2Backup = {
      version: '2.0.0',
      profile: {
        level: 4,
        totalXP: 450,
        stats: { strength: 20 }
      },
      hydrationState: {
        date: getLocalDateKey(),
        targetMl: 6000,
        currentMl: 1500,
        streak: 2
      }
    };
    const res = storage.validateAndMigrateBackup(v2Backup);
    expect(res.valid).toBe(true);
    expect(res.data?.version).toBe('3.0.0');
    expect(typeof res.data?.profile.stats.speed).toBe('number');
    expect(res.data?.hydrationState?.targetMl).toBe(5000);
    expect(res.data?.hydrationState?.logs?.length).toBe(1);
  });
});

describe('kerala hostel nutrition catalog', () => {
  it('excludes eggs and chicken while keeping fish, milk, and matta rice', () => {
    const catalog = getFilteredCatalog([], {});
    const eggs = catalog.find(f => f.id === 'food_eggs');
    const chicken = catalog.find(f => f.id === 'food_chicken');
    const mathi = catalog.find(f => f.id === 'food_mathi');
    const buffalo = catalog.find(f => f.id === 'food_buffalo');

    expect(eggs?.foodClass).toBe('avoid');
    expect(chicken?.foodClass).toBe('avoid');
    expect(mathi?.foodClass).toBe('comfortable');
    expect(buffalo?.foodClass).toBe('sometimes');

    const swaps = getHostelMessSwapBackups([], {});
    expect(swaps.some(s => s.id === 'food_eggs' || s.id === 'food_chicken')).toBe(false);
    expect(swaps.some(s => s.id === 'food_mathi')).toBe(true);
  });
});

describe('nextActionEngine & wake window', () => {
  it('prioritizes alarm over water/workout and enforces Sleep Guard', () => {
    const profile = storage.getProfile();
    const alarm = storage.getAlarms()[0];

    const action = computeNextAction({
      now: new Date(2026, 11, 10, 6, 15, 0),
      profile,
      todayEvents: [],
      hydration: storage.getHydrationState(),
      todayNutritionLogs: [],
      workoutDoneToday: false,
      alarms: [alarm],
      activeAlarmState: { isRinging: true, inWakeWindow: false, pendingCheckIn: false, alarmLabel: 'Wake' }
    });
    expect(action.kind).toBe('alarm');

    const wakeEvalShort = evaluateWakeWindow(alarm, new Date(2026, 11, 10, 6, 10, 0), 330, '00:40');
    expect(wakeEvalShort.inWakeWindow).toBe(true);
    expect(wakeEvalShort.sleepGuardPassed).toBe(false);
    expect(wakeEvalShort.potentialEarlyBirdXP).toBe(0);

    const wakeEvalGood = evaluateWakeWindow(alarm, new Date(2026, 11, 10, 6, 10, 0), 450, '22:40');
    expect(wakeEvalGood.inWakeWindow).toBe(true);
    expect(wakeEvalGood.sleepGuardPassed).toBe(true);
    expect(wakeEvalGood.potentialEarlyBirdXP).toBeGreaterThan(0);
  });
});

import { parseHashToRoute, resolveLegacyTabToRoute } from '../src/router/routes';
import { buildTodayItems } from '../src/hooks/useTodayItems';
import { computeHubStatusSummary } from '../src/hooks/useHubStatus';

describe('hash router & compatibility adapter', () => {
  it('parses known routes and falls back unknown routes to /today', () => {
    expect(parseHashToRoute('')).toBe('/today');
    expect(parseHashToRoute('#/schedule/alarms')).toBe('/schedule/alarms');
    expect(parseHashToRoute('#/health/water?foo=1')).toBe('/health/water');
    expect(parseHashToRoute('#/does/not/exist')).toBe('/today');
  });

  it('maps legacy tab/subTab navigation calls to hash routes', () => {
    expect(resolveLegacyTabToRoute('reminders')).toBe('/schedule/reminders');
    expect(resolveLegacyTabToRoute('health', 'nutrition')).toBe('/health/food');
    expect(resolveLegacyTabToRoute('train', 'benchmarks')).toBe('/train/tests');
    expect(resolveLegacyTabToRoute('focus')).toBe('/mind/focus');
  });
});

describe('Today items & Hub status summaries', () => {
  beforeEach(() => {
    memoryStore.clear();
  });

  it('builds consistent checklist items and hub status lines', () => {
    const todayKey = getLocalDateKey();
    const protocols = storage.getDailyProtocols(todayKey);
    const quests = storage.getDailyQuests();
    const habits = storage.getAtomicHabits();
    const events = storage.getEvents().filter(e => e.templateId === 'tmpl_college');

    const items = buildTodayItems({
      todayKey,
      protocols,
      todayEvents: events,
      dailyQuests: quests,
      atomicHabits: habits
    });

    expect(items.some(i => i.group === 'morning')).toBe(true);
    expect(items.some(i => i.group === 'evening')).toBe(true);

    const summary = computeHubStatusSummary({
      todayKey,
      activeTemplateName: 'College',
      todayEventsCount: events.length,
      pendingReminders: 2,
      proteinGoalGrams: 70
    });
    expect(summary.timetable).toContain('College mode');
    expect(summary.reminders).toBe('2 pending');
    expect(summary.water).toContain('2000 ml');
  });
});

import { evaluateDueNotifications } from '../src/services/notifications/notificationEngine';
import { BUILTIN_ALARM_SOUNDS } from '../src/services/wake/alarmAudioPlayer';

describe('notifications & alarm sound defaults', () => {
  it('provides gentle_chime as default built-in sound and dispatches due notifications without duplicates', () => {
    expect(BUILTIN_ALARM_SOUNDS.some(s => s.id === 'gentle_chime')).toBe(true);

    const now = new Date(2026, 11, 10, 15, 0, 0);
    const todayKey = getLocalDateKey(now);
    const sentKeys = new Set<string>();
    const settings = { ...storage.getSettings(), notificationsEnabled: true };
    const profile = storage.getProfile();
    const hydration = storage.getHydrationState(now);
    const reminders = [
      {
        id: 'rem_test',
        title: 'Stretch & water',
        dueDate: todayKey,
        dueTime: '15:00',
        recurringType: 'none' as const,
        isCompleted: false,
        createdAt: now.toISOString()
      }
    ];

    const first = evaluateDueNotifications({
      now,
      settings,
      profile,
      hydration,
      reminders,
      todayEvents: [],
      sentKeys
    });
    expect(first.some(n => n.title.includes('Stretch & water'))).toBe(true);
    first.forEach(n => sentKeys.add(n.key));

    const second = evaluateDueNotifications({
      now,
      settings,
      profile,
      hydration,
      reminders,
      todayEvents: [],
      sentKeys
    });
    expect(second.length).toBe(0);
  });
});

import fs from 'fs';
import path from 'path';
import {
  encryptTokenWithPassphrase,
  decryptTokenWithPassphrase
} from '../src/services/githubGistSyncService';
import {
  getRouteMeta,
  ROUTE_TABLE
} from '../src/router/routes';

describe('encrypted cloud sync vault', () => {
  it('encrypts and decrypts PAT with PBKDF2 + AES-GCM and rejects wrong passphrases', async () => {
    const sampleToken = 'ghp_levelup_test_token_1234567890';
    const envelope = await encryptTokenWithPassphrase(sampleToken, 'hostel-secret-99');
    expect(envelope.v).toBe(1);
    expect(envelope.ciphertext).not.toContain(sampleToken);

    const decrypted = await decryptTokenWithPassphrase(envelope, 'hostel-secret-99');
    expect(decrypted).toBe(sampleToken);

    await expect(decryptTokenWithPassphrase(envelope, 'wrong-passphrase')).rejects.toThrow();
  });
});

describe('router & typography CI gates', () => {
  it('resolves hash routes, parent hubs, and legacy tabs safely', () => {
    expect(parseHashToRoute('')).toBe('/today');
    expect(parseHashToRoute('#/unknown/page')).toBe('/today');
    expect(parseHashToRoute('#/schedule/alarms')).toBe('/schedule/alarms');
    expect(getRouteMeta('/schedule/alarms').parent).toBe('/schedule');
    expect(resolveLegacyTabToRoute('timetable', 'alarms')).toBe('/schedule/alarms');
    expect(Object.keys(ROUTE_TABLE).length).toBeGreaterThanOrEqual(20);
  });

  it('enforces >= 12px typography across all src/ UI and pages (no tiny text classes)', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const tinyPattern = /\btext-\[(?:9|10|11)px\]|\btext-2xs\b/;
    const offenders: string[] = [];

    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) {
          const content = fs.readFileSync(full, 'utf8');
          if (tinyPattern.test(content)) {
            offenders.push(path.relative(process.cwd(), full));
          }
        }
      }
    };

    walk(srcRoot);
    expect(offenders).toEqual([]);
  });
});

import {
  isTimetablePausedForDate,
  resolveActiveTemplateForDate,
  resolveEventsForDate
} from '../src/services/schedule/activeScheduleResolver';

describe('Kochi routine, weekend auto-switch & food pause', () => {
  it('auto-switches weekends (Sat vs Sun split) and pauses timetable when Travel/Hangout or Weekend-Off is active', () => {
    memoryStore.clear();
    const templates = storage.getTemplates();
    const events = storage.getEvents();
    const settings = storage.getSettings();

    expect(settings.foodModuleEnabled).toBe(false);

    // Thursday 2026-12-10 -> Work (9 AM - 6 PM)
    const thuTpl = resolveActiveTemplateForDate({
      dateKey: '2026-12-10',
      dateModes: [],
      templates,
      weekendAutoSwitch: true
    });
    expect(thuTpl?.id).toBe('tmpl_work');
    const thuEvents = resolveEventsForDate({
      events,
      templateId: thuTpl?.id,
      dateKey: '2026-12-10',
      paused: false
    });
    expect(thuEvents.some(e => e.startTime === '06:15')).toBe(true);

    // Saturday 2026-12-12 -> Weekend (Sat events only)
    const satTpl = resolveActiveTemplateForDate({
      dateKey: '2026-12-12',
      dateModes: [],
      templates,
      weekendAutoSwitch: true
    });
    expect(satTpl?.id).toBe('tmpl_personal');
    const satEvents = resolveEventsForDate({
      events,
      templateId: satTpl?.id,
      dateKey: '2026-12-12',
      paused: false
    });
    expect(satEvents.some(e => e.id.startsWith('evt_we_sat_'))).toBe(true);
    expect(satEvents.some(e => e.id.startsWith('evt_we_sun_'))).toBe(false);

    // Turn off timetable ONLY on Sat/Sun
    const satOff = isTimetablePausedForDate('2026-12-12', { ...settings, weekendTimetableOff: true }, satTpl);
    const thuStillOn = isTimetablePausedForDate('2026-12-10', { ...settings, weekendTimetableOff: true }, thuTpl);
    expect(satOff.paused).toBe(true);
    expect(satOff.reason).toBe('weekend_off');
    expect(thuStillOn.paused).toBe(false);

    // Meal prompt is skipped when Food module is paused
    const nextWithFoodOff = computeNextAction({
      now: new Date(2026, 11, 10, 12, 30, 0),
      profile: storage.getProfile(),
      todayEvents: [],
      hydration: { ...storage.getHydrationState(), currentMl: 2000 },
      todayNutritionLogs: [],
      workoutDoneToday: false,
      alarms: storage.getAlarms(),
      foodModuleEnabled: false
    });
    expect(nextWithFoodOff.kind).not.toBe('meal');
  });

  it('emits a 22:15 bedside wind-down notification before 22:30 sleep time', () => {
    const now = new Date(2026, 11, 10, 22, 15, 0);
    const due = evaluateDueNotifications({
      now,
      settings: { ...storage.getSettings(), notificationsEnabled: true },
      profile: { ...storage.getProfile(), sleepTime: '22:30' },
      hydration: { ...storage.getHydrationState(now), currentMl: 2000 },
      reminders: [],
      todayEvents: [],
      sentKeys: new Set()
    });
    expect(due.some(n => n.tag === 'levelup-bedside-prep')).toBe(true);
  });
});
