import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAwardXP, useProfile, useSettings } from '../../context/AppContext';
import { SleepRecoveryTab } from '../../components/modules/health/SleepRecoveryTab';
import { HealthPageWrapper } from './healthTabs';

interface SleepPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const SleepPage: React.FC<SleepPageProps> = ({ onNavigate, onBack }) => {
  const { profile } = useProfile();
  const { settings, updateSettings } = useSettings();
  const awardXP = useAwardXP();

  return (
    <HealthPageWrapper
      title="Sleep & Recovery"
      currentPath="/health/sleep"
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <SleepRecoveryTab
        profile={profile}
        settings={settings}
        onUpdateSettings={updateSettings}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
      />
    </HealthPageWrapper>
  );
};
