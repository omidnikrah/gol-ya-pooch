import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { useEmptyHand } from '@gol-ya-pooch/frontend/hooks/useEmptyHand';
import { useGuessHand } from '@gol-ya-pooch/frontend/hooks/useGuessHand';
import { useRequestEmptyPlay } from '@gol-ya-pooch/frontend/hooks/useRequestEmptyPlay';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { HandPosition, IObjectLocation, Player } from '@gol-ya-pooch/shared';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Countdown } from './Countdown';
import { GameButton } from './GameButton';
import { ReadyPanel } from './ReadyPanel';
import { useDeadline } from '../hooks/useDeadline';
import { useNumber } from '../hooks/useNumber';

const DOUBLE_TAP_GUARD = 1000;

interface IActionDockProps {
  target?: IObjectLocation;
  opponentId?: Player['id'];
  shouldPlayEmpty: boolean;
  playHand: (hand: HandPosition) => void;
  giveObject: () => void;
}

const Title = ({
  children,
  color = 'cream',
}: {
  children: ReactNode;
  color?: 'cream' | 'saffron' | 'red';
}) => (
  <p
    className={`display stroke stroke-${color} self-center text-xl leading-tight`}
  >
    {children}
  </p>
);

// Physical left and right, whatever the language direction is.
const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex gap-2.5 direction-ltr [&>*]:flex-1">{children}</div>
);

export const ActionDock = ({
  target,
  opponentId,
  shouldPlayEmpty,
  playHand,
  giveObject,
}: IActionDockProps) => {
  const { gameState, phase, handFillingData, emptyHands } = useGameStore();
  const { player } = usePlayerStore();
  const { guessObjectLocation } = useGuessHand();
  const { requestEmptyPlay } = useRequestEmptyPlay();
  const { requestEmptyHand } = useEmptyHand();
  const { t } = useTranslation();
  const [isLocked, setIsLocked] = useState(false);
  const lockTimer = useRef<ReturnType<typeof setTimeout>>();
  const botClock = useDeadline('bot_guess');
  const formatNumber = useNumber();

  useEffect(() => () => clearTimeout(lockTimer.current), []);

  // A double tap would otherwise also guess in the next round.
  const once = (action: () => void) => () => {
    action();
    setIsLocked(true);
    lockTimer.current = setTimeout(() => setIsLocked(false), DOUBLE_TAP_GUARD);
  };

  if (!gameState || !player) return null;

  if (phase === GamePhases.WAITING_FOR_READY) return <ReadyPanel />;

  if (phase === GamePhases.SPREADING_OBJECT) {
    if (gameState.gameMaster !== player.id) {
      return <Title key="wait_for_spread">{t('mobile.wait_for_spread')}</Title>;
    }

    if (handFillingData) {
      return player.objectLocation ? (
        <GameButton onClick={once(giveObject)}>{t('mobile.give')}</GameButton>
      ) : (
        <Title key="wait_for_fill">{t('mobile.wait_for_fill')}</Title>
      );
    }

    return (
      <>
        <Title key="fill_title" color="red">
          {t('mobile.fill_title')}
        </Title>
        <Row>
          <GameButton
            disabled={isLocked}
            onClick={once(() => playHand('left'))}
          >
            {t('mobile.fill_left')}
          </GameButton>
          {/* In a 4 player game the master only has a teammate on the left. */}
          {gameState.gameSize === 6 && (
            <GameButton
              disabled={isLocked}
              onClick={once(() => playHand('right'))}
            >
              {t('mobile.fill_right')}
            </GameButton>
          )}
        </Row>
      </>
    );
  }

  if (phase !== GamePhases.PLAYING) return null;

  if (gameState.currentTurn === player.team) {
    const clock = botClock && (
      <Countdown
        seconds={botClock.seconds}
        endsAt={botClock.endsAt}
        label={t('mobile.bot_waits', { seconds: botClock.seconds })}
        className="absolute -top-3 end-0"
      />
    );

    if (!shouldPlayEmpty) {
      return (
        <div className="relative flex flex-col">
          <Title key="wait_for_guess">{t('mobile.wait_for_guess')}</Title>
          {clock}
        </div>
      );
    }

    if (!player.objectLocation) {
      return (
        <GameButton disabled={isLocked} onClick={once(() => playHand('left'))}>
          {t('mobile.shuffle')}
        </GameButton>
      );
    }

    return (
      <div className="relative flex flex-col gap-1.5">
        {clock}
        <Title key="hide_title" color="red">
          {t('mobile.hide_title')}
        </Title>
        <Row>
          <GameButton
            disabled={isLocked}
            onClick={once(() => playHand('left'))}
          >
            {t('mobile.left_hand')}
          </GameButton>
          <GameButton
            disabled={isLocked}
            onClick={once(() => playHand('right'))}
          >
            {t('mobile.right_hand')}
          </GameButton>
        </Row>
      </div>
    );
  }

  const hasEmptyHand = !!opponentId && !!emptyHands?.[opponentId];

  return (
    <>
      {target ? (
        <GameButton
          disabled={isLocked}
          onClick={once(() =>
            guessObjectLocation(target.playerId, target.hand),
          )}
        >
          {t('mobile.guess')}
        </GameButton>
      ) : (
        <Title key="tap_fist" color="saffron">
          {t('mobile.tap_fist')}
        </Title>
      )}
      {target && gameState.gameSize > 2 && (
        <Row>
          <GameButton
            color="cream"
            disabled={isLocked}
            onClick={once(() => requestEmptyHand(target.playerId, target.hand))}
          >
            {t('mobile.call_empty')}
          </GameButton>
          <GameButton
            color="cream"
            disabled={isLocked || hasEmptyHand}
            onClick={once(() => requestEmptyHand(target.playerId, 'both'))}
          >
            {t('mobile.call_both')}
          </GameButton>
        </Row>
      )}
      {opponentId && (
        <GameButton
          color="wood"
          disabled={isLocked || hasEmptyHand || gameState.emptyPlays <= 0}
          onClick={once(() => requestEmptyPlay(opponentId))}
        >
          {t('mobile.request_empty_play')}
          <span className="ms-2 inline-block rounded-full bg-[--ink] px-2 text-base text-[--cream]">
            {formatNumber(gameState.emptyPlays)}
          </span>
        </GameButton>
      )}
    </>
  );
};
