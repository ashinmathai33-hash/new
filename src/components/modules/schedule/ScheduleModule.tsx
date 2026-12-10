import React, { useState, useEffect } from 'react';
import { AlarmClock, Bell, Calendar } from 'lucide-react';
import {
  DateModeMapping,
  Reminder,
  StatType,
  TimetableEvent,
  TimetableTemplate
} from '../../../types';
import { TimetableModule } from '../timetable/TimetableModule';
import { RemindersModule } from '../reminders/RemindersModule';
import { sounds } from '../../../services/soundEffects';
import { storage } from '../../../services/storageService';
import { Card, PageHeader, Screen, SegmentedControl, StatusChip } from '../../../ui';

export type ScheduleSubTab = 'timetable' | 'reminders' | 'alarms';

interface ScheduleModuleProps {
  templates: TimetableTemplate[];
  events: TimetableEvent[];
  dateModes: DateModeMapping[];
  reminders: Reminder[];
  onSaveTemplates: (templates: TimetableTemplate[]) => void;
  onSaveEvents: (events: TimetableEvent[]) => void;
  onSaveDateModes: (mappings: DateModeMapping[]) => void;
  onSaveReminders: (reminders: Reminder[]) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
  onNavigate: (tab: string, subTab?: string) => void;
  initialSubTab?: ScheduleSubTab;
  onSubTabChange?: (subTab: ScheduleSubTab) => void;
  alarmsPanel?: React.ReactNode;
}

export const ScheduleModule: React.FC<ScheduleModuleProps> = ({
  templates,
  events,
  dateModes,
  reminders,
  onSaveTemplates,
  onSaveEvents,
  onSaveDateModes,
  onSaveReminders,
  onAwardXP,
  onNavigate,
  initialSubTab = 'timetable',
  onSubTabChange,
  alarmsPanel
}) => {
  const [subTab, setSubTab] = useState<ScheduleSubTab>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const handleSelectSubTab = (next: ScheduleSubTab) => {
    sounds.playClick();
    setSubTab(next);
    onSubTabChange?.(next);
  };

  const pendingRemindersCount = reminders.filter(r => !r.isCompleted).length;
  const primaryAlarm = storage.getAlarms()[0];

  return (
    <Screen>
      <PageHeader
        title="Schedule"
        subtitle="Timetable, reminders and wake alarm"
        action={
          primaryAlarm ? (
            <StatusChip
              status={primaryAlarm.enabled ? 'in_progress' : 'not_started'}
              label={primaryAlarm.enabled ? `Alarm ${primaryAlarm.time}` : 'Alarm paused'}
            />
          ) : undefined
        }
      />

      <SegmentedControl
        value={subTab}
        onChange={handleSelectSubTab}
        options={[
          { id: 'timetable', label: 'Timetable', icon: <Calendar className="w-4 h-4" /> },
          { id: 'reminders', label: 'Reminders', icon: <Bell className="w-4 h-4" />, badge: pendingRemindersCount || undefined },
          { id: 'alarms', label: 'Alarms', icon: <AlarmClock className="w-4 h-4" /> }
        ]}
      />

      {subTab === 'timetable' && (
        <TimetableModule
          templates={templates}
          events={events}
          dateModes={dateModes}
          onSaveTemplates={onSaveTemplates}
          onSaveEvents={onSaveEvents}
          onSaveDateModes={onSaveDateModes}
          onAwardXP={(amount, desc, stat) => onAwardXP(amount, desc, stat)}
          onNavigate={onNavigate}
        />
      )}

      {subTab === 'reminders' && (
        <RemindersModule
          reminders={reminders}
          onSaveReminders={onSaveReminders}
          onAwardXP={(amount, desc, stat) => onAwardXP(amount, desc, stat)}
        />
      )}

      {subTab === 'alarms' && (
        alarmsPanel || (
          <Card>
            <p className="text-[14px] text-[var(--text-muted)]">Wake system loading...</p>
          </Card>
        )
      )}
    </Screen>
  );
};
