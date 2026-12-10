import React, { useState, useEffect, Suspense, lazy } from 'react';
import { storage } from './services/storageService';
import { sounds } from './services/soundEffects';
import { getLocalDateKey } from './utils/dateUtils';
import { processXPGain, checkAchievements } from './services/rpgEngine';
import {
  UserProfile,
  TimetableTemplate,
  TimetableEvent,
  DateModeMapping,
  Exercise,
  DailyQuest,
  ConfidenceQuest,
  Skill,
  Note,
  Reminder,
  Achievement,
  WeeklyReview,
  XPTransaction,
  AppSettings,
  StatType,
  AlarmConfig
} from './types';

// Layout
import { HeaderHUD } from './components/layout/HeaderHUD';
import { DesktopSidebar } from './components/layout/DesktopSidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { MorePage } from './components/layout/MorePage';
import { ProgressSubTab } from './components/modules/progress/ProgressView';
import { Toast } from './ui';

// Modals & Boundaries
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PWAInstallPrompt } from './components/common/PWAInstallPrompt';
import { ModuleLoadingFallback } from './components/common/ModuleLoadingFallback';
import { ThemePickerModal } from './components/common/ThemePickerModal';

import { lazyWithRetry } from './utils/lazyWithRetry';

// Primary Landing Modules (Eager loaded for instant first paint)
import { DashboardView } from './components/modules/dashboard/DashboardView';
import { ScheduleModule, ScheduleSubTab } from './components/modules/schedule/ScheduleModule';
import { TrainModule } from './components/modules/train/TrainModule';
import { HealthModule, HealthSubTab } from './components/modules/health/HealthModule';
import { WakeModule } from './components/modules/wake/WakeModule';
import { BedsideModeView } from './components/modules/wake/BedsideModeView';

// Secondary Modules (Code-split via lazyWithRetry for instant mobile loading & self-healing)
const FocusModule = lazyWithRetry(() => import('./components/modules/focus/FocusModule').then(m => ({ default: m.FocusModule })));
const QuestsModule = lazyWithRetry(() => import('./components/modules/quests/QuestsModule').then(m => ({ default: m.QuestsModule })));
const ConfidenceModule = lazyWithRetry(() => import('./components/modules/confidence/ConfidenceModule').then(m => ({ default: m.ConfidenceModule })));
const SkillsModule = lazyWithRetry(() => import('./components/modules/skills/SkillsModule').then(m => ({ default: m.SkillsModule })));
const NotesModule = lazyWithRetry(() => import('./components/modules/notes/NotesModule').then(m => ({ default: m.NotesModule })));
const ProgressView = lazyWithRetry(() => import('./components/modules/progress/ProgressView').then(m => ({ default: m.ProgressView })));
const CalendarView = lazyWithRetry(() => import('./components/modules/calendar/CalendarView').then(m => ({ default: m.CalendarView })));
const SettingsView = lazyWithRetry(() => import('./components/modules/settings/SettingsView').then(m => ({ default: m.SettingsView })));
const UIPreview = lazyWithRetry(() => import('./ui/UIPreview').then(m => ({ default: m.UIPreview })));

