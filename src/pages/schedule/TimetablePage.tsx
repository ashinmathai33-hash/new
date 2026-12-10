import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAppContext, useAwardXP, useSchedule } from '../../context/AppContext';
import { TimetableModule } from '../../components/modules/timetable/TimetableModule';
import { SchedulePageWrapper } from './scheduleTabs';

interface TimetablePageProps {
  onNavigate: (to: AppRoutePath | string, subTab?: string) => void;
  onBack: () => void;
}

export const TimetablePage: React.FC<TimetablePageProps> = ({ onNavigate, onBack }) => {
  const { templates, saveTemplates, events, saveEvents, dateModes, saveDateModes, reminders } = useSchedule();
  const { settings, updateSettings, reloadAllData } = useAppContext();
  const awardXP = useAwardXP();
  const pending = reminders.filter(r => !r.isCompleted).length;

  return (
    <SchedulePageWrapper
      title="Timetable & Day Modes"
      currentPath="/schedule/timetable"
      pendingReminders={pending}
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <TimetableModule
        templates={templates}
        events={events}
        dateModes={dateModes}
        settings={settings}
        onUpdateSettings={updateSettings}
        onReloadAllData={reloadAllData}
        onSaveTemplates={saveTemplates}
        onSaveEvents={saveEvents}
        onSaveDateModes={saveDateModes}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
        onNavigate={onNavigate}
      />
    </SchedulePageWrapper>
  );
};
