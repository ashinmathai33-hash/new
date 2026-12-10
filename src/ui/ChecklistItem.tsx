import React from 'react';
import { Check, Circle, RotateCcw } from 'lucide-react';

interface ChecklistItemProps {
  title: string;
  detail?: string;
  time?: string;
  xp?: number;
  completed?: boolean;
  onToggle: () => void;
}

export const ChecklistItem: React.FC<ChecklistItemProps> = ({
  title,
  detail,
  time,
  xp,
  completed = false,
  onToggle
}) => (
  <button
    type="button"
    onClick={onToggle}
    style={{
      borderColor: completed ? 'var(--success)' : 'var(--border)',
      backgroundColor: completed ? 'var(--success-soft)' : 'var(--bg)'
    }}
    className="w-full min-h-[50px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[12px] border text-left transition-all"
  >
    <div className="flex items-center gap-3 min-w-0">
      <span
        style={{
          color: completed ? 'var(--success-text)' : 'var(--text-muted)'
        }}
        className="shrink-0 flex items-center justify-center"
      >
        {completed ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Circle className="w-5 h-5" />}
      </span>
      <div className="min-w-0">
        <p
          className={`text-[15px] font-medium truncate ${
            completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text)]'
          }`}
        >
          {title}
        </p>
        {(detail || time) && (
          <p className="text-[13px] text-[var(--text-muted)] truncate">
            {detail}
            {detail && time ? ' · ' : ''}
            {time && <span className="tabular-nums">{time}</span>}
          </p>
        )}
      </div>
    </div>

    <div className="flex items-center gap-2 shrink-0">
      {xp !== undefined && xp > 0 && (
        <span className="text-[12px] font-medium text-[var(--text-muted)] tabular-nums">
          +{xp} XP
        </span>
      )}
      {completed && (
        <span className="text-[12px] font-medium text-[var(--text-muted)] flex items-center gap-1">
          <RotateCcw className="w-3.5 h-3.5" /> Undo
        </span>
      )}
    </div>
  </button>
);
