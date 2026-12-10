import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  Dumbbell,
  Eye,
  EyeOff,
  FileText,
  Moon,
  Plus,
  Utensils
} from 'lucide-react';
import { AppRoutePath, resolveLegacyTabToRoute } from '../router/routes';
import { useAppContext } from '../context/AppContext';
import { useHubStatus } from '../hooks/useHubStatus';
import { useTodayItems } from '../hooks/useTodayItems';
import { computeNextAction } from '../services/today/nextActionEngine';
import { storage } from '../services/storageService';
import { sounds } from '../services/soundEffects';
import { getLocalDateKey } from '../utils/dateUtils';
import { DayBucket } from '../services/today/todayChecklistEngine';
import {
  BottomSheet,
  Button,
  Card,
  ChecklistItem,
  EmptyState,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader
} from '../ui';

interface TodayPageProps {
  onNavigate: (to: AppRoutePath | string, subTab?: string) => void;
}

export const TodayPage: React.FC<TodayPageProps> = ({ onNavigate }) => {
  const {
    profile,
    settings,
    updateSettings,
    todayEvents,
    activeTemplateName,
    handleAwardXP,
    pushUndoToast,
    setIsQuickNoteOpen
  } = useAppContext();

  const [now, setNow] = useState<Date>(() => new Date());
  const [hydration, setHydration] = useState(() => storage.getHydrationState());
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
  const todayNutritionLogs = storage.getNutritionLogs().filter(l => l.date === todayKey);
  const todayRecovery = storage.getRecoveryCheckIns().find(r => r.date === todayKey);
  const nextAction = computeNextAction({
    now,
    profile,
    todayEvents,
    hydration,
    todayNutritionLogs,
    todayRecovery,
    workoutDoneToday: status.workoutDoneToday,
    alarms
  });

  const minimalMode = Boolean(settings.minimalTodayMode);
  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'short',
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

  const nextRoute = resolveLegacyTabToRoute(nextAction.targetTab, nextAction.targetSubTab);
  const buckets: { key: DayBucket; label: string }[] = [
    { key: 'morning', label: 'Morning' },
    { key: 'day', label: 'Day' },
    { key: 'evening', label: 'Evening' }
  ];

  return (
    <Screen>
      {/* 1. Compact Header Summary */}
      <Card padding="md">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-[14px] font-medium text-fg">
            <span>{formattedDate}</span>
            <span className="text-muted">·</span>
            <button
              type="button"
              onClick={() => onNavigate('/schedule/timetable')}
              className="text-accent hover:underline font-medium"
            >
              {activeTemplateName}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-fg tabular-nums">
              {doneItems.length} of {items.length} done
            </span>
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, minimalTodayMode: !minimalMode })}
              className="min-h-[36px] px-2.5 rounded-[10px] border border-border bg-bg text-[12px] font-medium text-muted flex items-center gap-1"
              title="Toggle Minimal Mode"
            >
              {minimalMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{minimalMode ? 'Minimal' : 'Full'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="min-h-[36px] min-w-[36px] px-2.5 rounded-[10px] bg-accent text-accent-fg text-[13px] font-semibold flex items-center gap-1"
              aria-label="Quick add"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
        </div>

        <ProgressBar
          value={doneItems.length}
          max={Math.max(1, items.length)}
          tone={doneItems.length === items.length && items.length > 0 ? 'success' : 'accent'}
        />
      </Card>

      {/* 2. NEXT Action Card */}
      <Card accentBorder padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-accent">
              NEXT
            </span>
            <h2 className="text-[20px] font-semibold text-fg leading-snug">
              {nextAction.title}
            </h2>
            <p className="text-[14px] text-muted">{nextAction.subtitle}</p>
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
          {/* 3. Five Quick Status Cards (Tap to Redirect) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Water Card */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigate('/health/water')}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') onNavigate('/health/water');
              }}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 cursor-pointer text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Droplets className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Water</p>
                  <p className="text-[13px] text-muted tabular-nums">
                    {hydration.currentMl} / {hydration.targetMl || 2000} ml
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                onClick={e => handleQuickWater(e, 250)}
                className="!min-h-[38px] !px-3 !text-[13px] shrink-0"
              >
                +250 ml
              </Button>
            </div>

            {/* Alarms & Reminders Card */}
            <button
              type="button"
              onClick={() => onNavigate('/schedule/alarms')}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <AlarmClock className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Alarms & Reminders</p>
                  <p className="text-[13px] text-muted truncate">
                    {status.alarmTime} · {status.pendingReminders} rem
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </button>

            {/* Food & Protein Card */}
            <button
              type="button"
              onClick={() => onNavigate('/health/food')}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Utensils className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Food & Protein</p>
                  <p className="text-[13px] text-muted tabular-nums">
                    {status.proteinToday} / {status.proteinTarget} g
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </button>

            {/* Workout Card */}
            <button
              type="button"
              onClick={() => onNavigate('/train/session')}
              className="p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-fg">Workout</p>
                  <p className="text-[13px] text-muted truncate">{status.trainSession}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            </button>

            {/* Sleep Card */}
            <button
              type="button"
              onClick={() => onNavigate('/health/sleep')}
              className="sm:col-span-2 p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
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
            <SectionHeader title="Checklist" meta={`${pendingItems.length} left`} />

            {pendingItems.length === 0 ? (
              <EmptyState
                title="All checklist items finished"
                description="Everything planned for today is in your Done list below."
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

          {/* 5. Done Today (Collapsed) */}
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
                  <p className="text-[14px] text-muted">Finished items will show here.</p>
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

      {/* Quick Add Bottom Sheet */}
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
          <ListRow
            icon={<Utensils className="w-5 h-5" />}
            title="Log meal"
            detail={status.food}
            onClick={() => {
              setIsQuickAddOpen(false);
              onNavigate('/health/food');
            }}
          />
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
