import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { newActionId, request, socket } from '@gol-ya-pooch/frontend/services';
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
  const [error, setError] = useState<string | null>(null);
  const [, navigate] = useLocation();
  const { setGameState, setGamePhase } = useGameStore();
  const { setPlayerData } = usePlayerStore();
  const { play: playJoinSound } = useSound('/sounds/join.mp3');

  const playWithBot = async (source: 'home' | 'waiting-room') => {
    setIsLoading(true);
    setError(null);
    trackEvent('play-with-bot', { source });

    const handleJoined = (player: PrivatePlayerData) => {
      setPlayerData(player);
      setGamePhase(GamePhases.WAITING_FOR_READY);
    };
    const handleRoom = (roomData: GameState) => {
      setIsLoading(false);
      setGameState(roomData);
      playJoinSound();
      navigate(`/game/${roomData.gameId}`);
    };
    socket.once(Events.PLAYER_JOINED, handleJoined);
    socket.once(Events.GAME_ROOM_JOINED, handleRoom);

    const ack = await request(Events.CREATE_BOT_GAME_ROOM, {
      actionId: newActionId(),
    });
    if (!ack.ok) {
      // A late answer must not pull the player into a table they gave up on.
      socket.off(Events.PLAYER_JOINED, handleJoined);
      socket.off(Events.GAME_ROOM_JOINED, handleRoom);
      setIsLoading(false);
      setError(ack.error.type);
    }
  };

  return { playWithBot, isLoading, error };
};
