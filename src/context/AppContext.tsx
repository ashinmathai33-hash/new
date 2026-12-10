import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  Achievement,
  AppSettings,
  ConfidenceQuest,
  DailyQuest,
  DateModeMapping,
  Exercise,
  Note,
  Reminder,
  Skill,
  StatType,
  TimetableEvent,
  TimetableTemplate,
  UserProfile,
  WeeklyReview,
  XPTransaction
} from '../types';
import { storage } from '../services/storageService';
import { sounds } from '../services/soundEffects';
import { checkAchievements, processXPGain } from '../services/rpgEngine';
import { getLocalDateKey } from '../utils/dateUtils';
import { dispatchSystemNotification, evaluateDueNotifications } from '../services/notifications/notificationEngine';
import { syncNativeLocalNotifications } from '../services/native/capacitorBridge';
import {
  isTimetablePausedForDate,
  resolveActiveTemplateForDate,
  resolveEventsForDate
} from '../services/schedule/activeScheduleResolver';

export interface SystemToast {
  id: string;
  type: 'xp' | 'achievement' | 'stat' | 'undo';
  title: string;
  description: string;
  amount?: number;
  stat?: string;
  onUndo?: () => void;
}

interface AppContextValue {
  profile: UserProfile;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  templates: TimetableTemplate[];
  saveTemplates: (t: TimetableTemplate[]) => void;
  events: TimetableEvent[];
  saveEvents: (e: TimetableEvent[]) => void;
  dateModes: DateModeMapping[];
  saveDateModes: (m: DateModeMapping[]) => void;
  todayEvents: TimetableEvent[];
  activeTemplateName: string;
  isTimetablePaused: boolean;
  timetablePauseReason: 'travel' | 'weekend_off' | 'holiday' | null;
  exercises: Exercise[];
  saveExercises: (ex: Exercise[]) => void;
  dailyQuests: DailyQuest[];
  saveDailyQuests: (q: DailyQuest[]) => void;
  confidenceQuests: ConfidenceQuest[];
  saveConfidenceQuests: (q: ConfidenceQuest[]) => void;
  skills: Skill[];
  saveSkills: (s: Skill[]) => void;
  notes: Note[];
  saveNotes: (n: Note[]) => void;
  reminders: Reminder[];
  saveReminders: (r: Reminder[]) => void;
  achievements: Achievement[];
  weeklyReviews: WeeklyReview[];
  saveWeeklyReviews: (w: WeeklyReview[]) => void;
  xpTransactions: XPTransaction[];
  settings: AppSettings;
  updateSettings: (s: AppSettings) => void;
  resolvedIsLight: boolean;
  themeClass: string;
  toasts: SystemToast[];
  dismissToast: (id: string) => void;
  pushUndoToast: (title: string, description: string, undo: () => void) => void;
  levelUpProfile: UserProfile | null;
  setLevelUpProfile: (p: UserProfile | null) => void;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  isQuickNoteOpen: boolean;
  setIsQuickNoteOpen: (v: boolean) => void;
  isPlayerCardOpen: boolean;
  setIsPlayerCardOpen: (v: boolean) => void;
  isThemePickerOpen: boolean;
  setIsThemePickerOpen: (v: boolean) => void;
  isCloudSyncOpen: boolean;
  setIsCloudSyncOpen: (v: boolean) => void;
  handleAwardXP: (amount: number, description: string, stat: StatType | StatType[]) => void;
  handleToggleDailyQuest: (questId: string) => void;
  handleToggleTimetableEvent: (eventId: string) => void;
  reloadAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

