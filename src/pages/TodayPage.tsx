import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Droplets,
  Dumbbell,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Moon,
  Palmtree,
  Plus,
  Sparkles,
  Utensils
} from 'lucide-react';
import { AppRoutePath, resolveLegacyTabToRoute } from '../router/routes';
import { useAppContext } from '../context/AppContext';
import { useHubStatus } from '../hooks/useHubStatus';
import { useTodayItems } from '../hooks/useTodayItems';
import { computeNextAction, getExpectedMealSlot } from '../services/today/nextActionEngine';
import { getFilteredCatalog, HOSTEL_MEAL_PRESETS } from '../services/health/keralaFoodCatalog';
import { storage } from '../services/storageService';
import { sounds } from '../services/soundEffects';
import { getLocalDateKey } from '../utils/dateUtils';
import { MealSlot } from '../types';
import { DayBucket } from '../services/today/todayChecklistEngine';
import {
  BottomSheet,
  Button,
  Card,
  ChecklistItem,
  EmptyState,
  ListRow,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  StatusChip
} from '../ui';

interface TodayPageProps {
  onNavigate: (to: AppRoutePath | string, subTab?: string) => void;
}

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const TodayPage: React.FC<TodayPageProps> = ({ onNavigate }) => {
  const {
    profile,
    settings,
    updateSettings,
    todayEvents,
    activeTemplateName,
    isTimetablePaused,
    handleAwardXP,
    pushUndoToast,
    setIsQuickNoteOpen
  } = useAppContext();

  const [now, setNow] = useState<Date>(() => new Date());
  const [hydration, setHydration] = useState(() => storage.getHydrationState());
  const [nutritionVersion, setNutritionVersion] = useState(0);
  const [showDoneList, setShowDoneList] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const todayKey = getLocalDateKey(now);
  const status = useHubStatus();
  const { items, doneItems, pendingItems, toggleItem } = useTodayItems();

  const alarms = storage.getAlarms();
  const todayNutritionLogs = storage.getNutritionLogs().filter(l => l.date === todayKey && nutritionVersion >= 0);
  const activeMealWindow = getExpectedMealSlot(now.getHours() * 60 + now.getMinutes());
  const mealWindowLogged = Boolean(
    activeMealWindow && todayNutritionLogs.some(l => l.slot === activeMealWindow.slot)
  );
  const todayRecovery = storage.getRecoveryCheckIns().find(r => r.date === todayKey);
  const foodModuleEnabled = Boolean(settings.foodModuleEnabled);
  const nextAction = computeNextAction({
    now,
    profile,
    todayEvents,
    hydration,
    todayNutritionLogs,
    todayRecovery,
    workoutDoneToday: status.workoutDoneToday,
    alarms,
    foodModuleEnabled,
    timetablePaused: isTimetablePaused
  });

  const minimalMode = Boolean(settings.minimalTodayMode);
  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'short'
  });

  const handleQuickWater = (e: React.MouseEvent | undefined, ml: number) => {
    e?.stopPropagation();
    sounds.playWaterDrop();
    const { state, xpAwarded } = storage.addHydrationLog(ml, 'Today quick-add');
    setHydration({ ...state });
    if (xpAwarded) {
      handleAwardXP(xpAwarded, `Daily hydration goal reached (${state.targetMl} ml)`, 'recovery');
    }
    pushUndoToast(`Logged ${ml} ml water`, `${state.currentMl} / ${state.targetMl} ml`, () => {
      const id = state.logs?.[0]?.id;
      if (id) setHydration({ ...storage.deleteHydrationLog(id) });
    });
  };

  const handleQuickMeal = (e: React.MouseEvent, slot: MealSlot, slotLabel: string) => {
    e.stopPropagation();
    const preset = HOSTEL_MEAL_PRESETS.find(p => p.slot === slot) || HOSTEL_MEAL_PRESETS[0];
    const catalog = getFilteredCatalog(storage.getCustomFoods(), storage.getFoodPreferences());
    const itemsList = preset.foodIds
      .flatMap(id => {
        const f = catalog.find(item => item.id === id);
        return f && f.foodClass !== 'avoid' ? [f] : [];
      })
      .map(f => ({
        foodId: f.id,
        name: f.name,
        servings: 1,
        proteinGrams: f.proteinGrams,
        foodClass: f.foodClass
      }));
    const totalProtein = itemsList.reduce((sum, item) => sum + item.proteinGrams, 0);
    const entryId = `nut_${Date.now()}`;
    const entry = {
      id: entryId,
      date: todayKey,
      timestamp: new Date().toISOString(),
      slot,
      items: itemsList,
      totalProteinGrams: totalProtein,
      hasBalancedPlate: itemsList.length >= 2,
      notes: `Quick-logged ${preset.title}`
    };
    const allLogs = storage.getNutritionLogs();
    storage.saveNutritionLogs([entry, ...allLogs]);
    setNutritionVersion(v => v + 1);
    sounds.playHabitCheck();
    handleAwardXP(10, `Logged ${slotLabel} (${totalProtein}g protein)`, 'recovery');
    pushUndoToast(`Logged ${slotLabel}`, `${preset.title} (+${totalProtein}g protein)`, () => {
      storage.saveNutritionLogs(storage.getNutritionLogs().filter(l => l.id !== entryId));
      setNutritionVersion(v => v + 1);
    });
  };

  const nextRoute = resolveLegacyTabToRoute(nextAction.targetTab, nextAction.targetSubTab);
  const buckets: { key: DayBucket; label: string }[] = [
    { key: 'morning', label: 'Morning' },
    { key: 'day', label: 'Day' },
    { key: 'evening', label: 'Evening' }
  ];

  const waterTarget = hydration.targetMl || 2000;
  const waterDone = hydration.currentMl >= waterTarget;
  const foodDone = status.proteinToday >= status.proteinTarget;

  return (
    <Screen>
      {/* 1. Attractive Hero Greeting + Progress Ring */}
      <Card padding="lg">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <span>{formattedDate}</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => onNavigate('/schedule/timetable')}
                className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent font-medium hover:opacity-90"
              >
                {activeTemplateName}
              </button>
              {profile.currentStreak > 0 && (
                <span className="inline-flex items-center gap-1 text-fg font-medium tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-warning" />
                  {profile.currentStreak}d
                </span>
              )}
            </div>

            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-fg leading-tight truncate">
              {getGreeting(now.getHours())}, {profile.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(true)}
                className="min-h-[38px] px-3.5 rounded-[12px] bg-accent text-accent-fg text-[13px] font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Quick add
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ ...settings, minimalTodayMode: !minimalMode })}
                className="min-h-[38px] px-3 rounded-[12px] border border-border bg-bg text-[13px] font-medium text-muted hover:text-fg flex items-center gap-1.5"
              >
                {minimalMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{minimalMode ? 'Minimal on' : 'Minimal'}</span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ ...settings, travelHangoutMode: !settings.travelHangoutMode })}
                className={`min-h-[38px] px-3 rounded-[12px] border text-[13px] font-medium flex items-center gap-1.5 transition-colors ${
                  settings.travelHangoutMode
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-bg text-muted hover:text-fg'
                }`}
              >
                <Palmtree className="w-4 h-4" />
                <span>{settings.travelHangoutMode ? 'Travel / Hangout ON' : 'Travel / Hangout'}</span>
              </button>
            </div>
          </div>

          <div className="shrink-0 hidden xs:block">
            <ProgressRing
              value={doneItems.length}
              max={Math.max(1, items.length)}
              size={96}
              strokeWidth={8}
              label={`${doneItems.length}/${items.length}`}
              sublabel="done"
            />
          </div>
        </div>

        <div className="mt-4 xs:hidden space-y-1.5">
          <div className="flex justify-between text-[13px] text-muted">
            <span>Today’s progress</span>
            <span className="font-semibold text-fg tabular-nums">
              {doneItems.length} of {items.length} done
            </span>
          </div>
          <ProgressBar
            value={doneItems.length}
            max={Math.max(1, items.length)}
            tone={doneItems.length === items.length && items.length > 0 ? 'success' : 'accent'}
          />
        </div>
      </Card>

      {/* 2. NEXT Focus Banner */}
      <Card accentBorder elevated padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[12px] bg-accent text-accent-fg flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="space-y-1 min-w-0">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-accent">
                Next action
              </span>
              <h2 className="text-[19px] sm:text-[20px] font-semibold text-fg leading-snug">
                {nextAction.title}
              </h2>
              <p className="text-[14px] text-muted">{nextAction.subtitle}</p>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              sounds.playClick();
              onNavigate(nextRoute);
            }}
            className="shrink-0"
          >
            <span>{nextAction.ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {!minimalMode && (
        <>
          {/* 3. Clean Visual Status Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Water */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('/health/water')}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate('/health/water');
              }}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised space-y-3 cursor-pointer text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center">
                    <Droplets className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-fg">Water</p>
                    <p className="text-[13px] text-muted tabular-nums">
                      {hydration.currentMl} / {waterTarget} ml
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  onClick={e => handleQuickWater(e, 250)}
                  className="!min-h-[38px] !px-3 !text-[13px]"
                >
                  +250 ml
                </Button>
              </div>
              <ProgressBar value={hydration.currentMl} max={waterTarget} height="sm" tone={waterDone ? 'success' : 'accent'} />
            </div>

            {/* Alarms & Reminders */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('/schedule/alarms')}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate('/schedule/alarms');
              }}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-2 cursor-pointer text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <AlarmClock className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Alarms & Reminders</p>
                  <p className="text-[13px] text-muted truncate">
                    {status.alarmTime} · {status.pendingReminders} open
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                onClick={e => {
                  e.stopPropagation();
                  onNavigate('/schedule/bedside');
                }}
                className="!min-h-[38px] !px-3 !text-[13px] shrink-0"
              >
                <BedDouble className="w-4 h-4" /> Bedside
              </Button>
            </div>

            {/* Food & Protein (shown only when Food module is active) */}
            {foodModuleEnabled && (
              <div
                role="button"
                tabIndex={0}
                onClick={() => onNavigate('/health/food')}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') onNavigate('/health/food');
                }}
                className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised space-y-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                      <Utensils className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-fg">Food & Protein</p>
                      <p className="text-[13px] text-muted tabular-nums">
                        {status.proteinToday} / {status.proteinTarget} g
                      </p>
                    </div>
                  </div>
                  {activeMealWindow && !mealWindowLogged ? (
                    <Button
                      variant="secondary"
                      onClick={e => handleQuickMeal(e, activeMealWindow.slot, activeMealWindow.label)}
                      className="!min-h-[38px] !px-3 !text-[13px] shrink-0"
                    >
                      + {activeMealWindow.label.replace('Evening ', '')}
                    </Button>
                  ) : (
                    <ArrowRight className="w-4 h-4 text-muted shrink-0" />
                  )}
                </div>
                <ProgressBar value={status.proteinToday} max={status.proteinTarget} height="sm" tone={foodDone ? 'success' : 'accent'} />
              </div>
            )}

            {/* Workout & Sleep */}
            <button
              type="button"
              onClick={() => onNavigate('/train/session')}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-2 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Workout</p>
                  <p className="text-[13px] text-muted truncate">{status.trainSession}</p>
                </div>
              </div>
              <StatusChip status={status.workoutDoneToday ? 'done' : 'not_started'} />
            </button>

            {/* Sleep */}
            <button
              type="button"
              onClick={() => onNavigate('/health/sleep')}
              className="sm:col-span-2 p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-[10px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Moon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Sleep & Recovery</p>
                  <p className="text-[13px] text-muted truncate">{status.sleep}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </button>
          </div>

          {/* 4. Checklist */}
          <Card padding="md" className="space-y-4">
            <SectionHeader title="Today’s checklist" meta={`${pendingItems.length} left`} />

            {pendingItems.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="w-5 h-5" />}
                title="All checklist items finished"
                description="Everything planned for today is in Done today."
                actionLabel="Show Done today"
                onAction={() => setShowDoneList(true)}
              />
            ) : (
              <div className="space-y-4">
                {buckets.map(b => {
                  const all = items.filter(i => i.group === b.key);
                  const pending = all.filter(i => !i.done);
                  const done = all.length - pending.length;
                  if (pending.length === 0) return null;
                  return (
                    <div key={b.key} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-[14px] font-semibold text-muted">{b.label}</h3>
                        <span className="text-[12px] text-muted tabular-nums">
                          {done} of {all.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {pending.map(item => (
                          <ChecklistItem
                            key={item.id}
                            title={item.title}
                            detail={item.detail}
                            time={item.time}
                            xp={item.xp}
                            completed={false}
                            onToggle={() => toggleItem(item)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* 5. Done Today */}
          <Card padding="md" className="space-y-3">
            <button
              type="button"
              onClick={() => setShowDoneList(s => !s)}
              className="w-full min-h-[44px] flex items-center justify-between text-left"
            >
              <span className="text-[16px] font-semibold text-fg">
                Done today ({doneItems.length})
              </span>
              <span className="text-[13px] text-muted flex items-center gap-1">
                {showDoneList ? 'Hide' : 'Show'}
                {showDoneList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {showDoneList && (
              <div className="space-y-2">
                {doneItems.length === 0 ? (
                  <p className="text-[14px] text-muted">Finished items appear here with Undo.</p>
                ) : (
                  doneItems.map(item => (
                    <ChecklistItem
                      key={item.id}
                      title={item.title}
                      detail={item.detail}
                      time={item.doneAt ? new Date(item.doneAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : item.time}
                      xp={item.xp}
                      completed
                      onToggle={() => toggleItem(item, true)}
                    />
                  ))
                )}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Quick Add Sheet */}
      <BottomSheet isOpen={isQuickAddOpen} onClose={() => setIsQuickAddOpen(false)} title="Quick add">
        <div className="space-y-2">
          <ListRow
            icon={<Droplets className="w-5 h-5" />}
            title="Log 250 ml water"
            detail={status.water}
            onClick={() => {
              handleQuickWater(undefined, 250);
              setIsQuickAddOpen(false);
            }}
          />
          {foodModuleEnabled && (
            <ListRow
              icon={<Utensils className="w-5 h-5" />}
              title="Log meal"
              detail={status.food}
              onClick={() => {
                setIsQuickAddOpen(false);
                onNavigate('/health/food');
              }}
            />
          )}
          <ListRow
            icon={<Moon className="w-5 h-5" />}
            title="Log sleep"
            detail={status.sleep}
            onClick={() => {
              setIsQuickAddOpen(false);
              onNavigate('/health/sleep');
            }}
          />
          <ListRow
            icon={<FileText className="w-5 h-5" />}
            title="Quick note"
            detail="Capture a thought"
            onClick={() => {
              setIsQuickAddOpen(false);
              setIsQuickNoteOpen(true);
            }}
          />
        </div>
      </BottomSheet>
    </Screen>
  );
};
