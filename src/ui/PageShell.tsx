import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppRoutePath } from '../router/routes';
import { sounds } from '../services/soundEffects';

export interface SiblingTabItem {
  path: AppRoutePath;
  label: string;
  badge?: string | number;
}

interface SiblingTabsProps {
  tabs: SiblingTabItem[];
  currentPath: AppRoutePath;
  onNavigate: (path: AppRoutePath) => void;
}

export const SiblingTabs: React.FC<SiblingTabsProps> = ({ tabs, currentPath, onNavigate }) => (
  <div
    role="tablist"
    className="flex items-center gap-1.5 p-1 rounded-[14px] border border-border bg-surface overflow-x-auto"
  >
    {tabs.map(tab => {
      const active = tab.path === currentPath;
      return (
        <button
          key={tab.path}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => {
            sounds.playClick();
            onNavigate(tab.path);
          }}
          className={`flex-1 min-h-[44px] min-w-[80px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] text-[13px] font-medium whitespace-nowrap transition-colors ${
            active
              ? 'bg-accent-soft text-accent border border-accent'
              : 'text-muted hover:text-fg border border-transparent'
          }`}
        >
          <span>{tab.label}</span>
          {tab.badge !== undefined && tab.badge !== 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-raised text-fg text-[12px] tabular-nums leading-none">
              {tab.badge}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

interface PageShellProps {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  action?: React.ReactNode;
  siblingTabs?: SiblingTabItem[];
  currentPath?: AppRoutePath;
  onNavigate?: (path: AppRoutePath) => void;
  children: React.ReactNode;
}

export const PageShell: React.FC<PageShellProps> = ({
  title,
  subtitle,
  backLabel,
  onBack,
  action,
  siblingTabs,
  currentPath,
  onNavigate,
  children
}) => (
  <div className="w-full max-w-[960px] mx-auto space-y-5">
    <div className="space-y-2">
      {backLabel && onBack && (
        <button
          type="button"
          onClick={() => {
            sounds.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 min-h-[36px] text-[13px] font-medium text-accent hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {backLabel}</span>
        </button>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-fg leading-tight">
            {title}
          </h1>
          {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>

    {siblingTabs && currentPath && onNavigate && (
      <SiblingTabs tabs={siblingTabs} currentPath={currentPath} onNavigate={onNavigate} />
    )}

    {children}
  </div>
);
