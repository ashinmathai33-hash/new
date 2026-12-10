import React, { useState, useEffect } from 'react';
import {
  AlarmClock,
  ArrowRight,
  BedDouble,
  Check,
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
import {
  AppSettings,
  ConfidenceQuest,
  DailyProtocolsState,
  DailyQuest,
  Exercise,
  HydrationState,
  NutritionLogEntry,
  StatType,
  TimetableEvent,
  UserProfile
} from '../../../types';
import { sounds } from '../../../services/soundEffects';
import { storage } from '../../../services/storageService';
import { computeNextAction } from '../../../services/today/nextActionEngine';
import {
  buildTodayChecklist,
  buildUnifiedTodayLog,
  DayBucket,
  getLast7DaysActivity,
  TodayChecklistEntry
} from '../../../services/today/todayChecklistEngine';
import { getLocalDateKey } from '../../../utils/dateUtils';
import {
  BottomSheet,
  Button,
  Card,
  ChecklistItem,
  EmptyState,
  ListRow,
  ProgressBar,
  Screen,
  SectionHeader,
  StatusChip
} from '../../../ui';

interface DashboardViewProps {
  profile: UserProfile;
  dailyQuests: DailyQuest[];
  onToggleQuest: (questId: string) => void;
  todayEvents: TimetableEvent[];
  onToggleTimetableEvent?: (eventId: string) => void;
  activeTemplateName: string;
  confidenceQuest: ConfidenceQuest | null;
  exercises: Exercise[];
  onNavigate: (tab: string, subTab?: string) => void;
  settings: AppSettings;
  onUpdateSettings?: (settings: AppSettings) => void;
  onAwardXP?: (amount: number, description: string, stat: StatType) => void;
  onStartBedsideMode?: () => void;
  onOpenQuickNote?: () => void;
  onPushUndoToast?: (title: string, description: string, undo: () => void) => void;
  activeAlarmState?: {
    isRinging: boolean;
    inWakeWindow: boolean;
    pendingCheckIn: boolean;
    alarmLabel?: string;
  };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  dailyQuests,
  onToggleQuest,
  todayEvents,
  onToggleTimetableEvent,
  activeTemplateName,
  onNavigate,
  settings,
  onUpdateSettings,
  onAwardXP,
  onStartBedsideMode,
  onOpenQuickNote,
  onPushUndoToast,
  activeAlarmState
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [hydration, setHydration] = useState<HydrationState>(() => storage.getHydrationState());
  const [protocols, setProtocols] = useState<DailyProtocolsState>(() => storage.getDailyProtocols());
  const [nutritionLogsAll] = useState<NutritionLogEntry[]>(() => storage.getNutritionLogs());
  const [showDoneList, setShowDoneList] = useState(false);
  const [showTodayLog, setShowTodayLog] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const todayKey = getLocalDateKey(now);
  const alarms = storage.getAlarms();
  const nextAlarm = alarms.find(a => a.enabled) || alarms[0];
  const todayNutritionLogs = nutritionLogsAll.filter(l => l.date === todayKey);
  const totalProteinToday = todayNutritionLogs.reduce((sum, l) => sum + l.totalProteinGrams, 0);
  const proteinTarget = settings.proteinGoalGrams || storage.getNutritionSettings().proteinTargetGrams || 70;
  const fitnessProfile = storage.getFitnessProfile();
  const workoutDoneToday = fitnessProfile.lastWorkoutDate === todayKey;
  const todayRecovery = storage.getRecoveryCheckIns().find(r => r.date === todayKey);

  const nextAction = computeNextAction({
    now,
    profile,
    todayEvents,
    hydration,
    todayNutritionLogs,
    todayRecovery,
    workoutDoneToday,
    alarms,
    activeAlarmState
  });

  const checklist = buildTodayChecklist(protocols, todayEvents, dailyQuests);
  const doneItems = checklist.filter(i => i.completed);
  const totalCount = checklist.length;
  const doneCount = doneItems.length;

  const minimalMode = Boolean(settings.minimalTodayMode);
  const weekStrip = getLast7DaysActivity(storage.getXPTransactions(), todayKey);
  const unifiedLog = buildUnifiedTodayLog(todayKey, hydration, nutritionLogsAll, checklist);

  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });

  const toggleItem = (entry: TodayChecklistEntry, isUndo = false) => {
    const wasCompleted = entry.completed;
    if (entry.sourceType === 'quest') {
      onToggleQuest(entry.sourceId);
    } else if (entry.sourceType === 'timetable') {
      onToggleTimetableEvent?.(entry.sourceId);
    } else {
      const side = entry.sourceType === 'protocol_morning' ? 'morning' : 'evening';
      const { state, xpAwarded } = storage.toggleProtocolStep(side, entry.sourceId);
      setProtocols({ ...state });
      if (xpAwarded && onAwardXP) {
        onAwardXP(xpAwarded, `${side === 'morning' ? 'Morning' : 'Evening'} steps complete`, side === 'morning' ? 'discipline' : 'recovery');
      }
    }

    if (!wasCompleted && !isUndo) {
      sounds.playQuestComplete();
      try {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(15);
        }
      } catch {}
      onPushUndoToast?.(
        `Done: ${entry.title}`,
        entry.xp ? `+${entry.xp} XP` : 'Moved to Done today',
        () => toggleItem({ ...entry, completed: true }, true)
      );
    }
  };

  const handleQuickWater = (ml: number) => {
    sounds.playWaterDrop();
    const { state, xpAwarded } = storage.addHydrationLog(ml, 'Today quick-add');
    setHydration({ ...state });
    if (xpAwarded) {
      onAwardXP?.(xpAwarded, `Daily hydration goal reached (${state.targetMl} ml)`, 'recovery');
    }
    onPushUndoToast?.(`Logged ${ml} ml water`, `${state.currentMl} / ${state.targetMl} ml`, () => {
      const firstId = state.logs?.[0]?.id;
      if (firstId) {
        setHydration({ ...storage.deleteHydrationLog(firstId) });
      }
    });
  };

  const buckets: { key: DayBucket; label: string }[] = [
    { key: 'morning', label: 'Morning' },
    { key: 'day', label: 'Day' },
    { key: 'evening', label: 'Evening' }
  ];

  const waterTarget = hydration.targetMl || 2000;

  return (
    <Screen>
      {/* 1. Compact Progress Summary Row */}
      <Card padding="md">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--text)]">
            <span>{formattedDate}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-[13px] font-medium text-[var(--accent)] hover:underline"
            >
              {activeTemplateName}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] font-semibold text-[var(--text)] tabular-nums">
              {doneCount} of {totalCount} done
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings?.({ ...settings, minimalTodayMode: !minimalMode })}
              className="min-h-[36px] px-2.5 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] text-[12px] font-medium text-[var(--text-muted)] flex items-center gap-1"
              title="Toggle Minimal Mode"
            >
              {minimalMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{minimalMode ? 'Minimal' : 'Full'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              className="min-h-[36px] min-w-[36px] px-2.5 rounded-[10px] text-[13px] font-semibold flex items-center gap-1"
              aria-label="Quick add"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
        </div>

        <ProgressBar value={doneCount} max={Math.max(1, totalCount)} tone={doneCount === totalCount ? 'success' : 'accent'} />

        {/* 7-day check strip */}
        {!minimalMode && (
          <div className="grid grid-cols-7 gap-1.5 mt-3 pt-3 border-t border-[var(--border)]">
            {weekStrip.map(day => (
              <div key={day.dateKey} className="flex flex-col items-center gap-1">
                <span className="text-[12px] text-[var(--text-muted)]">{day.label}</span>
                <span
                  style={{
                    backgroundColor: day.active ? 'var(--success-soft)' : 'var(--elevated)',
                    color: day.active ? 'var(--success)' : 'var(--text-muted)',
                    borderColor: day.isToday ? 'var(--accent)' : 'transparent'
                  }}
                  className="w-7 h-7 rounded-full border flex items-center justify-center text-[12px] font-semibold"
                >
                  {day.active ? <Check className="w-3.5 h-3.5" /> : '·'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* 2. NEXT Action Card (1 item, 1 primary button) */}
      <Card accentBorder padding="lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              NEXT
            </span>
            <h2 className="text-[20px] font-semibold text-[var(--text)] leading-snug">
              {nextAction.title}
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">{nextAction.subtitle}</p>
          </div>
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              sounds.playClick();
              onNavigate(nextAction.targetTab, nextAction.targetSubTab);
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
          {/* 3. Compact Health Strip (Water + Protein) */}
          <Card padding="md" className="space-y-3">
            <SectionHeader
              title="Today’s Fuel"
              action={
                onStartBedsideMode && nextAlarm ? (
                  <button
                    type="button"
                    onClick={onStartBedsideMode}
                    className="text-[13px] font-medium text-[var(--accent)] flex items-center gap-1"
                  >
                    <BedDouble className="w-4 h-4" /> Bedside ({nextAlarm.time})
                  </button>
                ) : null
              }
            />

            <div className="space-y-2.5">
              {/* Water 1-tap row */}
              <div
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                className="p-3 rounded-[12px] border space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('health', 'hydration')}
                    className="flex items-center gap-2 text-left min-w-0"
                  >
                    <Droplets className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-[15px] font-medium text-[var(--text)]">Water</span>
                    <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
                      {hydration.currentMl} / {waterTarget} ml
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="secondary" onClick={() => handleQuickWater(250)} className="!min-h-[38px] !px-3 !text-[13px]">
                      +250 ml
                    </Button>
                    <StatusChip status={hydration.currentMl >= waterTarget ? 'done' : hydration.currentMl > 0 ? 'in_progress' : 'not_started'} />
                  </div>
                </div>
                <ProgressBar value={hydration.currentMl} max={waterTarget} height="sm" tone={hydration.currentMl >= waterTarget ? 'success' : 'accent'} />
              </div>

              {/* Protein row */}
              <button
                type="button"
                onClick={() => onNavigate('health', 'nutrition')}
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                className="w-full p-3 rounded-[12px] border text-left space-y-2 hover:bg-[var(--elevated)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <span className="text-[15px] font-medium text-[var(--text)]">Protein & Meals</span>
                    <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
                      {totalProteinToday} / {proteinTarget} g
                    </span>
                  </div>
                  <StatusChip status={totalProteinToday >= proteinTarget ? 'done' : todayNutritionLogs.length > 0 ? 'in_progress' : 'not_started'} />
                </div>
                <ProgressBar value={totalProteinToday} max={proteinTarget} height="sm" tone={totalProteinToday >= proteinTarget ? 'success' : 'accent'} />
              </button>
            </div>
          </Card>

          {/* 4. Checklist Grouped by Morning / Day / Evening (Unfinished items only) */}
          <Card padding="md" className="space-y-4">
            <SectionHeader
              title="Checklist"
              meta={`${totalCount - doneCount} remaining`}
            />

            {totalCount - doneCount === 0 ? (
              <EmptyState
                icon={<Check className="w-5 h-5" />}
                title="Everything on Today’s checklist is done"
                description="Review what you finished below or open Train / Health to log extra work."
                actionLabel="View Done today"
                onAction={() => setShowDoneList(true)}
              />
            ) : (
              <div className="space-y-4">
                {buckets.map(bucket => {
                  const allInBucket = checklist.filter(i => i.bucket === bucket.key);
                  const pendingInBucket = allInBucket.filter(i => !i.completed);
                  const doneInBucket = allInBucket.length - pendingInBucket.length;
                  if (pendingInBucket.length === 0) return null;

                  return (
                    <div key={bucket.key} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-[14px] font-semibold text-[var(--text-muted)]">
                          {bucket.label}
                        </h3>
                        <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                          {doneInBucket} of {allInBucket.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {pendingInBucket.map(item => (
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

          {/* 5. Done Today (Collapsible, Always 1 Tap Away) + Unified Today Log */}
          <Card padding="md" className="space-y-3">
            <button
              type="button"
              onClick={() => setShowDoneList(s => !s)}
              className="w-full min-h-[44px] flex items-center justify-between text-left"
            >
              <span className="text-[16px] font-semibold text-[var(--text)]">
                Done today ({doneCount})
              </span>
              <span className="text-[13px] text-[var(--text-muted)] flex items-center gap-1">
                {showDoneList ? 'Hide' : 'Show'}
                {showDoneList ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            {showDoneList && (
              <div className="space-y-3 pt-1">
                {doneItems.length === 0 ? (
                  <p className="text-[14px] text-[var(--text-muted)]">
                    Finished checklist items appear here with completion time and Undo.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {doneItems.map(item => (
                      <ChecklistItem
                        key={item.id}
                        title={item.title}
                        detail={item.detail}
                        time={item.completedAt ? new Date(item.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : item.time}
                        xp={item.xp}
                        completed
                        onToggle={() => toggleItem(item, true)}
                      />
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={() => setShowTodayLog(s => !s)}
                    className="text-[13px] font-medium text-[var(--accent)]"
                  >
                    {showTodayLog ? 'Hide full Today log' : `View full Today log (${unifiedLog.length} entries)`}
                  </button>

                  {showTodayLog && (
                    <div className="space-y-2 mt-3">
                      {unifiedLog.map(entry => (
                        <ListRow
                          key={entry.id}
                          title={entry.title}
                          detail={entry.time}
                          trailing={entry.xp ? <span className="text-[12px] text-[var(--text-muted)] tabular-nums">+{entry.xp} XP</span> : undefined}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      {/* Quick Add Bottom Sheet */}
      <BottomSheet
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        title="Quick add"
      >
        <div className="space-y-2">
          <ListRow
            icon={<Droplets className="w-5 h-5" />}
            title="Log 250 ml water"
            detail={`Currently ${hydration.currentMl} / ${waterTarget} ml`}
            onClick={() => {
              handleQuickWater(250);
              setIsQuickAddOpen(false);
            }}
          />
          <ListRow
            icon={<Utensils className="w-5 h-5" />}
            title="Log meal"
            detail="Open Hostel Food & Protein tracker"
            onClick={() => {
              setIsQuickAddOpen(false);
              onNavigate('health', 'nutrition');
            }}
          />
          <ListRow
            icon={<Dumbbell className="w-5 h-5" />}
            title="Start workout"
            detail="Express, Standard, or Full session"
            onClick={() => {
              setIsQuickAddOpen(false);
              onNavigate('train', 'session');
            }}
          />
          <ListRow
            icon={<Moon className="w-5 h-5" />}
            title="Log sleep"
            detail="Record last night & Sleep Guard"
            onClick={() => {
              setIsQuickAddOpen(false);
              onNavigate('health', 'sleep');
            }}
          />
          <ListRow
            icon={<AlarmClock className="w-5 h-5" />}
            title="Start Bedside Mode"
            detail={nextAlarm ? `Alarm set for ${nextAlarm.time}` : 'Configure morning alarm'}
            onClick={() => {
              setIsQuickAddOpen(false);
              if (onStartBedsideMode && nextAlarm) onStartBedsideMode();
              else onNavigate('schedule', 'alarms');
            }}
          />
          {onOpenQuickNote && (
            <ListRow
              icon={<FileText className="w-5 h-5" />}
              title="Quick note"
              detail="Capture an idea or reminder"
              onClick={() => {
                setIsQuickAddOpen(false);
                onOpenQuickNote();
              }}
            />
          )}
        </div>
      </BottomSheet>
    </Screen>
  );
};
