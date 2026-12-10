import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAwardXP, useSchedule } from '../../context/AppContext';
import { WakeModule } from '../../components/modules/wake/WakeModule';
import { SchedulePageWrapper } from './scheduleTabs';

interface AlarmsPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const AlarmsPage: React.FC<AlarmsPageProps> = ({ onNavigate, onBack }) => {
  const { reminders } = useSchedule();
  const awardXP = useAwardXP();
  const pending = reminders.filter(r => !r.isCompleted).length;

  return (
    <SchedulePageWrapper
      title="Alarms & Wake Window"
      currentPath="/schedule/alarms"
      pendingReminders={pending}
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <WakeModule
        onStartBedsideMode={() => onNavigate('/schedule/bedside')}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
      />
    </SchedulePageWrapper>
  );
};
