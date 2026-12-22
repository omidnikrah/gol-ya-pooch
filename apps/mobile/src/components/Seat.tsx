import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import {
  useGameStore,
  useMessagesStore,
  usePlayerStore,
} from '@gol-ya-pooch/frontend/stores';
import {
  BOT_ID_PREFIX,
  HandPosition,
  Player,
  TeamNames,
} from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

import { HandSprite, isOnScreenLeft, TablePosition } from './HandSprite';
import { TEAMS } from './teams';
import ringImage from '../assets/ring.svg?url';
import { getHandPoses } from '../utils/handPoses';

interface ISeatProps {
  member?: Player;
  team: TeamNames;
  position: TablePosition;
  /** Place at the table, it decides who the rival looks like. */
  index: number;
  targetHand?: HandPosition;
  canPickHand: (hand: HandPosition) => boolean;
  onPickHand: (hand: HandPosition) => void;
}

export const Seat = ({
  member,
  team,
  position,
  index,
  targetHand,
  canPickHand,
  onPickHand,
}: ISeatProps) => {
  const {
    gameState,
    phase,
    playingPlayerId,
    handFillingData,
    emptyHands,
    requestedPlayerIdToEmptyPlay,
  } = useGameStore();
  const { player } = usePlayerStore();
  const { messages } = useMessagesStore();
  const { t } = useTranslation();

  const rivalImage = TEAMS[team].rivals[index % TEAMS[team].rivals.length];

  if (!member) {
    if (position === 'bottom') {
      return (
        <p className="display flex items-center justify-center self-center text-lg text-[#f2e4c9]/70">
          {t('mobile.empty_seat')}
        </p>
      );
    }
    return (
      <div className="relative flex flex-col items-center">
        <img
          src={rivalImage}
          alt=""
          className="h-[--rival] opacity-50 brightness-0"
        />
        <span className="display absolute top-[38%] text-5xl text-[#f2e4c9]/80">
          {t('mobile.question_mark')}
        </span>
      </div>
    );
  }

  const isMe = member.id === player?.id;
  const message = messages?.find(({ playerId }) => playerId === member.id);
  const objectHand = isMe ? player?.objectLocation?.hand : undefined;
  const isLobby =
    phase === GamePhases.WAITING_FOR_PLAYERS ||
    phase === GamePhases.WAITING_FOR_READY;
  const poses = getHandPoses({
    playerId: member.id,
    team,
    phase,
    currentTurn: gameState?.currentTurn,
    playingPlayerId,
    requestedPlayerIdToEmptyPlay,
    handFillingData,
    emptyHands,
  });

  let label = member.name;
  if (isMe) label = t('you');
  else if (member.id.startsWith(BOT_ID_PREFIX)) label = t('bot.name');

  const hands: HandPosition[] =
    position === 'bottom' ? ['left', 'right'] : ['right', 'left'];

  const isActive =
    playingPlayerId === member.id || requestedPlayerIdToEmptyPlay === member.id;

  // One rival does the talking, a new line for every round.
  const isHolding = gameState?.currentTurn === team;
  const banter =
    position === 'top' && index === 0 && phase === GamePhases.PLAYING
      ? `${isHolding ? 'holding' : 'guessing'}_${(gameState?.round ?? 0) % 4}`
      : undefined;

  return (
    <div className="seat-in relative flex w-full flex-col items-center justify-end">
      {position === 'top' && (
        <img
          src={rivalImage}
          alt=""
          draggable={false}
          className={clsx(
            'h-[--rival] max-w-none transition-[filter,opacity]',
            isActive ? 'rival-active' : 'rival',
            member.isConnected === false && 'opacity-60 grayscale',
          )}
        />
      )}
      <div
        className={clsx(
          'relative flex w-full justify-center direction-ltr',
          position === 'top'
            ? 'mt-[calc(var(--rival)*-0.34)] max-w-[calc(var(--rival)*1.2)]'
            : 'max-w-[calc(var(--rival)*1.25)]',
        )}
      >
        {hands.map((hand) => {
          const isLeftOnScreen = isOnScreenLeft(hand, position);
          const isPickable = canPickHand(hand);

          return (
            <button
              key={hand}
              type="button"
              data-hand={`${member.id}:${hand}`}
              disabled={!isPickable}
              aria-pressed={targetHand === hand}
              aria-label={[
                label,
                t(hand === 'left' ? 'mobile.left_hand' : 'mobile.right_hand'),
                objectHand === hand && t(`object_location.${hand}_hand`),
              ]
                .filter(Boolean)
                .join(', ')}
              onClick={() => onPickHand(hand)}
              className="relative w-1/2"
            >
              <span
                className={clsx('hand block', {
                  'hand-shuffle': poses.isShuffling,
                  'translate-y-[7%] scale-110': targetHand === hand,
                  'translate-x-1/4':
                    poses.reachingHand === hand && !isLeftOnScreen,
                  '-translate-x-1/4':
                    poses.reachingHand === hand && isLeftOnScreen,
                })}
                style={{ '--side': isLeftOnScreen ? 1 : -1 } as CSSProperties}
              >
                <span
                  className="hand-idle block"
                  style={{ animationDelay: isLeftOnScreen ? '-1.1s' : '0s' }}
                >
                  <span className="hand-press">
                    <HandSprite
                      team={team}
                      position={position}
                      hand={hand}
                      isOpen={poses.open[hand]}
                      hasGol={objectHand === hand}
                    />
                  </span>
                </span>
              </span>
              {(targetHand === hand || (isPickable && isMe)) && (
                <img
                  src={ringImage}
                  alt=""
                  className={clsx(
                    'absolute inset-x-[-12%] aspect-square w-[124%] max-w-none',
                    isMe ? 'mark-hint top-[8%]' : 'mark top-[2%]',
                  )}
                />
              )}
            </button>
          );
        })}
        {isLobby && member.isReady && (
          <span
            className={clsx(
              'stamp display absolute text-2xl',
              position === 'top' ? 'top-[calc(100%+2.1rem)]' : '-top-3',
            )}
          >
            {t('mobile.ready_stamp')}
          </span>
        )}
      </div>
      {label && (
        <span
          className={clsx(
            'display relative px-3 pt-0.5 text-sm transition-colors',
            isActive
              ? 'bg-[--saffron] text-[--ink]'
              : 'bg-[--ink] text-[--cream]',
            position === 'top' ? '-mt-2' : '-mt-3',
          )}
        >
          {label}
        </span>
      )}
      {banter && !message && (
        <span
          key={banter}
          className="say display stroke absolute -top-1 z-10 w-max text-base"
        >
          {t(`mobile.banter_${banter}`)}
        </span>
      )}
      {message && (
        <span
          className={clsx(
            'display stroke rise absolute z-20 w-max max-w-[14rem] text-base',
            position === 'top' ? 'top-[40%]' : 'bottom-full',
          )}
        >
          {message.message}
        </span>
      )}
    </div>
  );
};
