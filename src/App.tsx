import React, { Suspense } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { useAppRoute } from './router/useAppRoute';
import { RouteView } from './router/RouteView';
import { resolveLegacyTabToRoute } from './router/routes';
import { storage } from './services/storageService';
import { lazyWithRetry } from './utils/lazyWithRetry';

import { HeaderHUD } from './components/layout/HeaderHUD';
import { DesktopSidebar } from './components/layout/DesktopSidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PWAInstallPrompt } from './components/common/PWAInstallPrompt';
import { ThemePickerModal } from './components/common/ThemePickerModal';
import { Toast } from './ui';

const PlayerStatusCardModal = lazyWithRetry(() => import('./components/common/PlayerStatusCardModal').then(m => ({ default: m.PlayerStatusCardModal })));
const QuickNoteModal = lazyWithRetry(() => import('./components/common/QuickNoteModal').then(m => ({ default: m.QuickNoteModal })));
const LevelUpModal = lazyWithRetry(() => import('./components/common/LevelUpModal').then(m => ({ default: m.LevelUpModal })));
const OnboardingWizard = lazyWithRetry(() => import('./components/modules/onboarding/OnboardingWizard').then(m => ({ default: m.OnboardingWizard })));
const CloudSyncModal = lazyWithRetry(() => import('./components/common/CloudSyncModal').then(m => ({ default: m.CloudSyncModal })));

const AppShell: React.FC = () => {
  const {
    profile,
    setProfile,
    settings,
    updateSettings,
    reminders,
    themeClass,
    toasts,
    dismissToast,
    levelUpProfile,
    setLevelUpProfile,
    showOnboarding,
    setShowOnboarding,
    isQuickNoteOpen,
    setIsQuickNoteOpen,
    isPlayerCardOpen,
    setIsPlayerCardOpen,
    isThemePickerOpen,
    setIsThemePickerOpen,
    isCloudSyncOpen,
    setIsCloudSyncOpen,
    reloadAllData
  } = useAppContext();

  const { route, meta, navigate, back } = useAppRoute();
  const isFullscreen = meta.section === 'fullscreen';

  const attentionDots = {
    schedule: reminders.some(r => !r.isCompleted),
    health: storage.getHydrationState().currentMl < (storage.getHydrationState().targetMl || 2000)
  };

  return (
    <div
      data-accent={settings.accentColor || 'cyan'}
      className={`min-h-screen overflow-x-clip bg-bg text-fg ${themeClass} flex flex-col transition-colors duration-200`}
    >
      {!isFullscreen && (
        <HeaderHUD
          pageTitle={meta.title}
          profile={profile}
          currentSection={meta.section}
          parentRoute={meta.parent}
          onBack={back}
          onNavigate={to => navigate(to)}
          onOpenPlayerCard={() => setIsPlayerCardOpen(true)}
        />
      )}

      <div className="flex flex-1 w-full">
        {!isFullscreen && (
          <DesktopSidebar
            currentTab={meta.section}
            onSelectTab={tab => navigate(resolveLegacyTabToRoute(tab))}
            attentionDots={attentionDots}
          />
        )}

        <main className={isFullscreen ? 'flex-1 min-w-0' : 'flex-1 min-w-0 px-4 py-5 sm:px-6 lg:px-8 pb-28 md:pb-12'}>
          <ErrorBoundary>
            <RouteView route={route} onNavigate={navigate} onBack={back} />
          </ErrorBoundary>
        </main>
      </div>

      {!isFullscreen && (
        <MobileBottomNav
          currentTab={meta.section}
          onSelectTab={tab => navigate(resolveLegacyTabToRoute(tab))}
          attentionDots={attentionDots}
        />
      )}

      <Suspense fallback={null}>
        {isThemePickerOpen && (
          <ThemePickerModal
            isOpen={isThemePickerOpen}
            onClose={() => setIsThemePickerOpen(false)}
            currentTheme={settings.theme}
            currentAccent={settings.accentColor || 'cyan'}
            onSelectTheme={t => updateSettings({ ...settings, theme: t })}
            onSelectAccent={accentColor => updateSettings({ ...settings, accentColor })}
          />
        )}

        {isQuickNoteOpen && (
          <QuickNoteModal
            isOpen={isQuickNoteOpen}
            onClose={() => setIsQuickNoteOpen(false)}
            onSaved={reloadAllData}
          />
        )}

        {levelUpProfile && (
          <LevelUpModal
            profile={levelUpProfile}
            onClose={() => setLevelUpProfile(null)}
          />
        )}

        {isPlayerCardOpen && (
          <PlayerStatusCardModal
            profile={profile}
            isOpen={isPlayerCardOpen}
            onClose={() => setIsPlayerCardOpen(false)}
          />
        )}

        {isCloudSyncOpen && (
          <CloudSyncModal
            isOpen={isCloudSyncOpen}
            onClose={() => setIsCloudSyncOpen(false)}
            onReloadData={reloadAllData}
          />
        )}

        {showOnboarding && (
          <OnboardingWizard
            onComplete={(p, s) => {
              setProfile(p);
              updateSettings(s);
              setShowOnboarding(false);
            }}
          />
        )}
      </Suspense>

      <PWAInstallPrompt />

      <div className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-50 flex flex-col gap-2 pointer-events-none max-w-xs sm:max-w-sm w-full">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            title={toast.title}
            description={toast.description}
            onUndo={
              toast.onUndo
                ? () => {
                    toast.onUndo?.();
                    dismissToast(toast.id);
                  }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
