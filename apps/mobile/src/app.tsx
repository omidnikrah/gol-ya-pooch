import { ToastProvider } from '@gol-ya-pooch/frontend/components/Toast';
import { Suspense, useState } from 'react';
import { Route } from 'wouter';

import { InviteLinks } from './components/InviteLinks';
import { SettingsSheet } from './components/SettingsSheet';
import { Splash } from './components/Splash';
import { usePresence } from './hooks/usePresence';
import { QUICK } from './motion';
import { GameRoomPage } from './pages/GameRoom';
import { HomePage } from './pages/Home';

const App = () => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settings = usePresence(isSettingsOpen, QUICK);
  const openSettings = () => setIsSettingsOpen(true);

  return (
    <>
      <Suspense fallback={null}>
        <ToastProvider className="toasts pointer-events-none fixed inset-x-6 top-[51%] z-10 flex flex-col items-center">
          <InviteLinks />
          <Route path="/">
            <HomePage onOpenSettings={openSettings} />
          </Route>
          <Route path="/game/:gameId">
            <GameRoomPage onOpenSettings={openSettings} />
          </Route>
          {settings.isMounted && (
            <SettingsSheet
              isLeaving={settings.isLeaving}
              onClose={() => setIsSettingsOpen(false)}
            />
          )}
        </ToastProvider>
      </Suspense>
      <Splash />
      <div className="grain" aria-hidden />
    </>
  );
};

export default App;
