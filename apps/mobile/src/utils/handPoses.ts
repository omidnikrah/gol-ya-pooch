import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import {
  HandPosition,
  Player,
  PlayerFillHand,
  PublicGameState,
  TeamNames,
} from '@gol-ya-pooch/shared';

interface IHandPosesInput {
  playerId: Player['id'];
  team: TeamNames;
  phase: GamePhases;
  currentTurn?: PublicGameState['currentTurn'] | null;
  playingPlayerId: Player['id'] | null;
  requestedPlayerIdToEmptyPlay: Player['id'] | null;
  handFillingData: PlayerFillHand | null;
  emptyHands: Record<Player['id'], HandPosition | 'both'> | null;
}

export interface IHandPoses {
  open: Record<HandPosition, boolean>;
  isShuffling: boolean;
  reachingHand: HandPosition | null;
}

// Same open/fill/empty rules as the web Spline scenes.
// Empty play starts when the player is asked, so the table sees it immediately.
export const getHandPoses = ({
  playerId,
  team,
  phase,
  currentTurn,
  playingPlayerId,
  requestedPlayerIdToEmptyPlay,
  handFillingData,
  emptyHands,
}: IHandPosesInput): IHandPoses => {
  if (currentTurn !== team) {
    return {
      open: { left: true, right: true },
      isShuffling: false,
      reachingHand: null,
    };
  }

  const emptyHand = emptyHands?.[playerId];
  const isReceiver = handFillingData?.toPlayerId === playerId;
  const isFilling =
    phase === GamePhases.SPREADING_OBJECT &&
    (isReceiver || handFillingData?.fromPlayerId === playerId);

  return {
    open: {
      left: emptyHand === 'left' || emptyHand === 'both',
      right: emptyHand === 'right' || emptyHand === 'both',
    },
    // Show empty play as soon as this player is asked, then while they shuffle.
    isShuffling:
      playingPlayerId === playerId || requestedPlayerIdToEmptyPlay === playerId,
    // The receiver stretches the hand that faces the giver.
    reachingHand: !isFilling
      ? null
      : isReceiver === (handFillingData?.direction === 'left')
        ? 'right'
        : 'left',
  };
};
