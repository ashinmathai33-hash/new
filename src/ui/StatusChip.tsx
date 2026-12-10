import React from 'react';
import { CheckCircle2, Circle, Clock } from 'lucide-react';

export type ItemStatus = 'not_started' | 'in_progress' | 'done';

interface StatusChipProps {
  status: ItemStatus;
  label?: string;
}

export const StatusChip: React.FC<StatusChipProps> = ({ status, label }) => {
  const config: Record<
    ItemStatus,
    { text: string; color: string; bg: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    not_started: {
      text: label || 'Not started',
      color: 'var(--text-muted)',
      bg: 'var(--elevated)',
      Icon: Circle
    },
    in_progress: {
      text: label || 'In progress',
      color: 'var(--warning)',
      bg: 'var(--warning-soft)',
      Icon: Clock
    },
    done: {
      text: label || 'Done',
      color: 'var(--success-text)',
      bg: 'var(--success-soft)',
      Icon: CheckCircle2
    }
  };

  const { text, color, bg, Icon } = config[status];
  return (
    <span
      style={{ color, backgroundColor: bg }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-medium leading-none shrink-0"
    >
      <Icon className="w-3.5 h-3.5" />
      <span>{text}</span>
    </span>
  );
};
