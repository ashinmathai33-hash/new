import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { TrainSubPage } from './TrainSubPage';

interface Props {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const PlanPage: React.FC<Props> = ({ onNavigate, onBack }) => (
  <TrainSubPage title="Training Plan" currentPath="/train/plan" initialTab="plan" onNavigate={onNavigate} onBack={onBack} />
);
