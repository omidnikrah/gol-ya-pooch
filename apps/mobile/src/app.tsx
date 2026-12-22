import { ToastProvider } from '@gol-ya-pooch/frontend/components/Toast';
import { socket } from '@gol-ya-pooch/frontend/services';
import { Events, GameSyncPayload } from '@gol-ya-pooch/shared';
import { Suspense, useEffect, useState } from 'react';
import { Route, useLocation } from 'wouter';

import { HowToPlay, hasSeenRules, markRulesSeen } from './components/HowToPlay';
import { InviteLinks } from './components/InviteLinks';
import { SettingsSheet } from './components/SettingsSheet';
import { Splash } from './components/Splash';
import { usePresence } from './hooks/usePresence';
import { QUICK } from './motion';
import { pushBackHandler } from './native/back';
import { GameRoomPage } from './pages/GameRoom';
import { HomePage } from './pages/Home';

const App = () => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settings = usePresence(isSettingsOpen, QUICK);
  const openSettings = () => setIsSettingsOpen(true);
  const [isRulesOpen, setIsRulesOpen] = useState(
    () => !hasSeenRules() && window.location.pathname === '/',
  );
  const rules = usePresence(isRulesOpen, QUICK);
  const openRules = () => setIsRulesOpen(true);
  const [location, navigate] = useLocation();

  useEffect(() => {
    const handleSync = ({ gameState, player }: GameSyncPayload) => {
      if (!player || location.startsWith('/game/')) return;
      navigate(`/game/${gameState.gameId}`);
    };
    socket.on(Events.GAME_SYNC, handleSync);
    return () => {
      socket.off(Events.GAME_SYNC, handleSync);
    };
  }, [location, navigate]);

  useEffect(() => {
    if (!isRulesOpen) return;
    return pushBackHandler(() => {
      setIsRulesOpen(false);
      return true;
    });
  }, [isRulesOpen]);

  useEffect(() => {
    if (!isSettingsOpen) return;
    return pushBackHandler(() => {
      setIsSettingsOpen(false);
      return true;
    });
  }, [isSettingsOpen]);

  return (
    <>
      <Suspense fallback={null}>
        <ToastProvider className="toasts pointer-events-none fixed inset-x-6 top-[51%] z-10 flex flex-col items-center">
          <InviteLinks />
          <Route path="/">
            <HomePage onOpenSettings={openSettings} onOpenRules={openRules} />
          </Route>
          <Route path="/game/:gameId">
            <GameRoomPage onOpenSettings={openSettings} />
          </Route>
          {settings.isMounted && (
            <SettingsSheet
              isLeaving={settings.isLeaving}
              onClose={() => setIsSettingsOpen(false)}
              onOpenRules={() => {
                setIsSettingsOpen(false);
                openRules();
              }}
            />
          )}
          {rules.isMounted && (
            <HowToPlay
              isLeaving={rules.isLeaving}
              onClose={() => {
                markRulesSeen();
                setIsRulesOpen(false);
              }}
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
