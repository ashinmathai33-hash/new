import React from 'react';

export interface SegmentOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = ''
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      className={`flex items-center gap-1 p-1 rounded-[14px] border overflow-x-auto ${className}`}
    >
      {options.map(opt => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            style={
              active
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
            className="flex-1 min-h-[44px] min-w-[72px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] border text-[13px] font-medium whitespace-nowrap transition-all"
          >
            {opt.icon}
            <span>{opt.label}</span>
            {opt.badge !== undefined && opt.badge !== 0 && (
              <span
                style={{ backgroundColor: 'var(--elevated)', color: 'var(--text)' }}
                className="px-1.5 py-0.5 rounded-full text-[12px] font-medium tabular-nums leading-none"
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export const Tabs = SegmentedControl;
