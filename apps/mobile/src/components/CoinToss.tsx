import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { useCountdown } from '@gol-ya-pooch/frontend/hooks/useCountDown';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { isBotGame, trackEvent } from '@gol-ya-pooch/frontend/utils';
import { Events, PublicGameState, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { duckMusic, playEffect } from '../audio';
import { useNumber } from '../hooks/useNumber';
import { findRow, irisAt, leaveAt } from '../motion';
import { vibrate } from '../settings';
import { TEAMS } from './teams';

const COIN_SPIN = 1500;
// The server and the web app wait this long before the first turn.
const FIRST_TURN_DELAY = 7000;
const COUNT_FROM = 3;

// The colour of every beat by the number on it, the toss is printed in ink.
const BEAT_POSTERS = ['ink', 'saffron', 'red', 'teal'];

const MatchboxFace = ({ team }: { team: TeamNames }) => {
  const { t } = useTranslation();
  const { color, emblem } = TEAMS[team];

  return (
    <span
      className="absolute inset-0 flex border-4 border-[--ink] bg-[--walnut] direction-ltr"
      style={team === 'teamB' ? { transform: 'rotateX(180deg)' } : undefined}
    >
      <span
        className={`poster poster-${color} m-1.5 flex flex-1 items-center justify-center gap-2 border-[3px] border-[--cream]`}
      >
        <img src={emblem} alt="" className="w-24" />
        <span className="sign text-3xl">{t(`mobile.${team}`)}</span>
      </span>
      {/* The striking strip. */}
      <span className="my-1.5 mr-1.5 w-3 bg-[--ink]" />
    </span>
  );
};

interface IBeatProps {
  count: number;
  /** Already printed over by the next beat. */
  isStill?: boolean;
}

const Beat = ({ count, isStill }: IBeatProps) => {
  const formatNumber = useNumber();

  return (
    <div
      className={clsx(
        `poster poster-${BEAT_POSTERS[count]} absolute inset-0 flex items-center justify-center`,
        !isStill && 'poster-in',
      )}
      style={isStill ? undefined : irisAt()}
    >
      {count > 0 && (
        <span
          className={clsx('block', isStill ? 'count-still' : 'count-swell')}
        >
          <span
            className={clsx('sign block text-[16rem]', !isStill && 'count-in')}
          >
            {formatNumber(count)}
          </span>
        </span>
      )}
    </div>
  );
};

export const CoinToss = () => {
  const [starter, setStarter] = useState<TeamNames>();
  const [hasLanded, setHasLanded] = useState(false);
  const [exit, setExit] = useState<CSSProperties>();
  const matchboxRef = useRef<HTMLDivElement>(null);
  const countdown = useCountdown({ from: COUNT_FROM, enable: true });
  const { t } = useTranslation();

  useEffect(() => {
    let turnTimer: ReturnType<typeof setTimeout>;
    let exitTimer: ReturnType<typeof setTimeout>;

    const handleResult = (data: PublicGameState) => {
      useGameStore.getState().setGameState(data);
      setStarter(data.currentTurn);
      trackEvent('game-started', {
        size: data.gameSize,
        vsBot: isBotGame(data),
      });
      turnTimer = setTimeout(
        () =>
          useGameStore
            .getState()
            .setGamePhase(
              data.gameSize > 2
                ? GamePhases.SPREADING_OBJECT
                : GamePhases.PLAYING,
            ),
        FIRST_TURN_DELAY,
      );
      // Off the same clock as the turn, so the table is uncovered right as it starts.
      exitTimer = setTimeout(() => {
        const isOurs =
          data.currentTurn === usePlayerStore.getState().player?.team;
        setExit(irisAt(findRow(isOurs ? 'bottom' : 'top')));
        playEffect('whoosh');
      }, leaveAt(FIRST_TURN_DELAY));
    };

    duckMusic(FIRST_TURN_DELAY);
    socket.once(Events.GAME_COIN_FLIP_RESULT, handleResult);
    socket.emit(Events.GAME_COIN_FLIP, {
      gameId: useGameStore.getState().gameState?.gameId,
    });

    return () => {
      clearTimeout(turnTimer);
      clearTimeout(exitTimer);
      socket.off(Events.GAME_COIN_FLIP_RESULT, handleResult);
    };
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      playEffect('countdown');
      vibrate(25);
    }
  }, [countdown]);

  const isTossed = countdown === 0 && !!starter;

  useEffect(() => {
    if (!isTossed) return;
    playEffect('coinSpin');
    const timer = setTimeout(() => {
      setHasLanded(true);
      playEffect('coinLand');
      vibrate(60);
    }, COIN_SPIN);
    return () => clearTimeout(timer);
  }, [isTossed]);

  return (
    <div
      role="status"
      className={clsx(
        'fixed inset-0 z-30 flex flex-col items-center justify-center gap-12',
        exit && 'iris-out',
      )}
      style={exit}
    >
      {/* The first beat is printed straight over the table. */}
      {countdown < COUNT_FROM && <Beat count={countdown + 1} isStill />}
      <Beat key={countdown} count={countdown} />
      {isTossed && (
        <>
          {hasLanded && (
            <div
              className={`poster poster-in poster-${TEAMS[starter].color} absolute inset-0`}
              style={irisAt(matchboxRef.current)}
            />
          )}
          <div ref={matchboxRef} style={{ perspective: 800 }}>
            <div
              className="matchbox relative h-36 w-60"
              style={
                {
                  '--stop': starter === 'teamA' ? '1800deg' : '1980deg',
                } as CSSProperties
              }
            >
              <MatchboxFace team="teamA" />
              <MatchboxFace team="teamB" />
            </div>
          </div>
          <p className="relative h-28 px-4 text-center">
            {hasLanded && (
              <span className="slam sign block text-5xl !leading-[1.1]">
                {t('mobile.first_turn', { team: t(`mobile.${starter}`) })}
              </span>
            )}
          </p>
        </>
      )}
    </div>
  );
};
