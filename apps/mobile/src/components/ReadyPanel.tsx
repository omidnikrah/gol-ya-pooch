import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { Events, PrivatePlayerData } from '@gol-ya-pooch/shared';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { GameButton } from './GameButton';

export const ReadyPanel = () => {
  const { gameState } = useGameStore();
  const { player, setPlayerData } = usePlayerStore();
  const { t } = useTranslation();

  useEffect(() => {
    const handleReady = (data: PrivatePlayerData) => setPlayerData(data);
    socket.on(Events.PLAYER_READY_CONFIRMED, handleReady);
    return () => {
      socket.off(Events.PLAYER_READY_CONFIRMED, handleReady);
    };
  }, [setPlayerData]);

  if (!player) return null;

  if (player.isReady) {
    return (
      <p className="display stroke self-center text-xl">
        {t('mobile.waiting_ready')}
      </p>
    );
  }

  return (
    <GameButton
      className="w-full !text-3xl"
      onClick={() =>
        socket.emit(Events.PLAYER_READY, {
          gameId: gameState?.gameId,
          playerId: player.id,
          team: player.team,
        })
      }
    >
      {t('mobile.ready')}
    </GameButton>
  );
};
