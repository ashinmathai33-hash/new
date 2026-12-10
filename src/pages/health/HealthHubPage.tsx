import React from 'react';
import { Droplets, Moon, Utensils } from 'lucide-react';
import { Card, HubPage, StatusChip } from '../../ui';
import { AppRoutePath } from '../../router/routes';
import { useHubStatus } from '../../hooks/useHubStatus';
import { useSettings } from '../../context/AppContext';

interface HealthHubPageProps {
  onNavigate: (to: AppRoutePath) => void;
}

export const HealthHubPage: React.FC<HealthHubPageProps> = ({ onNavigate }) => {
  const status = useHubStatus();
  const { settings, updateSettings } = useSettings();
  const waterDone = status.waterCurrentMl >= status.waterTargetMl;
  const foodEnabled = Boolean(settings.foodModuleEnabled);
  const foodDone = status.proteinToday >= status.proteinTarget;

  const cards = [
    {
      icon: <Droplets className="w-5 h-5" />,
      title: 'Water',
      status: status.water,
      to: '/health/water' as AppRoutePath,
      onNavigate,
      trailing: (
        <StatusChip
          status={waterDone ? 'done' : status.waterCurrentMl > 0 ? 'in_progress' : 'not_started'}
        />
      )
    },
    ...(foodEnabled
      ? [
          {
            icon: <Utensils className="w-5 h-5" />,
            title: 'Food & Protein',
            status: status.food,
            to: '/health/food' as AppRoutePath,
            onNavigate,
            trailing: (
              <StatusChip
                status={foodDone ? 'done' : status.proteinToday > 0 ? 'in_progress' : 'not_started'}
              />
            )
          }
        ]
      : []),
    {
      icon: <Moon className="w-5 h-5" />,
      title: 'Sleep & Recovery',
      status: status.sleep,
      to: '/health/sleep' as AppRoutePath,
      onNavigate
    }
  ];

  return (
    <div className="space-y-4">
      <HubPage
        title="Health"
        subtitle={foodEnabled ? 'Hydration, food & protein, and sleep recovery' : 'Hydration and sleep recovery (Food module paused)'}
        cards={cards}
      />

      {!foodEnabled && (
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
          <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold text-fg">Food & Nutrition module is paused</p>
              <p className="text-[13px] text-muted">
                Your food logs remain saved. Re-enable anytime whenever you want meal & protein tracking again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ ...settings, foodModuleEnabled: true })}
              className="min-h-[40px] px-3.5 rounded-[12px] border border-border bg-raised text-[13px] font-semibold text-fg hover:text-accent shrink-0"
            >
              Show Food Module
            </button>
          </Card>
        </div>
      )}
    </div>
  );
};
