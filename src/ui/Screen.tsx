import React from 'react';

interface ScreenProps {
  children: React.ReactNode;
  className?: string;
}

export const Screen: React.FC<ScreenProps> = ({ children, className = '' }) => (
  <div className={`w-full max-w-[960px] mx-auto space-y-5 ${className}`}>{children}</div>
);

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text)] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[13px] text-[var(--text-muted)] mt-0.5">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
