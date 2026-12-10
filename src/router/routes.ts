export type AppRoutePath =
  | '/today'
  | '/schedule'
  | '/schedule/timetable'
  | '/schedule/reminders'
  | '/schedule/alarms'
  | '/schedule/bedside'
  | '/health'
  | '/health/water'
  | '/health/food'
  | '/health/sleep'
  | '/train'
  | '/train/session'
  | '/train/plan'
  | '/train/library'
  | '/train/tests'
  | '/progress'
  | '/more'
  | '/mind/focus'
  | '/mind/skills'
  | '/mind/confidence'
  | '/mind/notes'
  | '/planning/calendar'
  | '/planning/quests'
  | '/settings'
  | '/settings/preview'
  | '/wake';

export type PrimarySection = 'today' | 'schedule' | 'train' | 'health' | 'progress' | 'more' | 'fullscreen';

export interface RouteMeta {
  path: AppRoutePath;
  title: string;
  section: PrimarySection;
  parent?: AppRoutePath;
  parentLabel?: string;
}

export const ROUTE_TABLE: Record<AppRoutePath, RouteMeta> = {
  '/today': { path: '/today', title: 'Today', section: 'today' },

  '/schedule': { path: '/schedule', title: 'Schedule', section: 'schedule' },
  '/schedule/timetable': { path: '/schedule/timetable', title: 'Timetable', section: 'schedule', parent: '/schedule', parentLabel: 'Schedule' },
  '/schedule/reminders': { path: '/schedule/reminders', title: 'Reminders', section: 'schedule', parent: '/schedule', parentLabel: 'Schedule' },
  '/schedule/alarms': { path: '/schedule/alarms', title: 'Alarms & Wake Window', section: 'schedule', parent: '/schedule', parentLabel: 'Schedule' },
  '/schedule/bedside': { path: '/schedule/bedside', title: 'Bedside Mode', section: 'fullscreen', parent: '/schedule', parentLabel: 'Schedule' },

  '/health': { path: '/health', title: 'Health', section: 'health' },
  '/health/water': { path: '/health/water', title: 'Water', section: 'health', parent: '/health', parentLabel: 'Health' },
  '/health/food': { path: '/health/food', title: 'Food & Protein', section: 'health', parent: '/health', parentLabel: 'Health' },
  '/health/sleep': { path: '/health/sleep', title: 'Sleep & Recovery', section: 'health', parent: '/health', parentLabel: 'Health' },

  '/train': { path: '/train', title: 'Train', section: 'train' },
  '/train/session': { path: '/train/session', title: 'Workout Session', section: 'train', parent: '/train', parentLabel: 'Train' },
  '/train/plan': { path: '/train/plan', title: 'Training Plan', section: 'train', parent: '/train', parentLabel: 'Train' },
  '/train/library': { path: '/train/library', title: 'Exercise Library', section: 'train', parent: '/train', parentLabel: 'Train' },
  '/train/tests': { path: '/train/tests', title: 'Fitness & Mind Tests', section: 'train', parent: '/train', parentLabel: 'Train' },

  '/progress': { path: '/progress', title: 'Progress', section: 'progress' },
  '/more': { path: '/more', title: 'More', section: 'more' },

  '/mind/focus': { path: '/mind/focus', title: 'Focus', section: 'more', parent: '/more', parentLabel: 'More' },
  '/mind/skills': { path: '/mind/skills', title: 'Skills', section: 'more', parent: '/more', parentLabel: 'More' },
  '/mind/confidence': { path: '/mind/confidence', title: 'Confidence', section: 'more', parent: '/more', parentLabel: 'More' },
  '/mind/notes': { path: '/mind/notes', title: 'Notes', section: 'more', parent: '/more', parentLabel: 'More' },

  '/planning/calendar': { path: '/planning/calendar', title: 'Calendar', section: 'more', parent: '/more', parentLabel: 'More' },
  '/planning/quests': { path: '/planning/quests', title: 'Quests', section: 'more', parent: '/more', parentLabel: 'More' },

  '/settings': { path: '/settings', title: 'Settings & Backup', section: 'more', parent: '/more', parentLabel: 'More' },
  '/settings/preview': { path: '/settings/preview', title: 'UI Preview', section: 'more', parent: '/settings', parentLabel: 'Settings' },

  '/wake': { path: '/wake', title: 'Wake Game', section: 'fullscreen', parent: '/schedule/alarms', parentLabel: 'Alarms' }
};

export function parseHashToRoute(hash: string): AppRoutePath {
  const cleaned = hash.replace(/^#/, '').split('?')[0].trim();
  const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  if (normalized === '/' || normalized === '') return '/today';
  if (normalized in ROUTE_TABLE) {
    return normalized as AppRoutePath;
  }
  return '/today';
}

export function getRouteMeta(path: AppRoutePath): RouteMeta {
  return ROUTE_TABLE[path] || ROUTE_TABLE['/today'];
}

export function resolveLegacyTabToRoute(tab: string, subTab?: string): AppRoutePath {
  if (tab.startsWith('/')) {
    return parseHashToRoute(`#${tab}`);
  }
  switch (tab) {
    case 'today':
      return '/today';
    case 'schedule':
    case 'timetable':
      if (subTab === 'reminders') return '/schedule/reminders';
      if (subTab === 'alarms') return '/schedule/alarms';
      if (subTab === 'bedside') return '/schedule/bedside';
      if (subTab === 'timetable') return '/schedule/timetable';
      return subTab ? '/schedule/timetable' : '/schedule';
    case 'reminders':
      return '/schedule/reminders';
    case 'health':
      if (subTab === 'hydration' || subTab === 'water') return '/health/water';
      if (subTab === 'nutrition' || subTab === 'food') return '/health/food';
      if (subTab === 'sleep') return '/health/sleep';
      return '/health';
    case 'train':
      if (subTab === 'session' || subTab === 'today') return '/train/session';
      if (subTab === 'plan' || subTab === 'skills' || subTab === 'roadmap') return '/train/plan';
      if (subTab === 'library' || subTab === 'classic') return '/train/library';
      if (subTab === 'tests' || subTab === 'benchmarks' || subTab === 'reflex' || subTab === 'chimp' || subTab === 'stroop' || subTab === 'eyecare') {
        return '/train/tests';
      }
      return '/train';
    case 'progress':
      return '/progress';
    case 'more':
      return '/more';
    case 'focus':
      return '/mind/focus';
    case 'skills':
      return '/mind/skills';
    case 'confidence':
      return '/mind/confidence';
    case 'notes':
      return '/mind/notes';
    case 'calendar':
      return '/planning/calendar';
    case 'quests':
      return '/planning/quests';
    case 'settings':
      return '/settings';
    case 'ui_preview':
      return '/settings/preview';
    case 'wake':
      return '/wake';
    default:
      return '/today';
  }
}
