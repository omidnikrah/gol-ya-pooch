import { useSocket } from '@gol-ya-pooch/frontend/hooks/useSocket';
import { newActionId } from '@gol-ya-pooch/frontend/services';
import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { Events, Player } from '@gol-ya-pooch/shared';

export const useRequestEmptyPlay = () => {
  const { gameState } = useGameStore();
  const { emit } = useSocket();

  const requestEmptyPlay = (playerId: Player['id']) => {
    emit(Events.REQUEST_EMPTY_PLAY, {
      gameId: gameState?.gameId,
      round: gameState?.round,
      actionId: newActionId(),
      playerId: playerId,
    });
  };

  return {
    requestEmptyPlay,
  };
};
