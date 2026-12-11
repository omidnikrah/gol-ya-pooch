import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import {
  Events,
  type GameState,
  PrivatePlayerData,
} from '@gol-ya-pooch/shared';
import { useState } from 'react';
import { useLocation } from 'wouter';

import { trackEvent } from '../utils';
import { useSound } from './useSound';

export const usePlayWithBot = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [, navigate] = useLocation();
  const { setGameState, setGamePhase } = useGameStore();
  const { setPlayerData } = usePlayerStore();
  const { play: playJoinSound } = useSound('/sounds/join.mp3');

  const playWithBot = (source: 'home' | 'waiting-room') => {
    setIsLoading(true);
    trackEvent('play-with-bot', { source });

    socket.once(Events.PLAYER_JOINED, (player: PrivatePlayerData) => {
      setPlayerData(player);
      setGamePhase(GamePhases.WAITING_FOR_READY);
    });
    socket.once(Events.GAME_ROOM_JOINED, (roomData: GameState) => {
      setIsLoading(false);
      setGameState(roomData);
      playJoinSound();
      navigate(`/game/${roomData.gameId}`);
    });

    socket.emit(Events.CREATE_BOT_GAME_ROOM);
  };

  return { playWithBot, isLoading };
};
