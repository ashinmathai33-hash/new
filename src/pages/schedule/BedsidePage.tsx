import React from 'react';
import { storage } from '../../services/storageService';
import { useAwardXP } from '../../context/AppContext';
import { BedsideModeView } from '../../components/modules/wake/BedsideModeView';

interface BedsidePageProps {
  onBack: () => void;
}

export const BedsidePage: React.FC<BedsidePageProps> = ({ onBack }) => {
  const awardXP = useAwardXP();
  const alarms = storage.getAlarms();
  const primary = alarms.find(a => a.enabled) || alarms[0];

  return (
    <BedsideModeView
      alarm={primary}
      onExit={onBack}
      onAwardXP={(amt, desc, stat) => awardXP(amt, desc, stat)}
    />
  );
};
