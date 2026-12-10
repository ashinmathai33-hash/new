import React from 'react';
import { BarChart2, Calendar, Dumbbell, HeartPulse, Home } from 'lucide-react';
import { sounds } from '../../services/soundEffects';

interface MobileBottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  attentionDots?: Partial<Record<string, boolean>>;
}

const NAV_BUTTONS = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'train', label: 'Train', icon: Dumbbell },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'progress', label: 'Progress', icon: BarChart2 }
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab,
  attentionDots
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)'
      }}
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t px-2 pt-1.5 pb-1.5 safe-area-pb"
    >
      <div className="grid grid-cols-5 gap-1">
        {NAV_BUTTONS.map(item => {
          const Icon = item.icon;
          const isActive =
            currentTab === item.id || (item.id === 'schedule' && currentTab === 'timetable');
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
                      color: 'var(--accent)'
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--text-muted)'
                    }
              }
              className="relative flex flex-col items-center justify-center min-h-[56px] rounded-[12px] px-1 transition-colors"
            >
              <div className="relative">
                <Icon className="w-5 h-5 stroke-[2]" />
                {hasDot && !isActive && (
                  <span
                    style={{ backgroundColor: 'var(--accent)' }}
                    className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full"
                  />
                )}
              </div>
              <span className="text-[12px] font-medium mt-0.5 leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
