import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAwardXP, useSchedule } from '../../context/AppContext';
import { RemindersModule } from '../../components/modules/reminders/RemindersModule';
import { SchedulePageWrapper } from './scheduleTabs';

interface RemindersPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const RemindersPage: React.FC<RemindersPageProps> = ({ onNavigate, onBack }) => {
  const { reminders, saveReminders } = useSchedule();
  const awardXP = useAwardXP();
  const pending = reminders.filter(r => !r.isCompleted).length;

  return (
    <SchedulePageWrapper
      title="Reminders"
      currentPath="/schedule/reminders"
      pendingReminders={pending}
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <RemindersModule
        reminders={reminders}
        onSaveReminders={saveReminders}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
      />
    </SchedulePageWrapper>
  );
};
