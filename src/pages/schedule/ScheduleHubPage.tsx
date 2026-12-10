import React from 'react';
import { AlarmClock, BedDouble, Bell, Calendar } from 'lucide-react';
import { HubPage, StatusChip } from '../../ui';
import { AppRoutePath } from '../../router/routes';
import { useHubStatus } from '../../hooks/useHubStatus';

interface ScheduleHubPageProps {
  onNavigate: (to: AppRoutePath) => void;
}

export const ScheduleHubPage: React.FC<ScheduleHubPageProps> = ({ onNavigate }) => {
  const status = useHubStatus();

  return (
    <HubPage
      title="Schedule"
      subtitle="Timetable, reminders, alarms and overnight bedside mode"
      cards={[
        {
          icon: <Calendar className="w-5 h-5" />,
          title: 'Timetable & Day Modes',
          status: status.timetable,
          to: '/schedule/timetable',
          onNavigate
        },
        {
          icon: <Bell className="w-5 h-5" />,
          title: 'Reminders',
          status: status.reminders,
          to: '/schedule/reminders',
          onNavigate,
          trailing:
            status.pendingReminders > 0 ? (
              <StatusChip status="in_progress" label={`${status.pendingReminders} open`} />
            ) : (
              <StatusChip status="done" label="Clear" />
            )
        },
        {
          icon: <AlarmClock className="w-5 h-5" />,
          title: 'Alarms & Wake Window',
          status: status.alarms,
          to: '/schedule/alarms',
          onNavigate
        },
        {
          icon: <BedDouble className="w-5 h-5" />,
          title: 'Bedside Mode',
          status: status.bedside,
          to: '/schedule/bedside',
          onNavigate
        }
      ]}
    />
  );
};
