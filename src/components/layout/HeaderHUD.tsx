import React from 'react';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { UserProfile } from '../../types';
import { AppRoutePath, PrimarySection } from '../../router/routes';
import { sounds } from '../../services/soundEffects';

interface HeaderHUDProps {
  pageTitle: string;
  profile: UserProfile;
  currentSection: PrimarySection;
  parentRoute?: AppRoutePath;
  onBack?: () => void;
  onNavigate: (to: AppRoutePath) => void;
  onOpenPlayerCard?: () => void;
}

export const HeaderHUD: React.FC<HeaderHUDProps> = ({
  pageTitle,
  profile,
  currentSection,
  parentRoute,
  onBack,
  onNavigate,
  onOpenPlayerCard
}) => (
  <header className="sticky top-0 z-30 w-full border-b border-border bg-surface px-4 sm:px-6 h-14 flex items-center">
    <div className="flex items-center justify-between gap-3 w-full max-w-[960px] mx-auto">
      <div className="flex items-center gap-2 min-w-0">
        {parentRoute && onBack && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onBack();
            }}
            className="min-h-[40px] min-w-[40px] -ml-2 rounded-[10px] flex items-center justify-center text-muted hover:text-fg hover:bg-raised"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        <h1 className="text-[20px] font-semibold tracking-tight text-fg truncate">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            if (onOpenPlayerCard) onOpenPlayerCard();
            else onNavigate('/progress');
          }}
          className="min-h-[36px] px-3 rounded-full border border-accent bg-accent-soft text-accent text-[13px] font-semibold tabular-nums flex items-center gap-1"
          title="View character card & XP"
        >
          Lv {profile.level}
        </button>

        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onNavigate(currentSection === 'more' ? '/today' : '/more');
          }}
          className={`md:hidden min-h-[40px] min-w-[40px] px-2.5 rounded-[12px] border flex items-center justify-center ${
            currentSection === 'more'
              ? 'bg-accent-soft text-accent border-accent'
              : 'bg-raised text-fg border-border'
          }`}
          aria-label="Open More menu"
          title="More tools & settings"
        >
          <LayoutGrid className="w-5 h-5" />
        </button>
      </div>
    </div>
  </header>
);
