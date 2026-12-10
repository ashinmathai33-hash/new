import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { QuestsModule } from '../../components/modules/quests/QuestsModule';
import { PageShell } from '../../ui';

export const QuestsPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { dailyQuests, handleToggleDailyQuest, saveDailyQuests, xpTransactions } = useAppContext();
  return (
    <PageShell title="Quests" backLabel="More" onBack={onBack}>
      <QuestsModule
        dailyQuests={dailyQuests}
        onToggleQuest={handleToggleDailyQuest}
        onSaveDailyQuests={saveDailyQuests}
        xpTransactions={xpTransactions}
      />
    </PageShell>
  );
};
