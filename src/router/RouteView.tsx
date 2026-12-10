import React, { Suspense } from 'react';
import { AppRoutePath } from './routes';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { ModuleLoadingFallback } from '../components/common/ModuleLoadingFallback';

const TodayPage = lazyWithRetry(() => import('../pages/TodayPage').then(m => ({ default: m.TodayPage })));
const ScheduleHubPage = lazyWithRetry(() => import('../pages/schedule/ScheduleHubPage').then(m => ({ default: m.ScheduleHubPage })));
const TimetablePage = lazyWithRetry(() => import('../pages/schedule/TimetablePage').then(m => ({ default: m.TimetablePage })));
const RemindersPage = lazyWithRetry(() => import('../pages/schedule/RemindersPage').then(m => ({ default: m.RemindersPage })));
const AlarmsPage = lazyWithRetry(() => import('../pages/schedule/AlarmsPage').then(m => ({ default: m.AlarmsPage })));
const BedsidePage = lazyWithRetry(() => import('../pages/schedule/BedsidePage').then(m => ({ default: m.BedsidePage })));

const HealthHubPage = lazyWithRetry(() => import('../pages/health/HealthHubPage').then(m => ({ default: m.HealthHubPage })));
const WaterPage = lazyWithRetry(() => import('../pages/health/WaterPage').then(m => ({ default: m.WaterPage })));
const FoodPage = lazyWithRetry(() => import('../pages/health/FoodPage').then(m => ({ default: m.FoodPage })));
const SleepPage = lazyWithRetry(() => import('../pages/health/SleepPage').then(m => ({ default: m.SleepPage })));

const TrainHubPage = lazyWithRetry(() => import('../pages/train/TrainHubPage').then(m => ({ default: m.TrainHubPage })));
const SessionPage = lazyWithRetry(() => import('../pages/train/SessionPage').then(m => ({ default: m.SessionPage })));
const PlanPage = lazyWithRetry(() => import('../pages/train/PlanPage').then(m => ({ default: m.PlanPage })));
const LibraryPage = lazyWithRetry(() => import('../pages/train/LibraryPage').then(m => ({ default: m.LibraryPage })));
const TestsPage = lazyWithRetry(() => import('../pages/train/TestsPage').then(m => ({ default: m.TestsPage })));

const ProgressPage = lazyWithRetry(() => import('../pages/ProgressPage').then(m => ({ default: m.ProgressPage })));
const MorePage = lazyWithRetry(() => import('../pages/MorePage').then(m => ({ default: m.MorePage })));

const FocusPage = lazyWithRetry(() => import('../pages/mind/FocusPage').then(m => ({ default: m.FocusPage })));
const SkillsPage = lazyWithRetry(() => import('../pages/mind/SkillsPage').then(m => ({ default: m.SkillsPage })));
const ConfidencePage = lazyWithRetry(() => import('../pages/mind/ConfidencePage').then(m => ({ default: m.ConfidencePage })));
const NotesPage = lazyWithRetry(() => import('../pages/mind/NotesPage').then(m => ({ default: m.NotesPage })));

const CalendarPage = lazyWithRetry(() => import('../pages/planning/CalendarPage').then(m => ({ default: m.CalendarPage })));
const QuestsPage = lazyWithRetry(() => import('../pages/planning/QuestsPage').then(m => ({ default: m.QuestsPage })));

const SettingsPage = lazyWithRetry(() => import('../pages/app/SettingsPage').then(m => ({ default: m.SettingsPage })));
const UIPreview = lazyWithRetry(() => import('../ui/UIPreview').then(m => ({ default: m.UIPreview })));
const WakeGamePage = lazyWithRetry(() => import('../pages/wake/WakeGamePage').then(m => ({ default: m.WakeGamePage })));

interface RouteViewProps {
  route: AppRoutePath;
  onNavigate: (to: AppRoutePath | string, subTab?: string) => void;
  onBack: () => void;
}

export const RouteView: React.FC<RouteViewProps> = ({ route, onNavigate, onBack }) => {
  const renderPage = () => {
    switch (route) {
      case '/today':
        return <TodayPage onNavigate={onNavigate} />;
      case '/schedule':
        return <ScheduleHubPage onNavigate={onNavigate} />;
      case '/schedule/timetable':
        return <TimetablePage onNavigate={onNavigate} onBack={() => onNavigate('/schedule')} />;
      case '/schedule/reminders':
        return <RemindersPage onNavigate={onNavigate} onBack={() => onNavigate('/schedule')} />;
      case '/schedule/alarms':
        return <AlarmsPage onNavigate={onNavigate} onBack={() => onNavigate('/schedule')} />;
      case '/schedule/bedside':
        return <BedsidePage onBack={onBack} />;
      case '/health':
        return <HealthHubPage onNavigate={onNavigate} />;
      case '/health/water':
        return <WaterPage onNavigate={onNavigate} onBack={() => onNavigate('/health')} />;
      case '/health/food':
        return <FoodPage onNavigate={onNavigate} onBack={() => onNavigate('/health')} />;
      case '/health/sleep':
        return <SleepPage onNavigate={onNavigate} onBack={() => onNavigate('/health')} />;
      case '/train':
        return <TrainHubPage onNavigate={onNavigate} />;
      case '/train/session':
        return <SessionPage onNavigate={onNavigate} onBack={() => onNavigate('/train')} />;
      case '/train/plan':
        return <PlanPage onNavigate={onNavigate} onBack={() => onNavigate('/train')} />;
      case '/train/library':
        return <LibraryPage onNavigate={onNavigate} onBack={() => onNavigate('/train')} />;
      case '/train/tests':
        return <TestsPage onNavigate={onNavigate} onBack={() => onNavigate('/train')} />;
      case '/progress':
        return <ProgressPage />;
      case '/more':
        return <MorePage onNavigate={onNavigate} />;
      case '/mind/focus':
        return <FocusPage onBack={() => onNavigate('/more')} />;
      case '/mind/skills':
        return <SkillsPage onBack={() => onNavigate('/more')} />;
      case '/mind/confidence':
        return <ConfidencePage onBack={() => onNavigate('/more')} />;
      case '/mind/notes':
        return <NotesPage onBack={() => onNavigate('/more')} />;
      case '/planning/calendar':
        return <CalendarPage onBack={() => onNavigate('/more')} />;
      case '/planning/quests':
        return <QuestsPage onBack={() => onNavigate('/more')} />;
      case '/settings':
        return <SettingsPage onNavigate={onNavigate} onBack={() => onNavigate('/more')} />;
      case '/settings/preview':
        return <UIPreview />;
      case '/wake':
        return <WakeGamePage onDone={onBack} />;
      default:
        return <TodayPage onNavigate={onNavigate} />;
    }
  };

  return (
    <Suspense fallback={<ModuleLoadingFallback />}>
      {renderPage()}
    </Suspense>
  );
};
