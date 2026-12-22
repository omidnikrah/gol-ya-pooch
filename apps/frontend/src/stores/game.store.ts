import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { send, socket } from '@gol-ya-pooch/frontend/services';
import {
  Events,
  FinishGamePayload,
  GameSyncPayload,
  HandPosition,
  Player,
  PlayerFillHand,
  PublicGameState,
  SessionPayload,
} from '@gol-ya-pooch/shared';
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

import { usePlayerStore } from './player.store';

interface GameStore {
  gameState: PublicGameState | null;
  phase: GamePhases;
  playingPlayerId: Player['id'] | null;
  requestedPlayerIdToEmptyPlay: Player['id'] | null;
  finishGameResult: FinishGamePayload | null;
  handFillingData: PlayerFillHand | null;
  emptyHands: Record<Player['id'], HandPosition | 'both'> | null;

  setGameState: (state: PublicGameState) => void;
  setGamePhase: (phase: GamePhases) => void;
  setPlayingPlayerId: (playerId: Player['id'] | null) => void;
  setRequestedPlayerIdToEmptyPlay: (playerId: Player['id'] | null) => void;
  setFinishGameResult: (gameResult: FinishGamePayload | null) => void;
  setHandFillingData: (handFillingData: PlayerFillHand | null) => void;
  setEmptyHand: (playerId: Player['id'], hand: HandPosition | 'both') => void;
  resetEmptyHands: () => void;
}

const isOlder = (incoming: PublicGameState, current: PublicGameState | null) =>
  !!current &&
  current.gameId === incoming.gameId &&
  (incoming.revision ?? 0) < (current.revision ?? 0);

export const useGameStore = create(
  subscribeWithSelector<GameStore>((set) => ({
    gameState: null,
    phase: GamePhases.WAITING_FOR_PLAYERS,
    playingPlayerId: null,
    requestedPlayerIdToEmptyPlay: null,
    finishGameResult: null,
    handFillingData: null,
    emptyHands: null,

    setGameState: (data) =>
      set((state) =>
        isOlder(data, state.gameState) ? {} : { gameState: data },
      ),
    setGamePhase: (phase) => set(() => ({ phase: phase })),
    setPlayingPlayerId: (playerId) =>
      set(() => ({ playingPlayerId: playerId })),
    setRequestedPlayerIdToEmptyPlay: (playerId) =>
      set(() => ({ requestedPlayerIdToEmptyPlay: playerId })),
    setFinishGameResult: (gameResult) =>
      set(() => ({ finishGameResult: gameResult })),
    setHandFillingData: (handFillingData) => set(() => ({ handFillingData })),
    setEmptyHand: (playerId, hand) =>
      set((state) => {
        const currentHandState = state.emptyHands?.[playerId];

        return {
          emptyHands: {
            ...(state.emptyHands || {}),
            [playerId]:
              currentHandState && hand !== currentHandState ? 'both' : hand,
          },
        };
      }),
    resetEmptyHands: () => set(() => ({ emptyHands: null })),
  })),
);

const isFullAndReady = (gameState: PublicGameState) => {
  const all = [
    ...gameState.teams.teamA.members,
    ...gameState.teams.teamB.members,
  ];
  return all.length >= gameState.gameSize && all.every((p) => p.isReady);
};

const resetMatch = () => {
  useGameStore.setState({
    finishGameResult: null,
    emptyHands: null,
    playingPlayerId: null,
    requestedPlayerIdToEmptyPlay: null,
    handFillingData: null,
  });
  usePlayerStore.getState().setObjectLocation(null);
};

useGameStore.subscribe(
  (state) => state.gameState,
  (gameState, previous) => {
    if (!gameState) return;
    const store = useGameStore.getState();

    if (
      previous?.gameId === gameState.gameId &&
      previous.round !== gameState.round
    ) {
      store.setRequestedPlayerIdToEmptyPlay(null);
      store.setPlayingPlayerId(null);
    }

    if (gameState.phase === 'waiting') {
      if (store.phase === GamePhases.GAME_FINISHED) resetMatch();
      if (isFullAndReady(gameState)) {
        store.setGamePhase(GamePhases.FLIPPING_COIN);
      } else if (
        store.phase !== GamePhases.WAITING_FOR_PLAYERS ||
        usePlayerStore.getState().player
      ) {
        store.setGamePhase(GamePhases.WAITING_FOR_READY);
      }
      return;
    }

    if (
      gameState.phase === 'playing' &&
      store.phase === GamePhases.SPREADING_OBJECT
    ) {
      store.setGamePhase(GamePhases.PLAYING);
    }
  },
);

useGameStore.subscribe(
  (state) => state.playingPlayerId,
  (playingPlayerId) => {
    if (playingPlayerId) {
      setTimeout(() => {
        useGameStore.getState().setPlayingPlayerId(null);
        useGameStore.getState().setRequestedPlayerIdToEmptyPlay(null);
      }, 3000);
    }
  },
);

const phaseFor = (
  { gameState, player }: GameSyncPayload,
  current: GamePhases,
): GamePhases => {
  // Let a running coin toss finish; it hands over to the match by itself.
  const keepToss = current === GamePhases.FLIPPING_COIN;
  switch (gameState.phase) {
    case 'waiting':
      if (!player) return GamePhases.WAITING_FOR_PLAYERS;
      return isFullAndReady(gameState)
        ? GamePhases.FLIPPING_COIN
        : GamePhases.WAITING_FOR_READY;
    case 'spreading':
      return keepToss ? current : GamePhases.SPREADING_OBJECT;
    case 'playing':
      return keepToss ? current : GamePhases.PLAYING;
    default:
      return GamePhases.GAME_FINISHED;
  }
};

socket.on(Events.GAME_SYNC, (sync: GameSyncPayload) => {
  const { gameState, player } = sync;
  const store = useGameStore.getState();
  if (store.gameState && store.gameState.gameId !== gameState.gameId) return;
  if (hasLeft(gameState.gameId)) return;

  usePlayerStore.setState({ player });
  useGameStore.setState({
    gameState,
    phase: phaseFor(sync, store.phase),
    finishGameResult: gameState.result ?? null,
    emptyHands: gameState.emptyHands ?? null,
    requestedPlayerIdToEmptyPlay: gameState.pendingEmptyPlay ?? null,
  });
});

let leftGameId: string | null = null;

export const leaveTable = () => {
  const gameId = useGameStore.getState().gameState?.gameId;
  if (gameId) {
    leftGameId = gameId;
    send(Events.LEAVE_GAME_ROOM);
  }
  useGameStore.setState(useGameStore.getInitialState(), true);
  usePlayerStore.setState({ player: null });
};

export const hasLeft = (gameId: string) => leftGameId === gameId;

socket.on(Events.SESSION, (session: SessionPayload) => {
  if (leftGameId && session.gameId === leftGameId) send(Events.LEAVE_GAME_ROOM);
  else leftGameId = null;
});
