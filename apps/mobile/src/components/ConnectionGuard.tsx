import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { useSocket } from '@gol-ya-pooch/frontend/hooks/useSocket';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { Events, PrivatePlayerData } from '@gol-ya-pooch/shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import { GameButton } from './GameButton';

const REJOIN_INTERVAL = 3000;

/**
 * Phones drop the socket whenever the app goes to the background, and the
 * server forgets the player with it. Before the game starts we can simply take
 * the seat again; once it has started the server has no way to resume.
 */
export const ConnectionGuard = () => {
  const { isConnected } = useSocket();
  const { gameState, phase } = useGameStore();
  const { player, setPlayerData } = usePlayerStore();
  const { t } = useTranslation();
  const [, navigate] = useLocation();

  const isSeatLost = !!player && (!isConnected || player.id !== socket.id);
  const canRejoin = !gameState?.currentTurn;
  const gameId = gameState?.gameId;
  const gameSize = gameState?.gameSize;
  const team = player?.team;

  useEffect(() => {
    if (!isSeatLost || !isConnected || !canRejoin) return;

    const rejoin = () =>
      socket.emit(Events.JOIN_GAME_ROOM, { gameId, gameSize, team });

    // The old seat stays taken until the server notices the dead socket.
    const timer = setInterval(rejoin, REJOIN_INTERVAL);
    const handleJoined = (data: PrivatePlayerData) => {
      clearInterval(timer);
      setPlayerData(data);
    };

    socket.on(Events.PLAYER_JOINED, handleJoined);
    rejoin();

    return () => {
      clearInterval(timer);
      socket.off(Events.PLAYER_JOINED, handleJoined);
    };
  }, [isSeatLost, isConnected, canRejoin, gameId, gameSize, team]);

  if (!isSeatLost || phase === GamePhases.GAME_FINISHED) return null;

  return (
    <div className="backdrop backdrop-late fixed inset-0 z-40 flex items-center justify-center bg-[#211e1a]/80 p-5">
      <div className="plate dialog flex w-full max-w-sm flex-col gap-4 px-6 pb-8 pt-6 text-center">
        <h2 className="display text-4xl text-[--red]">
          {t('mobile.disconnected')}
        </h2>
        {t(canRejoin ? 'mobile.reconnecting' : 'mobile.connection_lost')}
        <GameButton color="wood" onClick={() => navigate('/')}>
          {t('mobile.back_home')}
        </GameButton>
      </div>
    </div>
  );
};
