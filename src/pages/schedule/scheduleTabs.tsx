import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { PageShell, SiblingTabItem } from '../../ui';

export function useScheduleTabs(pendingReminders: number): SiblingTabItem[] {
  return [
    { path: '/schedule/timetable', label: 'Timetable' },
    { path: '/schedule/reminders', label: 'Reminders', badge: pendingReminders || undefined },
    { path: '/schedule/alarms', label: 'Alarms' },
    { path: '/schedule/bedside', label: 'Bedside' }
  ];
}

interface SchedulePageWrapperProps {
  title: string;
  currentPath: AppRoutePath;
  pendingReminders: number;
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
  children: React.ReactNode;
}

export const SchedulePageWrapper: React.FC<SchedulePageWrapperProps> = ({
  title,
  currentPath,
  pendingReminders,
  onNavigate,
  onBack,
  children
}) => (
  <PageShell
    title={title}
    backLabel="Schedule"
    onBack={onBack}
    siblingTabs={useScheduleTabs(pendingReminders)}
    currentPath={currentPath}
    onNavigate={onNavigate}
  >
    {children}
  </PageShell>
);
