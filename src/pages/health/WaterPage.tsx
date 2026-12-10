import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAwardXP, useProfile, useSchedule, useSettings } from '../../context/AppContext';
import { HydrationTab } from '../../components/modules/health/HydrationTab';
import { HealthPageWrapper } from './healthTabs';

interface WaterPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const WaterPage: React.FC<WaterPageProps> = ({ onNavigate, onBack }) => {
  const { profile } = useProfile();
  const { settings, updateSettings } = useSettings();
  const { todayEvents } = useSchedule();
  const awardXP = useAwardXP();

  return (
    <HealthPageWrapper
      title="Water"
      currentPath="/health/water"
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <HydrationTab
        profile={profile}
        settings={settings}
        todayEvents={todayEvents}
        onUpdateSettings={updateSettings}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
      />
    </HealthPageWrapper>
  );
};
