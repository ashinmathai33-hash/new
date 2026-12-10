import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { FocusModule } from '../../components/modules/focus/FocusModule';
import { PageShell } from '../../ui';

export const FocusPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { handleAwardXP } = useAppContext();
  return (
    <PageShell title="Focus" backLabel="More" onBack={onBack}>
      <FocusModule onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)} />
    </PageShell>
  );
};
