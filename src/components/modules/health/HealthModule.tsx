import React, { useState, useEffect } from 'react';
import { Droplets, Moon, Utensils } from 'lucide-react';
import { AppSettings, StatType, TimetableEvent, UserProfile } from '../../../types';
import { sounds } from '../../../services/soundEffects';
import { PageHeader, Screen, SegmentedControl } from '../../../ui';
import { HydrationTab } from './HydrationTab';
import { NutritionTab } from './NutritionTab';
import { SleepRecoveryTab } from './SleepRecoveryTab';

export type HealthSubTab = 'hydration' | 'nutrition' | 'sleep';

interface HealthModuleProps {
  profile: UserProfile;
  settings: AppSettings;
  todayEvents: TimetableEvent[];
  onUpdateSettings: (settings: AppSettings) => void;
  onAwardXP: (amount: number, description: string, stat: StatType) => void;
  initialSubTab?: HealthSubTab;
  onSubTabChange?: (tab: HealthSubTab) => void;
}

export const HealthModule: React.FC<HealthModuleProps> = ({
  profile,
  settings,
  todayEvents,
  onUpdateSettings,
  onAwardXP,
  initialSubTab = 'hydration',
  onSubTabChange
}) => {
  const [subTab, setSubTab] = useState<HealthSubTab>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const switchTab = (next: HealthSubTab) => {
    sounds.playClick();
    setSubTab(next);
    onSubTabChange?.(next);
  };

  return (
    <Screen>
      <PageHeader title="Health" subtitle="Water, hostel food and sleep" />

      <SegmentedControl
        value={subTab}
        onChange={switchTab}
        options={[
          { id: 'hydration', label: 'Water', icon: <Droplets className="w-4 h-4" /> },
          { id: 'nutrition', label: 'Food', icon: <Utensils className="w-4 h-4" /> },
          { id: 'sleep', label: 'Sleep', icon: <Moon className="w-4 h-4" /> }
        ]}
      />

      {subTab === 'hydration' && (
        <HydrationTab
          profile={profile}
          settings={settings}
          todayEvents={todayEvents}
          onUpdateSettings={onUpdateSettings}
          onAwardXP={onAwardXP}
        />
      )}

      {subTab === 'nutrition' && (
        <NutritionTab
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onAwardXP={onAwardXP}
        />
      )}

      {subTab === 'sleep' && (
        <SleepRecoveryTab
          profile={profile}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onAwardXP={onAwardXP}
        />
      )}
    </Screen>
  );
};
