import React from 'react';
import { AppRoutePath } from '../../router/routes';
import { useAppContext } from '../../context/AppContext';
import { SettingsView } from '../../components/modules/settings/SettingsView';
import { Button, PageShell } from '../../ui';

interface SettingsPageProps {
  onNavigate: (to: AppRoutePath) => void;
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate, onBack }) => {
  const { profile, setProfile, settings, updateSettings, exercises, reloadAllData, setIsCloudSyncOpen } = useAppContext();

  return (
    <PageShell
      title="Settings & Backup"
      backLabel="More"
      onBack={onBack}
      action={
        <Button variant="secondary" onClick={() => onNavigate('/settings/preview')}>
          UI Preview
        </Button>
      }
    >
      <SettingsView
        profile={profile}
        settings={settings}
        exercises={exercises}
        onUpdateProfile={setProfile}
        onUpdateSettings={updateSettings}
        onReloadAllData={reloadAllData}
        onOpenCloudSync={() => setIsCloudSyncOpen(true)}
      />
    </PageShell>
  );
};
