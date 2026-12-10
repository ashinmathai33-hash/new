import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { SkillsModule } from '../../components/modules/skills/SkillsModule';
import { PageShell } from '../../ui';

export const SkillsPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { skills, saveSkills, handleAwardXP } = useAppContext();
  return (
    <PageShell title="Skills" backLabel="More" onBack={onBack}>
      <SkillsModule skills={skills} onSaveSkills={saveSkills} onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)} />
    </PageShell>
  );
};