  const [isQuickNoteOpen, setIsQuickNoteOpen] = useState(false);
  const [isPlayerCardOpen, setIsPlayerCardOpen] = useState(false);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isCloudSyncOpen, setIsCloudSyncOpen] = useState(false);
  const [toasts, setToasts] = useState<SystemToast[]>([]);
  const [levelUpProfile, setLevelUpProfile] = useState<UserProfile | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => !settings.onboardingCompleted);
  const sentNotifKeysRef = React.useRef<Set<string>>(new Set());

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

  useEffect(() => {
    sounds.setSettings(settings.soundEnabled, settings.soundVolume);
  }, [settings]);

  // Background in-app notification scheduler (reminders, upcoming classes, smart hydration)
  useEffect(() => {
    if (!settings.notificationsEnabled) return;
    const runCheck = () => {
      const due = evaluateDueNotifications({
        settings,
        profile,
        hydration: storage.getHydrationState(),
        reminders,
        todayEvents: events.filter(e => {
          const todayStr = getLocalDateKey();
          const mapping = dateModes.find(m => m.date === todayStr);
          const def = templates.find(t => t.isDefault) || templates[0];
          const activeId = mapping?.templateId || def?.id;
          return e.templateId === activeId;
        }),
        sentKeys: sentNotifKeysRef.current
      });

      due.forEach(item => {
        sentNotifKeysRef.current.add(item.key);
        dispatchSystemNotification(item.title, item.body, item.tag);
        addToast({ type: 'stat', title: item.title, description: item.body });
      });
    };

    runCheck();
    const todayStr = getLocalDateKey();
    const mapping = dateModes.find(m => m.date === todayStr);
    const def = templates.find(t => t.isDefault) || templates[0];
    const activeId = mapping?.templateId || def?.id;
    const activeEvents = events.filter(e => e.templateId === activeId);
    syncNativeLocalNotifications({
      settings,
      reminders,
      todayEvents: activeEvents
    }).catch(() => {});

    const timer = setInterval(runCheck, 30000);
    return () => clearInterval(timer);
  }, [settings, profile, reminders, events, dateModes, templates]);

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

  const addToast = (toast: Omit<SystemToast, 'id'>) => {
    const newToast: SystemToast = { ...toast, id: `toast_${Date.now()}_${Math.random()}` };
    setToasts(prev => [newToast, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, toast.onUndo ? 5000 : 3500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const pushUndoToast = (title: string, description: string, undo: () => void) => {
    addToast({ type: 'undo', title, description, onUndo: undo });
  };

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

  const handleAwardXP = (amount: number, description: string, stat: StatType | StatType[]) => {
    const result = processXPGain(profile, amount, stat, settings.dailyXpSoftCap);
    const primaryStat = Array.isArray(stat) ? stat[0] : stat;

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

    const achResult = checkAchievements(result.updatedProfile, achievements, updatedTxs);
    if (achResult.newlyUnlocked.length > 0) {
      storage.saveAchievements(achResult.updatedAchievements);
      setAchievements(achResult.updatedAchievements);
      achResult.newlyUnlocked.forEach(ach => {
        addToast({
          type: 'achievement',
          title: 'Achievement unlocked',
          description: `${ach.name}: ${ach.description}`
        });
      });
    }

    storage.saveProfile(result.updatedProfile);
    setProfile(result.updatedProfile);

    if (result.shieldUsed) {
      addToast({
        type: 'stat',
        title: 'Streak shield used',
        description: 'Your streak was protected.',
        stat: 'discipline'
      });
    }

    addToast({
      type: 'xp',
      title: result.leveledUp ? 'Level Up!' : `+${result.actualXpAdded} XP`,
      description,
      amount: result.actualXpAdded,
      stat: Array.isArray(stat) ? stat.join(' + ') : stat
    });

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

  const handleToggleDailyQuest = (questId: string) => {
    const updated = dailyQuests.map(q => {
      if (q.id !== questId) return q;
      const nextState = !q.isCompleted;
      if (nextState) {
        handleAwardXP(q.targetXp, `Completed Quest: ${q.title}`, q.statTarget || 'discipline');
        return { ...q, isCompleted: true, completedAt: new Date().toISOString() };
      }
      sounds.playClick();
      return { ...q, isCompleted: false, completedAt: undefined };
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

  const todayStr = useMemo(() => getLocalDateKey(), []);
  const activeTemplate = useMemo(
    () =>
      resolveActiveTemplateForDate({
        dateKey: todayStr,
        dateModes,
        templates,
        weekendAutoSwitch: settings.weekendAutoSwitch ?? true
      }),
    [todayStr, dateModes, templates, settings.weekendAutoSwitch]
  );
  const pauseState = useMemo(
    () => isTimetablePausedForDate(todayStr, settings, activeTemplate),
    [todayStr, settings, activeTemplate]
  );
  const todayEvents = useMemo(
    () =>
      resolveEventsForDate({
        events,
        templateId: activeTemplate?.id,
        dateKey: todayStr,
        paused: pauseState.paused
      }),
    [events, activeTemplate?.id, todayStr, pauseState.paused]
  );

  const activeTemplateDisplayName = pauseState.paused
    ? pauseState.reason === 'travel'
      ? 'Travel / Hangout'
      : pauseState.reason === 'weekend_off'
      ? 'Weekend (Off)'
      : activeTemplate?.name || 'Holiday'
    : activeTemplate?.name || 'Work (9 AM–6 PM)';

  const value: AppContextValue = {
    profile,
    setProfile,
    templates,
    saveTemplates: t => { setTemplates(t); storage.saveTemplates(t); },
    events,
    saveEvents: e => { setEvents(e); storage.saveEvents(e); },
    dateModes,
    saveDateModes: m => { setDateModes(m); storage.saveDateModes(m); },
    todayEvents,
    activeTemplateName: activeTemplateDisplayName,
    isTimetablePaused: pauseState.paused,
    timetablePauseReason: pauseState.reason,
    exercises,
    saveExercises: ex => { setExercises(ex); storage.saveExercises(ex); },
    dailyQuests,
    saveDailyQuests: q => { setDailyQuests(q); storage.saveDailyQuests(q); },
    confidenceQuests,
    saveConfidenceQuests: q => { setConfidenceQuests(q); storage.saveConfidenceQuests(q); },
    skills,
    saveSkills: s => { setSkills(s); storage.saveSkills(s); },
    notes,
    saveNotes: n => { setNotes(n); storage.saveNotes(n); },
    reminders,
    saveReminders: r => { setReminders(r); storage.saveReminders(r); },
    achievements,
    weeklyReviews,
    saveWeeklyReviews: w => { setWeeklyReviews(w); storage.saveWeeklyReviews(w); },
    xpTransactions,
    settings,
    updateSettings: s => { setSettings(s); storage.saveSettings(s); },
    resolvedIsLight,
    themeClass,
    toasts,
    dismissToast,
    pushUndoToast,
    levelUpProfile,
    setLevelUpProfile,
    showOnboarding,
    setShowOnboarding,
    isQuickNoteOpen,
    setIsQuickNoteOpen,
    isPlayerCardOpen,
    setIsPlayerCardOpen,
    isThemePickerOpen,
    setIsThemePickerOpen,
    isCloudSyncOpen,
    setIsCloudSyncOpen,
    handleAwardXP,
    handleToggleDailyQuest,
    handleToggleTimetableEvent,
    reloadAllData
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}

export function useProfile() {
  const { profile, setProfile } = useAppContext();
  return { profile, setProfile };
}

export function useSettings() {
  const { settings, updateSettings } = useAppContext();
  return { settings, updateSettings };
}

export function useSchedule() {
  const { templates, saveTemplates, events, saveEvents, dateModes, saveDateModes, todayEvents, activeTemplateName, isTimetablePaused, timetablePauseReason, reminders, saveReminders } = useAppContext();
  return { templates, saveTemplates, events, saveEvents, dateModes, saveDateModes, todayEvents, activeTemplateName, isTimetablePaused, timetablePauseReason, reminders, saveReminders };
}

export function useAwardXP() {
  const { handleAwardXP } = useAppContext();
  return handleAwardXP;
}
