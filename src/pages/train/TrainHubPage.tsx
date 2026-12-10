import React from 'react';
import { Award, BookOpen, Calendar, Dumbbell } from 'lucide-react';
import { HubPage, StatusChip } from '../../ui';
import { AppRoutePath } from '../../router/routes';
import { useHubStatus } from '../../hooks/useHubStatus';

interface TrainHubPageProps {
  onNavigate: (to: AppRoutePath) => void;
}

export const TrainHubPage: React.FC<TrainHubPageProps> = ({ onNavigate }) => {
  const status = useHubStatus();

  return (
    <HubPage
      title="Train"
      subtitle="Workouts, progression plan, exercise library and tests"
      cards={[
        {
          icon: <Dumbbell className="w-5 h-5" />,
          title: 'Today’s Session',
          status: status.trainSession,
          to: '/train/session',
          onNavigate,
          trailing: <StatusChip status={status.workoutDoneToday ? 'done' : 'not_started'} />
        },
        {
          icon: <Calendar className="w-5 h-5" />,
          title: 'Plan & Skill Tree',
          status: '12-month roadmap and calisthenics skill progressions',
          to: '/train/plan',
          onNavigate
        },
        {
          icon: <BookOpen className="w-5 h-5" />,
          title: 'Exercise Library',
          status: 'Browse exercises, form guides and quick cardio/sets',
          to: '/train/library',
          onNavigate
        },
        {
          icon: <Award className="w-5 h-5" />,
          title: 'Tests & Mind Games',
          status: 'PR benchmarks, Reflex, Chimp memory, Stroop and Eye care',
          to: '/train/tests',
          onNavigate
        }
      ]}
    />
  );
};
