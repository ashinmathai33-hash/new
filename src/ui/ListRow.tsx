import React from 'react';

interface ListRowProps {
  icon?: React.ReactNode;
  title: string;
  detail?: string;
  trailing?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export const ListRow: React.FC<ListRowProps> = ({
  icon,
  title,
  detail,
  trailing,
  onClick,
  className = ''
}) => {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      style={{ borderColor: 'var(--border)' }}
      className={`w-full min-h-[48px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[12px] border bg-[var(--bg)]/60 text-left ${
        onClick ? 'hover:bg-[var(--elevated)] cursor-pointer' : ''
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <span className="w-9 h-9 rounded-[10px] bg-[var(--elevated)] text-[var(--accent)] flex items-center justify-center shrink-0">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-[var(--text)] truncate">{title}</p>
          {detail && (
            <p className="text-[13px] text-[var(--text-muted)] truncate">{detail}</p>
          )}
        </div>
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </Wrapper>
  );
};
