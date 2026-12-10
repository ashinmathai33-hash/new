import React, { useEffect, useState, Suspense, lazy } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Brain,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Dumbbell,
  Eye,
  HeartPulse,
  Home,
  Info,
  Play,
  Target,
  Trophy
} from 'lucide-react';
import {
  CardioSession,
  Exercise,
  ReflexScore,
  WorkoutLog
} from '../../../types';
import {
  CompletedWorkoutSession,
  ExerciseProgressionState,
  GeneratedWorkout,
  TrainingEnvironment,
  UserFitnessProfile
} from '../../../services/fitness/fitnessTypes';
import { generateWorkoutForDay } from '../../../services/fitness/workoutGenerator';
import { getExerciseById } from '../../../services/fitness/exerciseRegistry';
import { storage } from '../../../services/storageService';
import { sounds } from '../../../services/soundEffects';
import { getLocalDateKey } from '../../../utils/dateUtils';
import { ModuleLoadingFallback } from '../../common/ModuleLoadingFallback';
import { ExerciseVisualGuide } from '../../common/ExerciseVisualGuide';
import {
  Button,
  Card,
  ListRow,
  PageHeader,
  Screen,
  SectionHeader,
  SegmentedControl,
  StatusChip
} from '../../../ui';

const ActiveWorkoutSession = lazy(() =>
  import('../fitness/ActiveWorkoutSession').then(m => ({ default: m.ActiveWorkoutSession }))
);
const CalisthenicsSkillTree = lazy(() =>
  import('../fitness/CalisthenicsSkillTree').then(m => ({ default: m.CalisthenicsSkillTree }))
);
const ExerciseLibraryView = lazy(() =>
  import('../fitness/ExerciseLibraryView').then(m => ({ default: m.ExerciseLibraryView }))
);
const Roadmap12MonthView = lazy(() =>
  import('../fitness/Roadmap12MonthView').then(m => ({ default: m.Roadmap12MonthView }))
);
const FitnessBenchmarkTests = lazy(() =>
  import('../fitness/FitnessBenchmarkTests').then(m => ({ default: m.FitnessBenchmarkTests }))
);
const EyeCareTrainer = lazy(() =>
  import('./EyeCareTrainer').then(m => ({ default: m.EyeCareTrainer }))
);
const ReflexHub = lazy(() => import('./ReflexHub').then(m => ({ default: m.ReflexHub })));
const ChimpMemoryTest = lazy(() =>
  import('./ChimpMemoryTest').then(m => ({ default: m.ChimpMemoryTest }))
);
const StroopTest = lazy(() => import('./StroopTest').then(m => ({ default: m.StroopTest })));

type PrimaryTrainTab = 'session' | 'plan' | 'library' | 'tests';
type ActiveTestKey = 'none' | 'benchmarks' | 'reflex' | 'chimp' | 'stroop' | 'eyecare';

