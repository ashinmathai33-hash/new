import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { TrainSubPage } from './TrainSubPage';

interface Props {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const TestsPage: React.FC<Props> = ({ onNavigate, onBack }) => (
  <TrainSubPage title="Fitness & Mind Tests" currentPath="/train/tests" initialTab="tests" onNavigate={onNavigate} onBack={onBack} />
);
