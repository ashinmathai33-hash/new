import React from 'react';
import { Droplets, Moon, Utensils } from 'lucide-react';
import { HubPage, StatusChip } from '../../ui';
import { AppRoutePath } from '../../router/routes';
import { useHubStatus } from '../../hooks/useHubStatus';

interface HealthHubPageProps {
  onNavigate: (to: AppRoutePath) => void;
}

export const HealthHubPage: React.FC<HealthHubPageProps> = ({ onNavigate }) => {
  const status = useHubStatus();
  const waterDone = status.waterCurrentMl >= status.waterTargetMl;
  const foodDone = status.proteinToday >= status.proteinTarget;

  return (
    <HubPage
      title="Health"
      subtitle="Hydration, Kerala hostel food and sleep recovery"
      cards={[
        {
          icon: <Droplets className="w-5 h-5" />,
          title: 'Water',
          status: status.water,
          to: '/health/water',
          onNavigate,
          trailing: (
            <StatusChip
              status={waterDone ? 'done' : status.waterCurrentMl > 0 ? 'in_progress' : 'not_started'}
            />
          )
        },
        {
          icon: <Utensils className="w-5 h-5" />,
          title: 'Food & Protein',
          status: status.food,
          to: '/health/food',
          onNavigate,
          trailing: (
            <StatusChip
              status={foodDone ? 'done' : status.proteinToday > 0 ? 'in_progress' : 'not_started'}
            />
          )
        },
        {
          icon: <Moon className="w-5 h-5" />,
          title: 'Sleep & Recovery',
          status: status.sleep,
          to: '/health/sleep',
          onNavigate
        }
      ]}
    />
  );
};
