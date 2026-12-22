import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { useSocket } from '@gol-ya-pooch/frontend/hooks/useSocket';
import { send, socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import {
  Events,
  PrivatePlayerData,
  SessionPayload,
} from '@gol-ya-pooch/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import { GameButton } from './GameButton';

const REJOIN_INTERVAL = 3000;

/**
 * The server holds a dropped player's seat for a while and hands it back on
 * reconnect, so this only covers the table and explains a seat that was lost.
 */
export const ConnectionGuard = () => {
  const { isConnected } = useSocket();
  const { gameState, phase } = useGameStore();
  const { player, setPlayerData } = usePlayerStore();
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const [isSeatGone, setIsSeatGone] = useState(false);

  const gameId = gameState?.gameId;
  const gameSize = gameState?.gameSize;
  const team = player?.team;
  const canRejoin = gameState?.phase === 'waiting';

  useEffect(() => {
    const handleSession = (session: SessionPayload) => {
      if (!usePlayerStore.getState().player) return;
      setIsSeatGone(
        session.gameId !== useGameStore.getState().gameState?.gameId,
      );
    };
    const handleSeat = () => setIsSeatGone(false);

    socket.on(Events.SESSION, handleSession);
    socket.on(Events.GAME_SYNC, handleSeat);
    socket.on(Events.PLAYER_JOINED, handleSeat);
    return () => {
      socket.off(Events.SESSION, handleSession);
      socket.off(Events.GAME_SYNC, handleSeat);
      socket.off(Events.PLAYER_JOINED, handleSeat);
    };
  }, []);

  useEffect(() => {
    if (!isSeatGone || !isConnected || !canRejoin || !team) return;

    const rejoin = () =>
      send(Events.JOIN_GAME_ROOM, { gameId, gameSize, team });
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
  }, [isSeatGone, isConnected, canRejoin, gameId, gameSize, team]);

  const isDown = !!player && !isConnected;
  const isLost = !!player && isConnected && isSeatGone && !canRejoin;
  if ((!isDown && !isLost) || phase === GamePhases.GAME_FINISHED) return null;

  return (
    <div className="backdrop backdrop-late fixed inset-0 z-40 flex items-center justify-center bg-[#211e1a]/80 p-5">
      <div
        role="alertdialog"
        aria-live="assertive"
        className="plate dialog flex w-full max-w-sm flex-col gap-4 px-6 pb-8 pt-6 text-center"
      >
        <h2 className="display text-4xl text-[--red]">
          {t(isLost ? 'mobile.seat_lost' : 'mobile.disconnected')}
        </h2>
        {t(isLost ? 'mobile.connection_lost' : 'mobile.reconnecting')}
        <GameButton color="wood" onClick={() => navigate('/')}>
          {t('mobile.back_home')}
        </GameButton>
      </div>
    </div>
  );
};
