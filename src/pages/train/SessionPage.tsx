import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { TrainSubPage } from './TrainSubPage';

interface Props {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const SessionPage: React.FC<Props> = ({ onNavigate, onBack }) => (
  <TrainSubPage title="Workout Session" currentPath="/train/session" initialTab="session" onNavigate={onNavigate} onBack={onBack} />
);
