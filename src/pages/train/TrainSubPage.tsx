import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAppContext } from '../../context/AppContext';
import { TrainModule } from '../../components/modules/train/TrainModule';
import { PageShell, SiblingTabItem } from '../../ui';

const TRAIN_TABS: SiblingTabItem[] = [
  { path: '/train/session', label: 'Session' },
  { path: '/train/plan', label: 'Plan' },
  { path: '/train/library', label: 'Library' },
  { path: '/train/tests', label: 'Tests' }
];

interface TrainSubPageProps {
  title: string;
  currentPath: AppRoutePath;
  initialTab: 'session' | 'plan' | 'library' | 'tests';
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const TrainSubPage: React.FC<TrainSubPageProps> = ({
  title,
  currentPath,
  initialTab,
  onNavigate,
  onBack
}) => {
  const { exercises, saveExercises, handleAwardXP } = useAppContext();

  return (
    <PageShell
      title={title}
      backLabel="Train"
      onBack={onBack}
      siblingTabs={TRAIN_TABS}
      currentPath={currentPath}
      onNavigate={onNavigate}
    >
      <TrainModule
        exercises={exercises}
        onSaveExercises={saveExercises}
        onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)}
        initialTab={initialTab}
        hideHeaderAndTabs
      />
    </PageShell>
  );
};