// Lazy-loaded System Modals
const PlayerStatusCardModal = lazyWithRetry(() => import('./components/common/PlayerStatusCardModal').then(m => ({ default: m.PlayerStatusCardModal })));
const QuickNoteModal = lazyWithRetry(() => import('./components/common/QuickNoteModal').then(m => ({ default: m.QuickNoteModal })));
const LevelUpModal = lazyWithRetry(() => import('./components/common/LevelUpModal').then(m => ({ default: m.LevelUpModal })));
const OnboardingWizard = lazyWithRetry(() => import('./components/modules/onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const CloudSyncModal = lazyWithRetry(() => import('./components/common/CloudSyncModal').then(m => ({ default: m.CloudSyncModal })));

interface SystemToast {
  id: string;
  type: 'xp' | 'achievement' | 'stat' | 'undo';
  title: string;
  description: string;
  amount?: number;
  stat?: string;
  onUndo?: () => void;
}

export function App() {
  // App state
  const [profile, setProfile] = useState<UserProfile>(() => storage.getProfile());
  const [templates, setTemplates] = useState<TimetableTemplate[]>(() => storage.getTemplates());
  const [events, setEvents] = useState<TimetableEvent[]>(() => storage.getEvents());
  const [dateModes, setDateModes] = useState<DateModeMapping[]>(() => storage.getDateModes());
  const [exercises, setExercises] = useState<Exercise[]>(() => storage.getExercises());
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(() => storage.getDailyQuests());
  const [confidenceQuests, setConfidenceQuests] = useState<ConfidenceQuest[]>(() => storage.getConfidenceQuests());
  const [skills, setSkills] = useState<Skill[]>(() => storage.getSkills());
  const [notes, setNotes] = useState<Note[]>(() => storage.getNotes());
  const [reminders, setReminders] = useState<Reminder[]>(() => storage.getReminders());
  const [achievements, setAchievements] = useState<Achievement[]>(() => storage.getAchievements());
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>(() => storage.getWeeklyReviews());
  const [xpTransactions, setXpTransactions] = useState<XPTransaction[]>(() => storage.getXPTransactions());
  const [settings, setSettings] = useState<AppSettings>(() => storage.getSettings());

  // UI state
  const [currentTab, setCurrentTab] = useState<string>('today');
  const [trainSubTab, setTrainSubTab] = useState<string>('session');
  const [scheduleSubTab, setScheduleSubTab] = useState<ScheduleSubTab>('timetable');
  const [healthSubTab, setHealthSubTab] = useState<HealthSubTab>('hydration');
  const [progressSubTab, setProgressSubTab] = useState<ProgressSubTab>('overview');
  const [activeBedsideAlarm, setActiveBedsideAlarm] = useState<AlarmConfig | null>(null);

  const handleNavigate = (tab: string, subTab?: string) => {
    if (tab === 'timetable') {
      setCurrentTab('schedule');
      setScheduleSubTab((subTab as ScheduleSubTab) || 'timetable');
      return;
    }
    if (tab === 'reminders') {
      setCurrentTab('schedule');
      setScheduleSubTab('reminders');
      return;
    }
    setCurrentTab(tab);
    if (tab === 'train' && subTab) {
      setTrainSubTab(subTab);
    } else if (tab === 'schedule' && subTab) {
      setScheduleSubTab(subTab as ScheduleSubTab);
    } else if (tab === 'health' && subTab) {
      setHealthSubTab(subTab as HealthSubTab);
    } else if (tab === 'progress' && subTab) {
      setProgressSubTab(subTab as ProgressSubTab);
    }
  };

  const [isQuickNoteOpen, setIsQuickNoteOpen] = useState(false);
  const [isPlayerCardOpen, setIsPlayerCardOpen] = useState(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isCloudSyncOpen, setIsCloudSyncOpen] = useState(false);
  const [toasts, setToasts] = useState<SystemToast[]>([]);
  const [levelUpProfile, setLevelUpProfile] = useState<UserProfile | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !settings.onboardingCompleted);

  const addToast = (toast: Omit<SystemToast, 'id'>) => {
    const newToast: SystemToast = { ...toast, id: `toast_${Date.now()}_${Math.random()}` };
    setToasts(prev => [newToast, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, toast.onUndo ? 5000 : 3500);
  };

  const pushUndoToast = (title: string, description: string, undo: () => void) => {
    addToast({ type: 'undo', title, description, onUndo: undo });
  };

  // Initialize sound settings
  useEffect(() => {
    sounds.setSettings(settings.soundEnabled, settings.soundVolume);
  }, [settings]);

  // Reload all data from storage (called after JSON upload/editor apply/restore)
  const reloadAllData = () => {
    setProfile(storage.getProfile());
    setTemplates(storage.getTemplates());
    setEvents(storage.getEvents());
    setDateModes(storage.getDateModes());
    setExercises(storage.getExercises());
    setDailyQuests(storage.getDailyQuests());
    setConfidenceQuests(storage.getConfidenceQuests());
    setSkills(storage.getSkills());
    setNotes(storage.getNotes());
    setReminders(storage.getReminders());
    setAchievements(storage.getAchievements());
    setWeeklyReviews(storage.getWeeklyReviews());
    setXpTransactions(storage.getXPTransactions());
    const s = storage.getSettings();
    setSettings(s);
    sounds.setSettings(s.soundEnabled, s.soundVolume);
  };

  // Central RPG XP Awarding & Achievement check
  const handleAwardXP = (amount: number, description: string, stat: StatType | StatType[]) => {
    const result = processXPGain(profile, amount, stat, settings.dailyXpSoftCap);
    const primaryStat = Array.isArray(stat) ? stat[0] : stat;

    // Save transaction
    const tx: XPTransaction = {
      id: `tx_${Date.now()}`,
      timestamp: new Date().toISOString(),
      amount: result.actualXpAdded,
      source: 'quest',
      description,
      statTarget: primaryStat
    };
    storage.addXPTransaction(tx);
    const updatedTxs = [tx, ...xpTransactions];
    setXpTransactions(updatedTxs);

    // Check achievements
    const achResult = checkAchievements(result.updatedProfile, achievements, updatedTxs);
    if (achResult.newlyUnlocked.length > 0) {
      storage.saveAchievements(achResult.updatedAchievements);
      setAchievements(achResult.updatedAchievements);
      achResult.newlyUnlocked.forEach(ach => {
        addToast({
          type: 'achievement',
          title: 'ACHIEVEMENT UNLOCKED',
          description: `${ach.icon} ${ach.name}: ${ach.description}`
        });
      });
    }

    // Save profile
    storage.saveProfile(result.updatedProfile);
    setProfile(result.updatedProfile);

    // Alert if Streak Shield was consumed
    if (result.shieldUsed) {
      addToast({
        type: 'stat',
        title: '🛡️ STREAK SHIELD USED',
        description: 'Yesterday was missed, but your streak was protected!',
        stat: 'discipline'
      });
    }

    // Floating System Toast
    addToast({
      type: 'xp',
      title: result.leveledUp ? 'LEVEL UP!' : `+${result.actualXpAdded} XP`,
      description,
      amount: result.actualXpAdded,
      stat: Array.isArray(stat) ? stat.join(' + ') : stat
    });

    // Level up trigger with haptic feedback
    if (result.leveledUp) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate([40, 60, 40, 60, 100]); } catch {}
      }
      setLevelUpProfile(result.updatedProfile);
    } else {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate(25); } catch {}
      }
      sounds.playQuestComplete();
    }
  };

  // Toggle Daily Quest
  const handleToggleDailyQuest = (questId: string) => {
    const updated = dailyQuests.map(q => {
      if (q.id === questId) {
        const nextState = !q.isCompleted;
        if (nextState) {
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try { navigator.vibrate([15, 25, 15]); } catch {}
          }
          handleAwardXP(q.targetXp, `Completed Quest: ${q.title}`, q.statTarget || 'discipline');
          return { ...q, isCompleted: true, completedAt: new Date().toISOString() };
        } else {
          sounds.playClick();
          return { ...q, isCompleted: false, completedAt: undefined };
        }
      }
      return q;
    });

    storage.saveDailyQuests(updated);
    setDailyQuests(updated);
  };

  const handleToggleTimetableEvent = (eventId: string) => {
    const updated = events.map(ev => {
      if (ev.id !== eventId) return ev;
      const nextCompleted = !ev.isCompleted;
      if (nextCompleted) {
        handleAwardXP(ev.xpAwarded || 15, `Completed: ${ev.title}`, 'discipline');
      } else {
        sounds.playClick();
      }
      return { ...ev, isCompleted: nextCompleted };
    });
    storage.saveEvents(updated);
    setEvents(updated);
  };

  // Active timetable calculations for Dashboard
  const todayStr = React.useMemo(() => getLocalDateKey(), []);
  const dateMapping = dateModes.find(m => m.date === todayStr);
  const defaultTemplate = templates.find(t => t.isDefault) || templates[0];
  const activeTemplate = templates.find(t => t.id === (dateMapping?.templateId || defaultTemplate?.id)) || defaultTemplate;
  const todayEvents = events.filter(e => e.templateId === activeTemplate?.id);
  const todayConfidenceQuest = confidenceQuests.find(q => !q.isCompleted) || confidenceQuests[0] || null;

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);

  const resolvedIsLight =
    settings.theme === 'light' ||
    settings.theme === 'clean-light' ||
    (settings.theme === 'system' && !systemPrefersDark);

  const themeClass =
    settings.theme === 'midnight-abyss'
      ? 'theme-midnight-abyss'
      : settings.theme === 'monochrome-pattern'
      ? 'theme-monochrome-pattern'
      : resolvedIsLight
      ? 'theme-light'
      : 'theme-dark';

  useEffect(() => {
    document.documentElement.className = resolvedIsLight ? 'light' : 'dark';
    document.documentElement.setAttribute('data-accent', settings.accentColor || 'cyan');
  }, [resolvedIsLight, settings.accentColor]);

  const PAGE_TITLES: Record<string, string> = {
    today: 'Today',
    schedule: 'Schedule',
    timetable: 'Schedule',
    reminders: 'Schedule',
    train: 'Train',
    health: 'Health',
    progress: 'Progress',
    more: 'More',
    focus: 'Focus',
    skills: 'Skills',
    confidence: 'Confidence',
    notes: 'Notes',
    calendar: 'Calendar',
    quests: 'Quests',
    settings: 'Settings',
    ui_preview: 'Design System'
  };

  const attentionDots = {
    schedule: reminders.some(r => !r.isCompleted),
    health: storage.getHydrationState().currentMl < (storage.getHydrationState().targetMl || 2000)
  };

  return (
    <div
      data-accent={settings.accentColor || 'cyan'}
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
      className={`min-h-screen ${themeClass} flex flex-col transition-colors duration-200`}
    >
      {/* Slim Header */}
      <HeaderHUD
        pageTitle={PAGE_TITLES[currentTab] || 'Level Up'}
        profile={profile}
        currentTab={currentTab}
        onNavigate={handleNavigate}
        onOpenPlayerCard={() => setIsPlayerCardOpen(true)}
      />

      <div className="flex flex-1 w-full">
        {/* Desktop Sidebar */}
        <DesktopSidebar
          currentTab={currentTab}
          onSelectTab={handleNavigate}
          attentionDots={attentionDots}
        />

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 pb-24 md:pb-12 max-w-full overflow-y-auto">
          <ErrorBoundary>
            <Suspense fallback={<ModuleLoadingFallback />}>
            {currentTab === 'today' && (
              <DashboardView
                profile={profile}
                dailyQuests={dailyQuests}
                onToggleQuest={handleToggleDailyQuest}
                todayEvents={todayEvents}
                onToggleTimetableEvent={handleToggleTimetableEvent}
                activeTemplateName={activeTemplate ? activeTemplate.name : 'College'}
                confidenceQuest={todayConfidenceQuest}
                exercises={exercises}
                onNavigate={handleNavigate}
                settings={settings}
                onUpdateSettings={s => {
                  setSettings(s);
                  storage.saveSettings(s);
                }}
                onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
                onOpenQuickNote={() => setIsQuickNoteOpen(true)}
                onPushUndoToast={pushUndoToast}
                onStartBedsideMode={() => {
                  const alarms = storage.getAlarms();
                  const target = alarms.find(a => a.enabled) || alarms[0];
                  if (target) setActiveBedsideAlarm(target);
                }}
              />
            )}

            {(currentTab === 'schedule' || currentTab === 'timetable' || currentTab === 'reminders') && (
              <ScheduleModule
                templates={templates}
                events={events}
                dateModes={dateModes}
                reminders={reminders}
                onSaveTemplates={t => {
                  setTemplates(t);
                  storage.saveTemplates(t);
                }}
                onSaveEvents={e => {
                  setEvents(e);
                  storage.saveEvents(e);
                }}
                onSaveDateModes={m => {
                  setDateModes(m);
                  storage.saveDateModes(m);
                }}
                onSaveReminders={r => {
                  setReminders(r);
                  storage.saveReminders(r);
                }}
                onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
                onNavigate={handleNavigate}
                initialSubTab={scheduleSubTab}
                onSubTabChange={setScheduleSubTab}
                alarmsPanel={
                  <WakeModule
                    onStartBedsideMode={alarm => setActiveBedsideAlarm(alarm)}
                    onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
                  />
                }
              />
            )}

            {currentTab === 'health' && (
              <HealthModule
                profile={profile}
                settings={settings}
                todayEvents={todayEvents}
                onUpdateSettings={s => {
                  setSettings(s);
                  storage.saveSettings(s);
                }}
                onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
                initialSubTab={healthSubTab}
                onSubTabChange={setHealthSubTab}
              />
            )}

            {currentTab === 'train' && (
              <TrainModule
                exercises={exercises}
                onSaveExercises={ex => {
                  setExercises(ex);
                  storage.saveExercises(ex);
                }}
                onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
                initialTab={trainSubTab}
                onTabChange={t => setTrainSubTab(t as any)}
              />
            )}

          {currentTab === 'focus' && (
            <FocusModule
              onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
            />
          )}

          {currentTab === 'quests' && (
            <QuestsModule
              dailyQuests={dailyQuests}
              onToggleQuest={handleToggleDailyQuest}
              onSaveDailyQuests={q => {
                setDailyQuests(q);
                storage.saveDailyQuests(q);
              }}
              xpTransactions={xpTransactions}
            />
          )}

          {currentTab === 'confidence' && (
            <ConfidenceModule
              quests={confidenceQuests}
              onSaveQuests={q => {
                setConfidenceQuests(q);
                storage.saveConfidenceQuests(q);
              }}
              onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
            />
          )}

          {currentTab === 'skills' && (
            <SkillsModule
              skills={skills}
              onSaveSkills={s => {
                setSkills(s);
                storage.saveSkills(s);
              }}
              onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
            />
          )}

          {currentTab === 'notes' && (
            <NotesModule
              notes={notes}
              onSaveNotes={n => {
                setNotes(n);
                storage.saveNotes(n);
              }}
              onOpenQuickNote={() => setIsQuickNoteOpen(true)}
            />
          )}

          {currentTab === 'progress' && (
            <ProgressView
              profile={profile}
              achievements={achievements}
              weeklyReviews={weeklyReviews}
              onSaveWeeklyReviews={w => {
                setWeeklyReviews(w);
                storage.saveWeeklyReviews(w);
              }}
              onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
              initialSubTab={progressSubTab}
            />
          )}

          {currentTab === 'more' && (
            <MorePage
              onNavigate={handleNavigate}
              onOpenThemePicker={() => setIsThemePickerOpen(true)}
              onOpenCloudSync={() => setIsCloudSyncOpen(true)}
            />
          )}

          {currentTab === 'ui_preview' && <UIPreview />}

          {currentTab === 'calendar' && (
            <CalendarView
              events={events}
              workoutLogs={storage.getWorkoutLogs()}
              focusSessions={storage.getFocusSessions()}
              confidenceQuests={confidenceQuests}
              notes={notes}
              reminders={reminders}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              profile={profile}
              settings={settings}
              exercises={exercises}
              onUpdateProfile={setProfile}
              onUpdateSettings={setSettings}
              onReloadAllData={reloadAllData}
              onOpenCloudSync={() => setIsCloudSyncOpen(true)}
            />
          )}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <MobileBottomNav
        currentTab={currentTab}
        onSelectTab={handleNavigate}
        attentionDots={attentionDots}
      />

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {/* Universal Theme Picker Modal */}
        {isThemePickerOpen && (
          <ThemePickerModal
            isOpen={isThemePickerOpen}
            onClose={() => setIsThemePickerOpen(false)}
            currentTheme={settings.theme}
            currentAccent={settings.accentColor || 'cyan'}
            onSelectTheme={t => {
              const updated = { ...settings, theme: t };
              setSettings(updated);
              storage.saveSettings(updated);
            }}
            onSelectAccent={accentColor => {
              const updated = { ...settings, accentColor };
              setSettings(updated);
              storage.saveSettings(updated);
            }}
          />
        )}

        {/* Global Quick Note Modal */}
        {isQuickNoteOpen && (
          <QuickNoteModal
            isOpen={isQuickNoteOpen}
            onClose={() => setIsQuickNoteOpen(false)}
            onSaved={reloadAllData}
          />
        )}

        {/* Celebratory Level Up Modal */}
        {levelUpProfile && (
          <LevelUpModal
            profile={levelUpProfile}
            onClose={() => setLevelUpProfile(null)}
          />
        )}

        {/* Hunter / Player Status Identity Modal */}
        {isPlayerCardOpen && (
          <PlayerStatusCardModal
            profile={profile}
            isOpen={isPlayerCardOpen}
            onClose={() => setIsPlayerCardOpen(false)}
          />
        )}

        {/* GitHub Private Gist Multi-Device Cloud Sync Hub */}
        {isCloudSyncOpen && (
          <CloudSyncModal
            isOpen={isCloudSyncOpen}
            onClose={() => setIsCloudSyncOpen(false)}
            onReloadData={reloadAllData}
          />
        )}

        {/* First Launch Onboarding Wizard */}
        {showOnboarding && (
          <OnboardingWizard
            onComplete={(p, s) => {
              setProfile(p);
              setSettings(s);
              setShowOnboarding(false);
            }}
          />
        )}
      </Suspense>

      {/* Bedside Mode Fullscreen Overlay */}
      {activeBedsideAlarm && (
        <BedsideModeView
          alarm={activeBedsideAlarm}
          onExit={() => setActiveBedsideAlarm(null)}
          onAwardXP={(amount, desc, stat) => handleAwardXP(amount, desc, stat)}
        />
      )}

      {/* PWA Mobile App Installation Prompt */}
      <PWAInstallPrompt />

      {/* FLOATING TOAST NOTIFICATIONS (Including 5-second Undo) */}
      <div className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-50 flex flex-col gap-2 pointer-events-none max-w-xs sm:max-w-sm w-full">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            title={toast.title}
            description={toast.description}
            onUndo={
              toast.onUndo
                ? () => {
                    toast.onUndo?.();
                    setToasts(prev => prev.filter(t => t.id !== toast.id));
                  }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

export default App;
