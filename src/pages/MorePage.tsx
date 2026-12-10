import React, { useState } from 'react';
import {
  BookOpen,
  Brain,
  CalendarDays,
  ChevronRight,
  Cloud,
  Eye,
  FileText,
  Layers,
  MessageSquare,
  Palette,
  Search,
  Settings,
  Target
} from 'lucide-react';
import { Card, EmptyState, ListRow, PageHeader, Screen, SectionHeader } from '../ui';
import { AppRoutePath } from '../router/routes';
import { useAppContext } from '../context/AppContext';
import { sounds } from '../services/soundEffects';

interface MorePageProps {
  onNavigate: (to: AppRoutePath) => void;
}

interface MoreItem {
  id: string;
  to: AppRoutePath;
  group: 'Mind' | 'Planning' | 'App';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: 'theme' | 'cloud';
}

const MORE_ITEMS: MoreItem[] = [
  { id: 'focus', to: '/mind/focus', group: 'Mind', label: 'Focus', desc: 'Pomodoro timer and quiet ambient sounds', icon: Brain },
  { id: 'skills', to: '/mind/skills', group: 'Mind', label: 'Skills', desc: 'Deliberate practice logs and milestones', icon: BookOpen },
  { id: 'confidence', to: '/mind/confidence', group: 'Mind', label: 'Confidence', desc: 'Step-by-step social comfort ladder', icon: MessageSquare },
  { id: 'eyecare', to: '/train/tests', group: 'Mind', label: 'Eye care', desc: '20-20-20 breaks and Schulte vision drills', icon: Eye },
  { id: 'notes', to: '/mind/notes', group: 'Mind', label: 'Notes', desc: 'Quick scratchpad and checklists', icon: FileText },

  { id: 'calendar', to: '/planning/calendar', group: 'Planning', label: 'Calendar', desc: 'Month archive of workouts, focus and notes', icon: CalendarDays },
  { id: 'quests', to: '/planning/quests', group: 'Planning', label: 'Quests', desc: 'Manage custom daily quests and XP log', icon: Target },

  { id: 'settings', to: '/settings', group: 'App', label: 'Settings & Backup', desc: 'Profile, notifications, JSON export & restore', icon: Settings },
  { id: 'appearance', to: '/settings', group: 'App', label: 'Appearance', desc: 'Dark, light and accent colour', icon: Palette, action: 'theme' },
  { id: 'cloud', to: '/settings', group: 'App', label: 'Cloud Sync', desc: 'Private GitHub Gist sync across devices', icon: Cloud, action: 'cloud' },
  { id: 'ui_preview', to: '/settings/preview', group: 'App', label: 'UI Preview', desc: 'Preview design tokens in dark and light', icon: Layers }
];

export const MorePage: React.FC<MorePageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const { setIsThemePickerOpen, setIsCloudSyncOpen } = useAppContext();

  const filtered = MORE_ITEMS.filter(item => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
  });

  const handleSelect = (item: MoreItem) => {
    sounds.playClick();
    if (item.action === 'theme') {
      setIsThemePickerOpen(true);
      return;
    }
    if (item.action === 'cloud') {
      setIsCloudSyncOpen(true);
      return;
    }
    onNavigate(item.to);
  };

  const groups: ('Mind' | 'Planning' | 'App')[] = ['Mind', 'Planning', 'App'];

  return (
    <Screen>
      <PageHeader title="More" subtitle="Tools, planning and app settings" />

      <div className="relative">
        <Search className="w-5 h-5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search Focus, Notes, Quests, Backup..."
          className="w-full min-h-[46px] pl-11 pr-4 rounded-[12px] border border-border bg-surface text-fg text-[15px] placeholder:text-muted focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="No matches"
          description={`Nothing matched "${query}".`}
          actionLabel="Clear search"
          onAction={() => setQuery('')}
        />
      ) : (
        groups.map(group => {
          const items = filtered.filter(i => i.group === group);
          if (items.length === 0) return null;
          return (
            <Card key={group} className="space-y-3">
              <SectionHeader title={group} meta={`${items.length}`} />
              <div className="space-y-2">
                {items.map(item => {
                  const Icon = item.icon;
                  return (
                    <ListRow
                      key={item.id}
                      icon={<Icon className="w-5 h-5" />}
                      title={item.label}
                      detail={item.desc}
                      trailing={<ChevronRight className="w-4 h-4 text-muted" />}
                      onClick={() => handleSelect(item)}
                    />
                  );
                })}
              </div>
            </Card>
          );
        })
      )}
    </Screen>
  );
};
