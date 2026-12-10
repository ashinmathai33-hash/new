import React, { useState } from 'react';
import {
  BarChart2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  HeartPulse,
  Home,
  LayoutGrid
} from 'lucide-react';
import { sounds } from '../../services/soundEffects';
import { BrandLogo } from '../common/BrandLogo';

interface DesktopSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  attentionDots?: Partial<Record<string, boolean>>;
}

const SIDEBAR_ITEMS = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'train', label: 'Train', icon: Dumbbell },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'progress', label: 'Progress', icon: BarChart2 },
  { id: 'more', label: 'More', icon: LayoutGrid }
];

const MORE_SUB_TABS = ['quests', 'focus', 'skills', 'confidence', 'notes', 'calendar', 'settings', 'ui_preview'];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentTab,
  onSelectTab,
  attentionDots
}) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Sidebar navigation"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)'
      }}
      className={`hidden md:flex flex-col shrink-0 border-r min-h-[calc(100vh-56px)] p-3 transition-all ${
        collapsed ? 'w-[76px]' : 'w-60'
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-1.5 py-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--text)] leading-tight truncate">
                Level Up
              </p>
              <p className="text-[12px] text-[var(--text-muted)] truncate">Better Me</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed(c => !c)}
          className="min-h-[36px] min-w-[36px] rounded-[10px] flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--elevated)]"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 space-y-1">
        {SIDEBAR_ITEMS.map(item => {
          const Icon = item.icon;
          const isActive =
            currentTab === item.id ||
            (item.id === 'schedule' && currentTab === 'timetable') ||
            (item.id === 'more' && MORE_SUB_TABS.includes(currentTab));
          const hasDot = Boolean(attentionDots?.[item.id]);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                sounds.playClick();
                onSelectTab(item.id);
              }}
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      borderColor: 'var(--accent)'
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--text-muted)',
                      borderColor: 'transparent'
                    }
              }
              className={`w-full min-h-[46px] flex items-center gap-3 px-3 rounded-[12px] border text-[14px] font-medium transition-colors ${
                collapsed ? 'justify-center' : 'text-left'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0 stroke-[2]" />
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
              {!collapsed && hasDot && !isActive && (
                <span
                  style={{ backgroundColor: 'var(--accent)' }}
                  className="w-2 h-2 rounded-full shrink-0"
                />
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
