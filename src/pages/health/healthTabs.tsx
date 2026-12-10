import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { PageShell, SiblingTabItem } from '../../ui';

const HEALTH_TABS: SiblingTabItem[] = [
  { path: '/health/water', label: 'Water' },
  { path: '/health/food', label: 'Food' },
  { path: '/health/sleep', label: 'Sleep' }
];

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
}) => (
  <PageShell
    title={title}
    backLabel="Health"
    onBack={onBack}
    siblingTabs={HEALTH_TABS}
    currentPath={currentPath}
    onNavigate={onNavigate}
  >
    {children}
  </PageShell>
);
