import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { PublicGameState, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import golImage from '../assets/gol.svg?url';
import { playEffect } from '../audio';
import { TEAMS } from './teams';
import { useNumber } from '../hooks/useNumber';

interface IHudProps {
  onOpenSettings: () => void;
}

export const SettingsButton = ({ onOpenSettings }: IHudProps) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t('mobile.settings')}
      className="flex size-11 items-center justify-center"
      onClick={() => {
        playEffect('tap');
        onOpenSettings();
      }}
    >
      <svg viewBox="0 0 40 40" className="size-8" aria-hidden>
        <g stroke="var(--ink)" strokeWidth="11" strokeLinecap="round">
          <path d="M7 11h26M7 21h26M7 31h26" />
        </g>
        <g stroke="var(--cream)" strokeWidth="5" strokeLinecap="round">
          <path d="M7 11h26M7 21h26M7 31h26" />
        </g>
        <g fill="var(--saffron)" stroke="var(--ink)" strokeWidth="3">
          <circle cx="14" cy="11" r="5" />
          <circle cx="27" cy="21" r="5" />
          <circle cx="18" cy="31" r="5" />
        </g>
      </svg>
    </button>
  );
};

interface IScoreboardProps {
  scores?: PublicGameState['scores'];
  round?: number;
  holder?: TeamNames | null;
}

/** The wooden board on the wall, with number cards that get flipped. */
export const Scoreboard = ({ scores, round, holder }: IScoreboardProps) => {
  const { t } = useTranslation();
  const formatNumber = useNumber();

  const renderTeam = (team: TeamNames) => (
    <div
      role="group"
      aria-label={t(`mobile.${team}`)}
      className={clsx('relative flex items-center gap-1.5', {
        'flex-row-reverse': team === 'teamB',
      })}
    >
      <img
        src={TEAMS[team].emblem}
        alt=""
        className={clsx('h-9 w-10 object-contain transition-opacity', {
          'opacity-40': holder && holder !== team,
          '-scale-x-100': team === 'teamB',
        })}
      />
      <span className="relative block h-10 w-9 border-2 border-[--ink] bg-[--cream]">
        <span
          key={scores?.[team] ?? 0}
          className="flip display flex h-full items-center justify-center bg-[--cream] pt-1 text-3xl text-[--ink]"
        >
          {formatNumber(scores?.[team] ?? 0)}
        </span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-[--ink] opacity-40" />
      </span>
      {holder === team && (
        <img
          src={golImage}
          alt={t('mobile.holds_gol')}
          className={clsx(
            'slam absolute -bottom-3.5 w-6',
            team === 'teamA' ? 'left-2' : 'right-2',
          )}
        />
      )}
    </div>
  );

  return (
    <div className="plate plate-wood flex items-center gap-2.5 px-3.5 pb-3.5 pt-2 direction-ltr">
      {renderTeam('teamA')}
      {round !== undefined && (
        <span className="display w-10 text-center text-xs leading-tight text-[--saffron]">
          {t('mobile.round')}
          <span className="block text-lg leading-none">
            {formatNumber(round)}
          </span>
        </span>
      )}
      {renderTeam('teamB')}
    </div>
  );
};

interface IHudBarProps extends IHudProps {
  /** Keeps the board as it was, the new score flips in once it can be seen. */
  isBoardHeld?: boolean;
}

export const Hud = ({ onOpenSettings, isBoardHeld }: IHudBarProps) => {
  const { gameState } = useGameStore();
  const board = useRef(gameState);
  if (!isBoardHeld) board.current = gameState;

  return (
    <header className="relative z-10 flex h-16 shrink-0 items-start justify-center direction-ltr max-[350px]:justify-start">
      <Scoreboard
        scores={board.current?.scores}
        round={board.current?.round ?? 1}
        holder={board.current?.currentTurn}
      />
      <div className="absolute -right-2 top-1.5">
        <SettingsButton onOpenSettings={onOpenSettings} />
      </div>
    </header>
  );
};