interface TrainModuleProps {
  exercises: Exercise[];
  onSaveExercises: (exercises: Exercise[]) => void;
  onAwardXP: (
    amount: number,
    description: string,
    stat: 'strength' | 'stamina' | 'reflex' | 'awareness' | 'recovery'
  ) => void;
  initialTab?: string;
  onTabChange?: (tab: string) => void;
  hideHeaderAndTabs?: boolean;
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function mapInitialTab(tab?: string): { primary: PrimaryTrainTab; test: ActiveTestKey; plan: 'roadmap' | 'skills'; lib: 'library' | 'quick' } {
  switch (tab) {
    case 'plan':
    case 'roadmap':
      return { primary: 'plan', test: 'none', plan: 'roadmap', lib: 'library' };
    case 'skills':
      return { primary: 'plan', test: 'none', plan: 'skills', lib: 'library' };
    case 'library':
      return { primary: 'library', test: 'none', plan: 'roadmap', lib: 'library' };
    case 'classic':
      return { primary: 'library', test: 'none', plan: 'roadmap', lib: 'quick' };
    case 'tests':
      return { primary: 'tests', test: 'none', plan: 'roadmap', lib: 'library' };
    case 'benchmarks':
      return { primary: 'tests', test: 'benchmarks', plan: 'roadmap', lib: 'library' };
    case 'reflex':
      return { primary: 'tests', test: 'reflex', plan: 'roadmap', lib: 'library' };
    case 'chimp':
      return { primary: 'tests', test: 'chimp', plan: 'roadmap', lib: 'library' };
    case 'stroop':
      return { primary: 'tests', test: 'stroop', plan: 'roadmap', lib: 'library' };
    case 'eyecare':
      return { primary: 'tests', test: 'eyecare', plan: 'roadmap', lib: 'library' };
    default:
      return { primary: 'session', test: 'none', plan: 'roadmap', lib: 'library' };
  }
}

export const TrainModule: React.FC<TrainModuleProps> = ({
  exercises,
  onAwardXP,
  initialTab,
  onTabChange,
  hideHeaderAndTabs = false
}) => {
  const mapped = mapInitialTab(initialTab);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTrainTab>(mapped.primary);
  const [planSub, setPlanSub] = useState<'roadmap' | 'skills'>(mapped.plan);
  const [libSub, setLibSub] = useState<'library' | 'quick'>(mapped.lib);
  const [activeTest, setActiveTest] = useState<ActiveTestKey>(mapped.test);
  const [expandedWarmupCooldown, setExpandedWarmupCooldown] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!initialTab) return;
    const next = mapInitialTab(initialTab);
    setPrimaryTab(next.primary);
    setPlanSub(next.plan);
    setLibSub(next.lib);
    setActiveTest(next.test);
  }, [initialTab]);

  const selectPrimaryTab = (tab: PrimaryTrainTab) => {
    sounds.playClick();
    setPrimaryTab(tab);
    setActiveTest('none');
    onTabChange?.(tab);
  };

  const [fitnessProfile, setFitnessProfile] = useState<UserFitnessProfile>(() =>
    storage.getFitnessProfile()
  );
  const [progressionStates, setProgressionStates] = useState<Record<string, ExerciseProgressionState>>(() =>
    storage.getProgressionStates()
  );

  const currentDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [selectedDay, setSelectedDay] = useState<string>(
    DAYS_OF_WEEK.includes(currentDayName) ? currentDayName : 'Monday'
  );
  const [activeWorkoutSession, setActiveWorkoutSession] = useState<GeneratedWorkout | null>(null);
  const [inspectedExercise, setInspectedExercise] = useState<any | null>(null);

  const todayWorkout = generateWorkoutForDay(
    selectedDay,
    fitnessProfile.environment,
    fitnessProfile.preferredDurationTier,
    fitnessProfile,
    progressionStates
  );

  const todayKey = getLocalDateKey();
  const sessionDoneToday = fitnessProfile.lastWorkoutDate === todayKey;

  const handleToggleEnvironment = (env: TrainingEnvironment) => {
    sounds.playClick();
    const updated = { ...fitnessProfile, environment: env };
    setFitnessProfile(updated);
    storage.saveFitnessProfile(updated);
  };

  const handleSelectDurationTier = (tier: 'express' | 'standard' | 'full') => {
    sounds.playClick();
    const updated = { ...fitnessProfile, preferredDurationTier: tier };
    setFitnessProfile(updated);
    storage.saveFitnessProfile(updated);
  };

  const handleFinishWorkout = (summary: CompletedWorkoutSession) => {
    setActiveWorkoutSession(null);
    onAwardXP(summary.totalXpEarned, `Completed ${summary.workoutName}`, 'strength');
    setFitnessProfile(storage.getFitnessProfile());
    setProgressionStates(storage.getProgressionStates());
  };

  // Manual Quick Set & Cardio
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(() => exercises[0] || null);
  const [setsCount, setSetsCount] = useState(3);
  const [repsCount, setRepsCount] = useState(12);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(false);

  useEffect(() => {
    if (!isStopwatchRunning) return;
    const t = setInterval(() => setStopwatchSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [isStopwatchRunning]);

  const handleLogSingleExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExercise) return;
    sounds.playQuestComplete();
    const xp = 25;
    const log: WorkoutLog = {
      id: `log_${Date.now()}`,
      exerciseId: selectedExercise.id,
      exerciseName: selectedExercise.name,
      sets: Array.from({ length: setsCount }, (_, i) => ({
        setNumber: i + 1,
        reps: repsCount,
        completed: true
      })),
      difficulty: 'moderate',
      date: todayKey,
      xpEarned: xp,
      completedAt: new Date().toISOString()
    };
    storage.saveWorkoutLogs([log, ...storage.getWorkoutLogs()]);
    onAwardXP(xp, `Logged ${selectedExercise.name} (${setsCount}×${repsCount})`, 'strength');
  };

  const handleFinishCardio = () => {
    if (stopwatchSeconds < 10) return;
    sounds.playQuestComplete();
    setIsStopwatchRunning(false);
    const durationMinutes = Math.max(1, Math.round(stopwatchSeconds / 60));
    const xp = Math.min(60, Math.max(15, Math.round(durationMinutes * 2)));
    const session: CardioSession = {
      id: `cs_${Date.now()}`,
      activityType: 'running',
      date: todayKey,
      durationMinutes,
      xpEarned: xp,
      completedAt: new Date().toISOString()
    };
    storage.saveCardioSessions([session, ...storage.getCardioSessions()]);
    onAwardXP(xp, `Cardio session: ${durationMinutes} min`, 'stamina');
    setStopwatchSeconds(0);
  };

  const [reflexScores, setReflexScores] = useState<ReflexScore[]>(() => storage.getReflexScores());
  const handleSaveReflexScore = (newScore: ReflexScore) => {
    const updated = [newScore, ...reflexScores];
    setReflexScores(updated);
    storage.saveReflexScores(updated);
  };

  const bestChimp = typeof localStorage !== 'undefined' ? localStorage.getItem('levelup_chimp_best') || '4' : '4';
  const bestStroop = typeof localStorage !== 'undefined' ? localStorage.getItem('levelup_stroop_best') || '0' : '0';
  const latestReflex = reflexScores[0]?.reactionTimeMs;
  const benchmarkSummary = storage.getBenchmarkRecords()[0];

  return (
    <Screen>
      {activeWorkoutSession && (
        <Suspense fallback={<ModuleLoadingFallback message="Preparing workout..." />}>
          <ActiveWorkoutSession
            workout={activeWorkoutSession}
            onClose={() => setActiveWorkoutSession(null)}
            onFinishWorkout={handleFinishWorkout}
          />
        </Suspense>
      )}

      {inspectedExercise && (
        <ExerciseVisualGuide
          exercise={inspectedExercise}
          onClose={() => setInspectedExercise(null)}
        />
      )}

      {!hideHeaderAndTabs && (
        <>
          <PageHeader
            title="Train"
            subtitle={`Phase ${fitnessProfile.currentPhase} · ${fitnessProfile.environment === 'hostel' ? 'Hostel (quiet)' : 'Home'}`}
            action={
              <div
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                className="flex items-center p-1 rounded-[12px] border gap-1"
              >
                <button
                  type="button"
                  onClick={() => handleToggleEnvironment('home')}
                  style={
                    fitnessProfile.environment === 'home'
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                      : { color: 'var(--text-muted)' }
                  }
                  className="min-h-[38px] px-3 rounded-[10px] text-[13px] font-medium flex items-center gap-1.5"
                >
                  <Home className="w-4 h-4" /> Home
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleEnvironment('hostel')}
                  style={
                    fitnessProfile.environment === 'hostel'
                      ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                      : { color: 'var(--text-muted)' }
                  }
                  className="min-h-[38px] px-3 rounded-[10px] text-[13px] font-medium flex items-center gap-1.5"
                >
                  <Building2 className="w-4 h-4" /> Hostel
                </button>
              </div>
            }
          />

          {/* 4 Clean Tabs */}
          <SegmentedControl
            value={primaryTab}
            onChange={selectPrimaryTab}
            options={[
              { id: 'session', label: 'Session' },
              { id: 'plan', label: 'Plan' },
              { id: 'library', label: 'Library' },
              { id: 'tests', label: 'Tests' }
            ]}
          />
        </>
      )}

      {/* 1. SESSION TAB */}
      {primaryTab === 'session' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {DAYS_OF_WEEK.map(day => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setSelectedDay(day);
                  }}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)', borderColor: 'transparent' }
                      : { backgroundColor: 'var(--surface)', color: 'var(--text-muted)', borderColor: 'var(--border)' }
                  }
                  className="min-h-[40px] px-3.5 rounded-full border text-[13px] font-medium whitespace-nowrap"
                >
                  {day.slice(0, 3)}
                </button>
              );
            })}
          </div>

          <Card accentBorder padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusChip status={sessionDoneToday ? 'done' : 'not_started'} />
                  <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
                    {fitnessProfile.currentWorkoutStreak}d streak
                  </span>
                </div>
                <h2 className="text-[20px] font-semibold text-[var(--text)]">{todayWorkout.name}</h2>
                <p className="text-[14px] text-[var(--text-muted)]">{todayWorkout.focusTheme}</p>
              </div>
            </div>

            <SegmentedControl
              value={fitnessProfile.preferredDurationTier}
              onChange={handleSelectDurationTier}
              options={[
                { id: 'express', label: 'Express · 15m' },
                { id: 'standard', label: 'Standard · 35m' },
                { id: 'full', label: 'Full · 50m' }
              ]}
            />

            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                sounds.playClick();
                setActiveWorkoutSession(todayWorkout);
              }}
            >
              <Play className="w-4 h-4" />
              <span>Start session ({todayWorkout.totalEstimatedMinutes} min)</span>
            </Button>
          </Card>

          <div className="space-y-3">
            {todayWorkout.blocks.map((block, idx) => {
              const titleLower = block.title.toLowerCase();
              const isCollapsible = titleLower.includes('warm') || titleLower.includes('cool');
              const isOpen = !isCollapsible || Boolean(expandedWarmupCooldown[idx]);

              return (
                <Card key={idx} padding="md" className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!isCollapsible) return;
                      setExpandedWarmupCooldown(prev => ({ ...prev, [idx]: !prev[idx] }));
                    }}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <SectionHeader
                      title={block.title}
                      meta={`${block.exercises.length} exercises · ~${block.estimatedMinutes}m`}
                    />
                    {isCollapsible && (
                      <span className="text-[13px] text-[var(--text-muted)] flex items-center gap-1">
                        {isOpen ? 'Hide' : 'Show'}
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-2">
                      {block.exercises.map((ex, exIdx) => {
                        const cEx = getExerciseById(ex.exerciseId);
                        return (
                          <ListRow
                            key={exIdx}
                            title={ex.name}
                            detail={`${ex.sets} × ${ex.targetDurationSeconds ? `${ex.targetDurationSeconds}s` : `${ex.targetReps} reps`} · ${ex.tempo}`}
                            trailing={
                              cEx ? (
                                <Button
                                  variant="ghost"
                                  onClick={() => {
                                    sounds.playClick();
                                    setInspectedExercise(cEx);
                                  }}
                                  className="!px-2.5"
                                  aria-label={`Form guide for ${ex.name}`}
                                >
                                  <Info className="w-4 h-4" />
                                </Button>
                              ) : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. PLAN TAB */}
      {primaryTab === 'plan' && (
        <div className="space-y-4">
          <SegmentedControl
            value={planSub}
            onChange={setPlanSub}
            options={[
              { id: 'roadmap', label: '12-Month Roadmap' },
              { id: 'skills', label: 'Skill Tree' }
            ]}
          />
          {planSub === 'roadmap' ? (
            <Suspense fallback={<ModuleLoadingFallback message="Loading roadmap..." />}>
              <Roadmap12MonthView
                profile={fitnessProfile}
                onUpdateProfile={updated => setFitnessProfile(updated)}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<ModuleLoadingFallback message="Loading skill tree..." />}>
              <CalisthenicsSkillTree
                profile={fitnessProfile}
                progressionStates={progressionStates}
                onUpdateProfile={updated => setFitnessProfile(updated)}
              />
            </Suspense>
          )}
        </div>
      )}

      {/* 3. LIBRARY TAB */}
      {primaryTab === 'library' && (
        <div className="space-y-4">
          <SegmentedControl
            value={libSub}
            onChange={setLibSub}
            options={[
              { id: 'library', label: 'Exercise Library' },
              { id: 'quick', label: 'Quick Set & Cardio' }
            ]}
          />
          {libSub === 'library' ? (
            <Suspense fallback={<ModuleLoadingFallback message="Loading library..." />}>
              <ExerciseLibraryView />
            </Suspense>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="space-y-4">
                <SectionHeader title="Log a single exercise" />
                <form onSubmit={handleLogSingleExercise} className="space-y-3">
                  <select
                    value={selectedExercise?.id || ''}
                    onChange={e => {
                      const found = exercises.find(ex => ex.id === e.target.value);
                      if (found) setSelectedExercise(found);
                    }}
                    style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    className="w-full min-h-[44px] px-3 rounded-[12px] border text-[15px]"
                  >
                    {exercises.map(ex => (
                      <option key={ex.id} value={ex.id}>{ex.name}</option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min={1}
                      value={setsCount}
                      onChange={e => setSetsCount(Number(e.target.value))}
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      className="min-h-[44px] px-3 rounded-[12px] border text-[15px]"
                      aria-label="Sets"
                    />
                    <input
                      type="number"
                      min={1}
                      value={repsCount}
                      onChange={e => setRepsCount(Number(e.target.value))}
                      style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      className="min-h-[44px] px-3 rounded-[12px] border text-[15px]"
                      aria-label="Reps"
                    />
                  </div>
                  <Button type="submit" variant="primary" fullWidth>
                    <Dumbbell className="w-4 h-4" /> Log sets
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4 text-center">
                <SectionHeader title="Cardio stopwatch" />
                <div className="text-[28px] font-bold tabular-nums text-[var(--text)] py-3">
                  {Math.floor(stopwatchSeconds / 60)}:{String(stopwatchSeconds % 60).padStart(2, '0')}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={isStopwatchRunning ? 'secondary' : 'primary'}
                    fullWidth
                    onClick={() => setIsStopwatchRunning(r => !r)}
                  >
                    <HeartPulse className="w-4 h-4" />
                    {isStopwatchRunning ? 'Pause' : 'Start'}
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    disabled={stopwatchSeconds < 10}
                    onClick={handleFinishCardio}
                  >
                    Save
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* 4. TESTS TAB */}
      {primaryTab === 'tests' && (
        activeTest !== 'none' ? (
          <div className="space-y-4">
            <Button variant="secondary" onClick={() => setActiveTest('none')}>
              <ChevronLeft className="w-4 h-4" /> Back to Tests
            </Button>
            {activeTest === 'benchmarks' && (
              <Suspense fallback={<ModuleLoadingFallback message="Loading fitness tests..." />}>
                <FitnessBenchmarkTests />
              </Suspense>
            )}
            {activeTest === 'reflex' && (
              <Suspense fallback={<ModuleLoadingFallback message="Loading reflex hub..." />}>
                <ReflexHub
                  highScores={reflexScores}
                  onSaveHighScore={handleSaveReflexScore}
                  onAwardXP={onAwardXP}
                />
              </Suspense>
            )}
            {activeTest === 'chimp' && (
              <Suspense fallback={<ModuleLoadingFallback message="Loading memory test..." />}>
                <ChimpMemoryTest onAwardXP={onAwardXP} />
              </Suspense>
            )}
            {activeTest === 'stroop' && (
              <Suspense fallback={<ModuleLoadingFallback message="Loading Stroop test..." />}>
                <StroopTest onAwardXP={onAwardXP} />
              </Suspense>
            )}
            {activeTest === 'eyecare' && (
              <Suspense fallback={<ModuleLoadingFallback message="Loading eye care..." />}>
                <EyeCareTrainer onAwardXP={onAwardXP} />
              </Suspense>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Card className="space-y-3">
              <SectionHeader title="Fitness tests" />
              <ListRow
                icon={<Award className="w-5 h-5" />}
                title="Calisthenics PR benchmarks"
                detail={benchmarkSummary ? `Best ${benchmarkSummary.title}: ${benchmarkSummary.bestScore} ${benchmarkSummary.unit}` : 'Push-ups, plank, squats & dead hang'}
                trailing={<Button variant="secondary" onClick={() => setActiveTest('benchmarks')}>Start</Button>}
              />
            </Card>

            <Card className="space-y-3">
              <SectionHeader title="Mind & vision games" />
              <div className="space-y-2">
                <ListRow
                  icon={<Activity className="w-5 h-5" />}
                  title="Reflex tap test"
                  detail={latestReflex ? `Last reaction: ${latestReflex} ms` : 'Measure reaction speed'}
                  trailing={<Button variant="secondary" onClick={() => setActiveTest('reflex')}>Start</Button>}
                />
                <ListRow
                  icon={<Brain className="w-5 h-5" />}
                  title="Memory sequence (Chimp test)"
                  detail={`Best: ${bestChimp} tiles`}
                  trailing={<Button variant="secondary" onClick={() => setActiveTest('chimp')}>Start</Button>}
                />
                <ListRow
                  icon={<Target className="w-5 h-5" />}
                  title="Stroop focus test"
                  detail={`Best score: ${bestStroop}`}
                  trailing={<Button variant="secondary" onClick={() => setActiveTest('stroop')}>Start</Button>}
                />
                <ListRow
                  icon={<Eye className="w-5 h-5" />}
                  title="Eye care & Schulte grid"
                  detail="20-20-20 breaks and peripheral speed"
                  trailing={<Button variant="secondary" onClick={() => setActiveTest('eyecare')}>Start</Button>}
                />
              </div>
            </Card>
          </div>
        )
      )}
    </Screen>
  );
};
