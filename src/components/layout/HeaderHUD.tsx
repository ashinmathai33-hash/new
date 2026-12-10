import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { UserProfile } from '../../types';
import { sounds } from '../../services/soundEffects';

interface HeaderHUDProps {
  pageTitle: string;
  profile: UserProfile;
  currentTab: string;
  onNavigate: (tab: string) => void;
  onOpenPlayerCard?: () => void;
}

export const HeaderHUD: React.FC<HeaderHUDProps> = ({
  pageTitle,
  profile,
  currentTab,
  onNavigate,
  onOpenPlayerCard
}) => {
  return (
    <header
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)'
      }}
      className="sticky top-0 z-30 w-full border-b px-4 sm:px-6 h-14 flex items-center"
    >
      <div className="flex items-center justify-between gap-3 w-full max-w-[960px] mx-auto">
        <h1 className="text-[20px] font-semibold tracking-tight text-[var(--text)] truncate">
          {pageTitle}
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              if (onOpenPlayerCard) onOpenPlayerCard();
              else onNavigate('progress');
            }}
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)',
              borderColor: 'var(--accent)'
            }}
            className="min-h-[36px] px-3 rounded-full border text-[13px] font-semibold tabular-nums flex items-center gap-1"
            title="View character card & XP"
          >
            Lv {profile.level}
          </button>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onNavigate(currentTab === 'more' ? 'today' : 'more');
            }}
            style={{
              backgroundColor: currentTab === 'more' ? 'var(--accent-soft)' : 'var(--elevated)',
              color: currentTab === 'more' ? 'var(--accent)' : 'var(--text)',
              borderColor: currentTab === 'more' ? 'var(--accent)' : 'var(--border)'
            }}
            className="md:hidden min-h-[40px] min-w-[40px] px-2.5 rounded-[12px] border flex items-center justify-center"
            aria-label="Open More menu"
            title="More tools & settings"
          >
            <LayoutGrid className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
