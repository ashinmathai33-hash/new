import React from 'react';
import { Skeleton } from '../../ui';

export const ModuleLoadingFallback: React.FC<{ message?: string }> = ({ message = 'Loading view...' }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className="w-full max-w-[960px] mx-auto space-y-4 py-2"
    >
      <div className="p-5 rounded-[14px] border border-border bg-surface space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-56" />
          </div>
          <Skeleton className="h-14 w-14 rounded-full shrink-0" />
        </div>
        <Skeleton className="h-2.5 w-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>

      <p className="text-[13px] text-muted text-center">{message}</p>
    </div>
  );
};
