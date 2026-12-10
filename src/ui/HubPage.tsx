import React from 'react';
import { ChevronRight } from 'lucide-react';
import { AppRoutePath } from '../router/routes';
import { sounds } from '../services/soundEffects';

export interface HubCardProps {
  icon: React.ReactNode;
  title: string;
  status: string;
  to: AppRoutePath;
  onNavigate: (to: AppRoutePath) => void;
  trailing?: React.ReactNode;
}

export const HubCard: React.FC<HubCardProps> = ({
  icon,
  title,
  status,
  to,
  onNavigate,
  trailing
}) => (
  <button
    type="button"
    onClick={() => {
      sounds.playClick();
      onNavigate(to);
    }}
    className="w-full min-h-[68px] p-4 rounded-[14px] border border-border bg-surface hover:bg-raised flex items-center justify-between gap-3 text-left transition-colors"
  >
    <div className="flex items-center gap-3.5 min-w-0">
      <span className="w-10 h-10 rounded-[12px] bg-accent-soft text-accent flex items-center justify-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[16px] font-semibold text-fg truncate">{title}</p>
        <p className="text-[13px] text-muted truncate">{status}</p>
      </div>
    </div>

    <div className="flex items-center gap-2 shrink-0">
      {trailing}
      <ChevronRight className="w-5 h-5 text-muted" />
    </div>
  </button>
);

interface HubPageProps {
  title: string;
  subtitle?: string;
  cards: HubCardProps[];
  footer?: React.ReactNode;
}

export const HubPage: React.FC<HubPageProps> = ({ title, subtitle, cards, footer }) => (
  <div className="w-full max-w-[960px] mx-auto space-y-5">
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight text-fg leading-tight">{title}</h1>
      {subtitle && <p className="text-[13px] text-muted mt-0.5">{subtitle}</p>}
    </div>

    <div className="space-y-2.5">
      {cards.map(card => (
        <HubCard key={card.to} {...card} />
      ))}
    </div>

    {footer}
  </div>
);
