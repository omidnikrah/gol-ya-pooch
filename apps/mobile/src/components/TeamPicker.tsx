import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { newActionId, request, socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import { Events, PrivatePlayerData, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { playEffect } from '../audio';
import { vibrate } from '../settings';
import { GameButton } from './GameButton';
import { TEAMS } from './teams';

export const TeamPicker = ({ isLeaving }: { isLeaving: boolean }) => {
  const [selected, setSelected] = useState<TeamNames>();
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { gameState } = useGameStore();
  const { t } = useTranslation();

  useEffect(() => {
    const handleJoined = (player: PrivatePlayerData) => {
      usePlayerStore.getState().setPlayerData(player);
      useGameStore.getState().setGamePhase(GamePhases.WAITING_FOR_READY);
    };
    socket.on(Events.PLAYER_JOINED, handleJoined);
    return () => {
      socket.off(Events.PLAYER_JOINED, handleJoined);
    };
  }, []);

  if (!gameState) return null;

  const { gameId, gameSize, teams } = gameState;
  const isFull = (team: TeamNames) =>
    teams[team].members.length >= gameSize / 2;

  const handleJoin = async () => {
    setIsLoading(true);
    setNotice(null);
    trackEvent('join-by-link', { size: gameSize });
    const ack = await request(Events.JOIN_GAME_ROOM, {
      gameId,
      gameSize,
      team: selected,
      actionId: newActionId(),
    });
    setIsLoading(false);
    if (ack.ok) return;
    const { type } = ack.error;
    setNotice(
      type === 'team_full'
        ? 'mobile.team_full'
        : type === 'game_started'
          ? 'mobile.table_started'
          : type === 'offline'
            ? 'mobile.offline'
            : type === 'timeout'
              ? 'mobile.slow_network'
              : 'mobile.try_again',
    );
  };

  return (
    <div
      className={clsx(
        'fixed inset-0 z-20 flex flex-col',
        isLeaving && 'pointer-events-none',
      )}
    >
      {(['teamA', 'teamB'] as const).map((team) => {
        const { color, emblem } = TEAMS[team];
        const isSelected = selected === team;

        return (
          <button
            key={team}
            type="button"
            disabled={isFull(team)}
            aria-pressed={isSelected}
            onClick={() => {
              playEffect('select');
              vibrate(20);
              setSelected(team);
            }}
            className={clsx(
              'team-half poster direction-ltr relative flex min-h-0 basis-0 items-center justify-center gap-4 px-5',
              `poster-${color}`,
              team === 'teamA' ? 'pt-12' : 'flex-row-reverse pb-24',
              isSelected ? 'grow-[1.7]' : 'grow',
              isLeaving && (team === 'teamA' ? 'door-up' : 'door-down'),
            )}
          >
            <span className={clsx('hand shrink-0', isSelected && 'scale-125')}>
              <img
                src={emblem}
                alt=""
                className={clsx('w-28', team === 'teamB' && '-scale-x-100')}
              />
            </span>
            <span className="relative flex flex-col items-center gap-2 ">
              <span className="sign text-5xl">{t(`mobile.${team}`)}</span>
              <span className="text-sm font-extra-bold">
                {t(isFull(team) ? 'mobile.team_full' : `mobile.${team}_motto`)}
              </span>
              {/* A stone for every taken seat, an empty ring for a free one. */}
              <span className="flex gap-1.5">
                {Array.from({ length: gameSize / 2 }).map((_, index) => (
                  <span
                    key={index}
                    className={clsx(
                      'size-4 rounded-full border-[3px]',
                      index < teams[team].members.length
                        ? 'border-[--ink] bg-[--cream]'
                        : 'border-[--cream]',
                    )}
                  />
                ))}
              </span>
            </span>
            {/* Dims the other team, an animated filter would repaint the poster. */}
            <span
              className={clsx(
                'team-dim pointer-events-none absolute inset-0 bg-[--ink]',
                selected && !isSelected ? 'opacity-50' : 'opacity-0',
              )}
            />
          </button>
        );
      })}
      <h2
        className={clsx(
          'display stroke pointer-events-none absolute left-1/2 top-[max(1rem,env(safe-area-inset-top))] w-max -translate-x-1/2 -rotate-2 text-2xl',
          isLeaving && 'fade-out',
        )}
      >
        {t('mobile.pick_team')}
      </h2>
      <GameButton
        className={clsx(
          'absolute inset-x-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] !min-h-16 !text-2xl',
          isLeaving && 'fade-out',
        )}
        disabled={!selected || isLoading}
        onClick={handleJoin}
      >
        {t('mobile.join')}
      </GameButton>
      {notice && (
        <p
          role="alert"
          className="display stroke pointer-events-none absolute inset-x-5 bottom-[calc(max(1.25rem,env(safe-area-inset-bottom))+4.6rem)] text-center text-lg"
        >
          {t(notice)}
        </p>
      )}
    </div>
  );
};
