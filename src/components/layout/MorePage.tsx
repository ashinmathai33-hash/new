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
  Target,
  TrendingUp
} from 'lucide-react';
import { Card, EmptyState, ListRow, PageHeader, Screen, SectionHeader } from '../../ui';
import { sounds } from '../../services/soundEffects';

interface MorePageProps {
  onNavigate: (tab: string, subTab?: string) => void;
  onOpenThemePicker: () => void;
  onOpenCloudSync: () => void;
}

interface MoreItem {
  id: string;
  tab: string;
  subTab?: string;
  group: 'Mind' | 'Planning' | 'App';
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: 'theme' | 'cloud';
}

const MORE_ITEMS: MoreItem[] = [
  { id: 'focus', tab: 'focus', group: 'Mind', label: 'Focus', desc: 'Pomodoro timer and quiet ambient sounds', icon: Brain },
  { id: 'skills', tab: 'skills', group: 'Mind', label: 'Skills', desc: 'Deliberate practice logs and milestones', icon: BookOpen },
  { id: 'confidence', tab: 'confidence', group: 'Mind', label: 'Confidence', desc: 'Step-by-step social comfort ladder', icon: MessageSquare },
  { id: 'eyecare', tab: 'train', subTab: 'tests', group: 'Mind', label: 'Eye care', desc: '20-20-20 breaks and Schulte vision drills', icon: Eye },
  { id: 'notes', tab: 'notes', group: 'Mind', label: 'Notes', desc: 'Quick scratchpad and checklists', icon: FileText },

  { id: 'calendar', tab: 'calendar', group: 'Planning', label: 'Calendar', desc: 'Month archive of workouts, focus and notes', icon: CalendarDays },
  { id: 'quests', tab: 'quests', group: 'Planning', label: 'Quests', desc: 'Manage custom daily quests and XP log', icon: Target },
  { id: 'weekly', tab: 'progress', subTab: 'weekly', group: 'Planning', label: 'Weekly review', desc: 'Reflect on wins, gaps and next focus', icon: TrendingUp },

  { id: 'settings', tab: 'settings', group: 'App', label: 'Settings & Backup', desc: 'Profile, notifications, JSON export & restore', icon: Settings },
  { id: 'appearance', tab: 'theme', group: 'App', label: 'Appearance', desc: 'System, dark, light and accent colour', icon: Palette, action: 'theme' },
  { id: 'cloud', tab: 'cloud', group: 'App', label: 'Data & Cloud Sync', desc: 'Private GitHub Gist sync across devices', icon: Cloud, action: 'cloud' },
  { id: 'ui_preview', tab: 'ui_preview', group: 'App', label: 'Design System', desc: 'Preview all UI components in dark and light', icon: Layers }
];

export const MorePage: React.FC<MorePageProps> = ({
  onNavigate,
  onOpenThemePicker,
  onOpenCloudSync
}) => {
  const [query, setQuery] = useState('');

  const filtered = MORE_ITEMS.filter(item => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
  });

  const handleSelect = (item: MoreItem) => {
    sounds.playClick();
    if (item.action === 'theme') {
      onOpenThemePicker();
      return;
    }
    if (item.action === 'cloud') {
      onOpenCloudSync();
      return;
    }
    onNavigate(item.tab, item.subTab);
  };

  const groups: ('Mind' | 'Planning' | 'App')[] = ['Mind', 'Planning', 'App'];

  return (
    <Screen>
      <PageHeader title="More" subtitle="Tools, planning and app settings" />

      <div className="relative">
        <Search className="w-5 h-5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search Focus, Notes, Quests, Backup..."
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--text)'
          }}
          className="w-full min-h-[46px] pl-11 pr-4 rounded-[12px] border text-[15px] placeholder:text-[var(--text-muted)] focus:outline-none"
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
                      trailing={<ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />}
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
