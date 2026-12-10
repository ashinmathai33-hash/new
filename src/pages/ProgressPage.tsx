import React from 'react';
import { useAppContext } from '../context/AppContext';
import { ProgressView } from '../components/modules/progress/ProgressView';

export const ProgressPage: React.FC = () => {
  const { profile, achievements, weeklyReviews, saveWeeklyReviews, handleAwardXP } = useAppContext();
  return (
    <ProgressView
      profile={profile}
      achievements={achievements}
      weeklyReviews={weeklyReviews}
      onSaveWeeklyReviews={saveWeeklyReviews}
      onAwardXP={(amt, desc, stat) => handleAwardXP(amt, desc, stat)}
    />
  );
};
