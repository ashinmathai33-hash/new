import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { TrainSubPage } from './TrainSubPage';

interface Props {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const LibraryPage: React.FC<Props> = ({ onNavigate, onBack }) => (
  <TrainSubPage title="Exercise Library" currentPath="/train/library" initialTab="library" onNavigate={onNavigate} onBack={onBack} />
);
