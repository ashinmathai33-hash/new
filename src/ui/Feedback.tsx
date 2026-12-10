import React from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction
}) => (
  <div
    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
    className="p-6 rounded-[14px] border text-center space-y-3"
  >
    {icon && (
      <div className="w-11 h-11 rounded-[12px] bg-[var(--elevated)] text-[var(--accent)] flex items-center justify-center mx-auto">
        {icon}
      </div>
    )}
    <div className="space-y-1">
      <h3 className="text-[16px] font-semibold text-[var(--text)]">{title}</h3>
      <p className="text-[14px] text-[var(--text-muted)] max-w-sm mx-auto">{description}</p>
    </div>
    {actionLabel && onAction && (
      <Button variant="secondary" onClick={onAction}>
        {actionLabel}
      </Button>
    )}
  </div>
);

interface ToastProps {
  title: string;
  description?: string;
  onUndo?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ title, description, onUndo }) => (
  <div
    style={{ backgroundColor: 'var(--elevated)', borderColor: 'var(--border)' }}
    className="pointer-events-auto px-4 py-3 rounded-[14px] border shadow-lg flex items-center justify-between gap-3"
  >
    <div className="min-w-0">
      <p className="text-[14px] font-semibold text-[var(--text)] truncate">{title}</p>
      {description && (
        <p className="text-[13px] text-[var(--text-muted)] truncate">{description}</p>
      )}
    </div>
    {onUndo && (
      <button
        type="button"
        onClick={onUndo}
        style={{ color: 'var(--accent)', backgroundColor: 'var(--accent-soft)' }}
        className="min-h-[36px] px-3 rounded-[10px] text-[13px] font-semibold flex items-center gap-1 shrink-0"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Undo
      </button>
    )}
  </div>
);

export const Skeleton: React.FC<{ className?: string }> = ({ className = 'h-12 w-full' }) => (
  <div
    style={{ backgroundColor: 'var(--elevated)' }}
    className={`rounded-[12px] animate-pulse ${className}`}
  />
);
