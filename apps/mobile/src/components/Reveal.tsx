import { usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { IObjectLocation, PublicGameState } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { duckMusic, playEffect } from '../audio';
import { findHand, findRow, irisAt, leaveAt } from '../motion';
import { vibrate } from '../settings';
import { HandSprite, TablePosition } from './HandSprite';
import { TEAMS } from './teams';

export interface IGuessResult {
  gameState: PublicGameState;
  isGuessCorrect: boolean;
  isFromEmptyHand?: boolean;
  oldObjectLocation: IObjectLocation;
}

// Same as the .suspense animation.
const SUSPENSE = 950;
export const REVEAL_DURATION = 2800;

interface IRevealProps {
  result: IGuessResult;
  onDone: () => void;
}

/** The moment of truth: a fist is called, trembles and opens. */
export const Reveal = ({ result, onDone }: IRevealProps) => {
  const { gameState, isGuessCorrect, isFromEmptyHand, oldObjectLocation } =
    result;
  const [isOpen, setIsOpen] = useState(false);
  const { player } = usePlayerStore();
  const { t } = useTranslation();

  // The server gives the point, and the gol, to the team that won the round.
  const scoringTeam = gameState.currentTurn;
  const isGood = scoringTeam === player?.team;
  const holderTeam = gameState.teams.teamA.members.some(
    ({ id }) => id === oldObjectLocation.playerId,
  )
    ? 'teamA'
    : 'teamB';
  // Our fists sit on our side of the table; theirs face us from across it.
  const holderPosition: TablePosition =
    holderTeam === player?.team ? 'bottom' : 'top';
  // A hand that was called empty while holding the gol also shows it.
  const hasGol = isGuessCorrect || !!isFromEmptyHand;
  const otherHand = oldObjectLocation.hand === 'left' ? 'right' : 'left';
  const shownHand = hasGol ? oldObjectLocation.hand : otherHand;

  // Bursts out of the very fist on the table.
  const [entrance] = useState(() =>
    irisAt(findHand(oldObjectLocation.playerId, shownHand)),
  );
  const [exit, setExit] = useState<CSSProperties>();
  const fistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    duckMusic(REVEAL_DURATION);
    playEffect('suspense');
    vibrate([30, 120, 30]);

    const openTimer = setTimeout(() => {
      setIsOpen(true);
      playEffect(hasGol && !isFromEmptyHand ? 'gol' : 'pooch');
      vibrate(isGood ? [40, 40, 120] : 200);
    }, SUSPENSE);
    // Closes on whoever holds the gol next, the table is usable as it opens.
    const exitTimer = setTimeout(
      () => setExit(irisAt(findRow(isGood ? 'bottom' : 'top'))),
      leaveAt(REVEAL_DURATION),
    );
    const doneTimer = setTimeout(onDone, REVEAL_DURATION);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  let title = t('mobile.reveal_empty');
  if (isFromEmptyHand) title = t('mobile.reveal_burned');
  else if (isGuessCorrect) title = t('mobile.reveal_gol');

  // Found or missed, for us or for them: four different posters.
  const outcome = `${isGuessCorrect ? 'gol' : 'empty'}_${isGood ? 'good' : 'bad'}`;
  const poster = {
    gol_good: 'saffron',
    gol_bad: 'red',
    empty_good: 'teal',
    empty_bad: 'ink',
  }[outcome];
  const line = isFromEmptyHand
    ? 'mobile.reveal_burned_hint'
    : `mobile.line_${outcome}_${gameState.round % 2}`;

  return (
    <div
      role="status"
      className={clsx(
        'poster poster-ink fixed inset-0 z-30 flex flex-col items-center justify-center',
        exit ? 'iris-out' : 'poster-in',
      )}
      style={exit ?? entrance}
    >
      {isOpen && (
        <div
          className={`poster poster-in poster-${poster} absolute inset-0`}
          style={irisAt(fistRef.current)}
        />
      )}
      <div
        ref={fistRef}
        className={clsx('relative w-56', isOpen ? 'pop' : 'suspense')}
      >
        <HandSprite
          team={holderTeam}
          position={holderPosition}
          hand={shownHand}
          isOpen={isOpen}
          hasGol={isOpen && hasGol}
        />
      </div>
      <div className="relative mt-2 flex h-60 flex-col items-center gap-3 px-4 text-center">
        {isOpen ? (
          <>
            <p className="slam sign -rotate-3 text-[7.5rem]">{title}</p>
            <p className="rise display stroke -rotate-1 text-2xl ![animation-delay:120ms]">
              {t(line)}
            </p>
            <p className="rise display flex items-center gap-2 bg-[--ink] px-4 pt-1 text-lg text-[--cream] ![animation-delay:220ms]">
              <img
                src={TEAMS[scoringTeam].emblem}
                alt=""
                className="-mt-1 h-8"
              />
              {t('mobile.point_for', { team: t(`mobile.${scoringTeam}`) })}
            </p>
          </>
        ) : (
          <p className="slam sign mt-6 text-5xl">{t('mobile.show_hand')}</p>
        )}
      </div>
    </div>
  );
};
