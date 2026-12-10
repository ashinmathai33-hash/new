import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { ConfidenceModule } from '../../components/modules/confidence/ConfidenceModule';
import { PageShell } from '../../ui';

export const ConfidencePage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { confidenceQuests, saveConfidenceQuests, handleAwardXP } = useAppContext();
  return (
    <PageShell title="Confidence" backLabel="More" onBack={onBack}>
      <ConfidenceModule
        quests={confidenceQuests}
        onSaveQuests={saveConfidenceQuests}
        onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)}
      />
    </PageShell>
  );
};
