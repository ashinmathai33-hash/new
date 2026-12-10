import React from 'react';
import { storage } from '../../services/storageService';
import { useAppContext } from '../../context/AppContext';
import { WakeGameFlow } from '../../components/modules/wake/WakeGameFlow';

interface WakeGamePageProps {
  onDone: () => void;
}

export const WakeGamePage: React.FC<WakeGamePageProps> = ({ onDone }) => {
  const { handleAwardXP } = useAppContext();
  const alarms = storage.getAlarms();
  const primary = alarms.find(a => a.enabled) || alarms[0];

  return (
    <WakeGameFlow
      alarm={primary}
      isEarlyBird={false}
      onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)}
      onComplete={onDone}
      onEmergencyExit={onDone}
    />
  );
};
