import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAwardXP, useSettings } from '../../context/AppContext';
import { NutritionTab } from '../../components/modules/health/NutritionTab';
import { HealthPageWrapper } from './healthTabs';

interface FoodPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const FoodPage: React.FC<FoodPageProps> = ({ onNavigate, onBack }) => {
  const { settings, updateSettings } = useSettings();
  const awardXP = useAwardXP();

  return (
    <HealthPageWrapper
      title="Food & Protein"
      currentPath="/health/food"
      onNavigate={onNavigate}
      onBack={onBack}
    >
      <NutritionTab
        settings={settings}
        onUpdateSettings={updateSettings}
        onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
      />
    </HealthPageWrapper>
  );
};
