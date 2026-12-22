import { useSocket } from '@gol-ya-pooch/frontend/hooks/useSocket';
import { newActionId } from '@gol-ya-pooch/frontend/services';
import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { Events, HandPosition, Player } from '@gol-ya-pooch/shared';

export const useGuessHand = () => {
  const { gameState } = useGameStore();
  const { emit } = useSocket();

  const guessObjectLocation = (playerId: Player['id'], hand: HandPosition) => {
    emit(Events.GUESS_OBJECT_LOCATION, {
      gameId: gameState?.gameId,
      round: gameState?.round,
      actionId: newActionId(),
      playerId,
      hand,
    });
  };

  return {
    guessObjectLocation,
  };
};
