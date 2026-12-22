import { newActionId, request } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { Events, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import teaImage from '../assets/tea.svg?url';
import { duckMusic, playEffect } from '../audio';
import { irisAt } from '../motion';
import { vibrate } from '../settings';
import { GameButton } from './GameButton';
import { HandSprite } from './HandSprite';
import { Scoreboard } from './Hud';
import { TEAMS } from './teams';

export const GameOver = () => {
  const { finishGameResult, gameState } = useGameStore();
  const { player } = usePlayerStore();
  const [, navigate] = useLocation();
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(false);
  const [rematchFailed, setRematchFailed] = useState(false);
  const hasWon = finishGameResult?.winnerTeam === player?.team;
  const isForfeit = finishGameResult?.reason === 'player_left';
  const votes = gameState?.rematchVotes ?? [];
  const hasVoted = !!player && votes.includes(player.id);
  const othersAsked = votes.some((id) => id !== player?.id);
  const canRematch =
    !!gameState &&
    [...gameState.teams.teamA.members, ...gameState.teams.teamB.members].some(
      (m) => m.id === player?.id,
    );

  const askRematch = async () => {
    setIsAsking(true);
    setRematchFailed(false);
    const ack = await request(Events.GAME_REMATCH, { actionId: newActionId() });
    setIsAsking(false);
    if (!ack.ok) setRematchFailed(true);
  };

  useEffect(() => {
    duckMusic(4500);
    playEffect(hasWon ? 'victory' : 'defeat');
    vibrate(hasWon ? [60, 60, 60, 60, 250] : 300);
  }, []);

  if (!finishGameResult) return null;

  const myTeam: TeamNames = player?.team ?? 'teamA';

  return (
    <div
      className={clsx(
        'poster poster-in fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 overflow-hidden p-5',
        hasWon ? 'poster-saffron' : 'poster-ink',
      )}
      style={irisAt()}
    >
      {hasWon ? (
        // Both hands come up open, the gol held high.
        <div className="rise relative flex items-end justify-center direction-ltr ![animation-delay:100ms]">
          {(['left', 'right'] as const).map((hand) => (
            <span key={hand} className="hand-idle w-28">
              <HandSprite
                team={myTeam}
                position="bottom"
                hand={hand}
                isOpen
                hasGol={hand === 'right'}
              />
            </span>
          ))}
          <img
            src={TEAMS[myTeam].emblem}
            alt=""
            className="slam absolute -top-6 w-28 ![animation-delay:260ms]"
          />
        </div>
      ) : (
        // Somebody's tea went over.
        <img src={teaImage} alt="" className="topple my-2 w-28 brightness-90" />
      )}
      <h2
        className={clsx(
          'slam sign -rotate-3 text-8xl',
          hasWon ? '![animation-delay:160ms]' : '![animation-delay:520ms]',
        )}
      >
        {t(hasWon ? 'mobile.victory' : 'mobile.defeat')}
      </h2>
      <p className="rise display stroke stroke-red -rotate-1 text-2xl ![animation-delay:380ms]">
        {t(
          isForfeit
            ? hasWon
              ? 'mobile.forfeit_win_line'
              : 'mobile.forfeit_loss_line'
            : hasWon
              ? 'mobile.victory_line'
              : 'mobile.defeat_line',
        )}
      </p>
      <div className="rise ![animation-delay:300ms]">
        <Scoreboard scores={finishGameResult.finalScores} />
      </div>
      <div className="rise mt-2 flex w-full max-w-xs flex-col gap-2 ![animation-delay:460ms]">
        {canRematch &&
          (hasVoted ? (
            <p role="status" className="display stroke self-center text-xl">
              {t('mobile.rematch_waiting')}
            </p>
          ) : (
            <>
              {othersAsked && (
                <p
                  role="status"
                  className="display stroke stroke-red self-center text-xl"
                >
                  {t('mobile.rematch_offered')}
                </p>
              )}
              <GameButton
                color={hasWon ? 'red' : 'saffron'}
                className="!text-2xl"
                disabled={isAsking}
                onClick={askRematch}
              >
                {t('mobile.rematch')}
              </GameButton>
            </>
          ))}
        {rematchFailed && (
          <p role="alert" className="self-center text-sm">
            {t('mobile.try_again')}
          </p>
        )}
        <GameButton color="wood" onClick={() => navigate('/')}>
          {t('mobile.back_home')}
        </GameButton>
      </div>
    </div>
  );
};
