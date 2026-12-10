import React from 'react';
import { storage } from '../../services/storageService';
import { useAppContext } from '../../context/AppContext';
import { CalendarView } from '../../components/modules/calendar/CalendarView';
import { PageShell } from '../../ui';

export const CalendarPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { events, confidenceQuests, notes, reminders } = useAppContext();
  return (
    <PageShell title="Calendar" backLabel="More" onBack={onBack}>
      <CalendarView
        events={events}
        workoutLogs={storage.getWorkoutLogs()}
        focusSessions={storage.getFocusSessions()}
        confidenceQuests={confidenceQuests}
        notes={notes}
        reminders={reminders}
      />
    </PageShell>
  );
};
