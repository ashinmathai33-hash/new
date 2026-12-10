import React from 'react';

interface CardProps {
  children: React.ReactNode;
  elevated?: boolean;
  accentBorder?: boolean;
  padding?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  elevated = false,
  accentBorder = false,
  padding = 'md',
  className = ''
}) => {
  const padClass = padding === 'sm' ? 'p-3.5' : padding === 'lg' ? 'p-5 sm:p-6' : 'p-4 sm:p-5';
  return (
    <section
      style={{
        backgroundColor: elevated ? 'var(--elevated)' : 'var(--surface)',
        borderColor: accentBorder ? 'var(--accent)' : 'var(--border)'
      }}
      className={`rounded-[14px] border ${padClass} ${className}`}
    >
      {children}
    </section>
  );
};

interface SectionHeaderProps {
  title: string;
  meta?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  meta,
  action,
  className = ''
}) => (
  <div className={`flex items-center justify-between gap-2 ${className}`}>
    <div className="flex items-center gap-2 min-w-0">
      <h2 className="text-[16px] font-semibold text-[var(--text)] truncate">{title}</h2>
      {meta && (
        <span className="text-[13px] font-medium text-[var(--text-muted)] tabular-nums shrink-0">
          {meta}
        </span>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
