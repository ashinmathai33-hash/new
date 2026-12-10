import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { PageShell, SiblingTabItem } from '../../ui';
import { useSettings } from '../../context/AppContext';

interface HealthPageWrapperProps {
  title: string;
  currentPath: AppRoutePath;
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
  children: React.ReactNode;
}

export const HealthPageWrapper: React.FC<HealthPageWrapperProps> = ({
  title,
  currentPath,
  onNavigate,
  onBack,
  children
}) => {
  const { settings } = useSettings();
  const tabs: SiblingTabItem[] = [
    { path: '/health/water', label: 'Water' },
    ...(settings.foodModuleEnabled ? [{ path: '/health/food' as AppRoutePath, label: 'Food' }] : []),
    { path: '/health/sleep', label: 'Sleep' }
  ];

  return (
    <PageShell
      title={title}
      backLabel="Health"
      onBack={onBack}
      siblingTabs={tabs}
      currentPath={currentPath}
      onNavigate={onNavigate}
    >
      {children}
    </PageShell>
  );
};
