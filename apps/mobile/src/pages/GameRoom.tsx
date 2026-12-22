import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { useGameControls, useSocket } from '@gol-ya-pooch/frontend/hooks';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { Events, IObjectLocation, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { CSSProperties, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useParams } from 'wouter';

import roomImage from '../assets/room.webp';
import { playEffect } from '../audio';
import { ActionDock } from '../components/ActionDock';
import { CoinToss } from '../components/CoinToss';
import { ConnectionGuard } from '../components/ConnectionGuard';
import { GameButton } from '../components/GameButton';
import { GameOver } from '../components/GameOver';
import { TablePosition } from '../components/HandSprite';
import { Hud } from '../components/Hud';
import { Invite } from '../components/Invite';
import { LeaveConfirm } from '../components/LeaveConfirm';
import { PauseBanner } from '../components/PauseBanner';
import { Reveal } from '../components/Reveal';
import { Seat } from '../components/Seat';
import { TeamPicker } from '../components/TeamPicker';
import { useGameEffects } from '../hooks/useGameEffects';
import { usePresence } from '../hooks/usePresence';
import { SCENE_OUT } from '../motion';
import { setMatchAwake } from '../native';
import { pushBackHandler } from '../native/back';
import { vibrate } from '../settings';
import { isShortCode, normalizeCode } from '../utils/roomCode';

// How tall the people across the table are, by the size of their team.
const RIVAL_HEIGHTS: Record<number, string> = {
  1: 'min(15rem, calc(var(--vh) * 25))',
  2: 'min(11rem, calc(var(--vh) * 20))',
  3: 'min(7.5rem, calc(var(--vh) * 17))',
};

interface IGameRoomPageProps {
  onOpenSettings: () => void;
}

export const GameRoomPage = ({ onOpenSettings }: IGameRoomPageProps) => {
  const { isConnected } = useSocket();
  const {
    phase,
    gameState,
    emptyHands,
    requestedPlayerIdToEmptyPlay,
    playingPlayerId,
  } = useGameStore();
  const { player } = usePlayerStore();
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const { gameId } = useParams();
  const [picked, setPicked] = useState<IObjectLocation>();
  const [roomTimedOut, setRoomTimedOut] = useState(false);
  const [roomMissing, setRoomMissing] = useState(false);
  const [roomExpired, setRoomExpired] = useState(false);
  const [roomLimited, setRoomLimited] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);

  useEffect(() => {
    setRoomMissing(false);
    setRoomExpired(false);
    setRoomLimited(false);
    setRoomTimedOut(false);

    const handleMissingRoom = (err: { type?: string }) => {
      if (err?.type === 'game_not_found') setRoomMissing(true);
      if (err?.type === 'game_expired') setRoomExpired(true);
      if (err?.type === 'rate_limited') setRoomLimited(true);
    };

    socket.on(Events.GAME_EXCEPTION, handleMissingRoom);
    return () => {
      socket.off(Events.GAME_EXCEPTION, handleMissingRoom);
    };
  }, [gameId]);

  const { playHand, giveObject } = useGameControls({ silent: true });
  const { result, clearResult } = useGameEffects();
  const teamPicker = usePresence(
    phase === GamePhases.WAITING_FOR_PLAYERS,
    SCENE_OUT,
  );

  useEffect(() => setPicked(undefined), [gameState?.round]);

  useEffect(() => {
    if (gameState || roomMissing || roomExpired || roomLimited || !isConnected)
      return;

    const timer = window.setTimeout(() => setRoomTimedOut(true), 8000);
    return () => window.clearTimeout(timer);
  }, [gameState, roomMissing, roomExpired, roomLimited, isConnected, gameId]);

  const seated =
    !!player &&
    !!gameState &&
    [...gameState.teams.teamA.members, ...gameState.teams.teamB.members].some(
      ({ id }) => id === player.id,
    );

  useEffect(() => {
    const inMatch = !!gameState && phase !== GamePhases.GAME_FINISHED;
    void setMatchAwake(inMatch);
    return () => {
      void setMatchAwake(false);
    };
  }, [gameState, phase]);

  useEffect(() => {
    return pushBackHandler(() => {
      if (isLeaveOpen) {
        setIsLeaveOpen(false);
        return true;
      }
      if (
        !gameState ||
        roomMissing ||
        roomExpired ||
        roomLimited ||
        roomTimedOut ||
        !seated
      ) {
        navigate('/');
        return true;
      }
      setIsLeaveOpen(true);
      return true;
    });
  }, [
    gameState,
    isLeaveOpen,
    navigate,
    roomMissing,
    roomExpired,
    roomLimited,
    roomTimedOut,
    seated,
  ]);

  const seatsTaken = gameState
    ? gameState.teams.teamA.members.length +
      gameState.teams.teamB.members.length
    : 0;
  const roomIsFull = !!gameState && !seated && seatsTaken >= gameState.gameSize;
  const roomAlreadyStarted =
    !!gameState && !seated && gameState.phase !== 'waiting';

  if (
    !gameState &&
    (roomMissing || roomExpired || roomLimited || roomTimedOut)
  ) {
    const joinedByCode = isShortCode(normalizeCode(gameId ?? ''));
    const message = roomLimited
      ? 'mobile.code_rate'
      : roomExpired
        ? 'mobile.code_expired'
        : roomMissing
          ? joinedByCode
            ? 'mobile.code_missing'
            : 'room.not_found.message'
          : 'mobile.invite_timeout';

    return (
      <main className="poster poster-teal screen flex items-center justify-center">
        <div className="plate flex w-full max-w-sm flex-col gap-5 p-6 pb-8 text-center">
          <h1 className="display text-4xl text-[--red]">
            {t(
              roomMissing && joinedByCode
                ? 'mobile.code_missing_title'
                : 'mobile.no_table',
            )}
          </h1>
          {t(message)}
          <GameButton onClick={() => navigate('/')}>
            {t('mobile.back_home')}
          </GameButton>
        </div>
      </main>
    );
  }

  if (roomIsFull || roomAlreadyStarted) {
    return (
      <main className="poster poster-teal screen flex items-center justify-center">
        <div className="plate flex w-full max-w-sm flex-col gap-5 p-6 pb-8 text-center">
          <h1 className="display text-4xl text-[--red]">
            {t(roomIsFull ? 'mobile.table_full' : 'mobile.table_started')}
          </h1>
          {t(
            roomIsFull ? 'mobile.table_full_hint' : 'mobile.table_started_hint',
          )}
          <GameButton onClick={() => navigate('/')}>
            {t('mobile.back_home')}
          </GameButton>
        </div>
      </main>
    );
  }

  if (!gameState) {
    return (
      <main className="poster poster-teal screen flex items-center justify-center">
        <p className="display stroke text-2xl">{t('mobile.joining_table')}</p>
      </main>
    );
  }

  const myTeam: TeamNames = player?.team ?? 'teamA';
  const opponentTeam: TeamNames = myTeam === 'teamA' ? 'teamB' : 'teamA';
  const seatsPerTeam = (gameState?.gameSize ?? 2) / 2;
  const mates = gameState?.teams[myTeam].members ?? [];
  const opponents = gameState?.teams[opponentTeam].members ?? [];

  const isPlaying = phase === GamePhases.PLAYING;
  const isGuessing = isPlaying && gameState?.currentTurn === opponentTeam;
  const shouldPlayEmpty =
    isPlaying &&
    gameState?.currentTurn === myTeam &&
    requestedPlayerIdToEmptyPlay === player?.id &&
    playingPlayerId !== player?.id;

  const isCalledEmpty = ({ playerId, hand }: IObjectLocation) =>
    [hand, 'both'].includes(emptyHands?.[playerId] ?? '');
  // A teammate can call the picked hand empty at any moment.
  const target =
    isGuessing && picked && !isCalledEmpty(picked) ? picked : undefined;
  const opponentId =
    target?.playerId ?? (opponents.length === 1 ? opponents[0].id : undefined);

  const isWaitingForPlayers =
    phase === GamePhases.WAITING_FOR_READY &&
    !!gameState &&
    mates.length + opponents.length < gameState.gameSize;

  let mode = 'rest';
  if (isGuessing) mode = 'guess';
  else if (shouldPlayEmpty) mode = 'hide';

  const renderSeats = (team: TeamNames, position: TablePosition) => {
    const members = position === 'top' ? [...opponents].reverse() : mates;

    return (
      <div
        data-row={position}
        className={clsx(
          'seat-row grid justify-center gap-x-1 direction-rtl',
          position === 'top' ? 'seat-row-far' : 'seat-row-near',
        )}
        style={{
          gridTemplateColumns: `repeat(${seatsPerTeam}, minmax(0, 18rem))`,
        }}
      >
        {Array.from({ length: seatsPerTeam }).map((_, index) => {
          const member = members[index];
          const isMe = !!member && member.id === player?.id;

          return (
            <Seat
              key={member?.id ?? `empty-${index}`}
              member={member}
              team={team}
              position={position}
              index={index}
              targetHand={
                member && target?.playerId === member.id
                  ? target.hand
                  : undefined
              }
              canPickHand={(hand) => {
                if (!member) return false;
                if (position === 'top') {
                  return (
                    isGuessing && !isCalledEmpty({ playerId: member.id, hand })
                  );
                }
                return isMe && shouldPlayEmpty && !!player?.objectLocation;
              }}
              onPickHand={(hand) => {
                if (!member) return;
                playEffect('select');
                vibrate(15);
                if (isMe) playHand(hand);
                else setPicked({ playerId: member.id, hand });
              }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <main
      className="screen table-scene overflow-hidden"
      data-mode={mode}
      style={
        {
          '--rival': RIVAL_HEIGHTS[seatsPerTeam],
          '--dock-reserve':
            phase === GamePhases.WAITING_FOR_READY ? '5.4rem' : '8.6rem',
        } as CSSProperties
      }
    >
      <img src={roomImage} alt="" className="room" />
      {renderSeats(opponentTeam, 'top')}
      {isWaitingForPlayers && (
        <div className="invite-slot">
          <Invite roomId={gameState.gameId} roomCode={gameState.roomCode} />
        </div>
      )}
      {renderSeats(myTeam, 'bottom')}
      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-md flex-col">
        <div className="pointer-events-auto">
          <Hud onOpenSettings={onOpenSettings} isBoardHeld={!!result} />
        </div>
        <div className="min-h-0 flex-1" />
        <div
          className={clsx(
            'dock pointer-events-auto relative z-10 mt-2 flex flex-col justify-center gap-1.5',
            phase === GamePhases.WAITING_FOR_READY
              ? 'min-h-16'
              : 'min-h-[7.75rem]',
          )}
        >
          <ActionDock
            target={target}
            opponentId={opponentId}
            shouldPlayEmpty={shouldPlayEmpty}
            playHand={playHand}
            giveObject={giveObject}
          />
        </div>
      </div>

      <span className="light light-guess" aria-hidden />
      <span className="light light-hide" aria-hidden />

      {teamPicker.isMounted && <TeamPicker isLeaving={teamPicker.isLeaving} />}
      {phase === GamePhases.FLIPPING_COIN && <CoinToss />}
      {result && (
        <Reveal
          key={result.gameState.round}
          result={result}
          onDone={clearResult}
        />
      )}
      {phase === GamePhases.GAME_FINISHED && <GameOver />}
      {phase !== GamePhases.GAME_FINISHED && <PauseBanner />}
      <ConnectionGuard />
      {isLeaveOpen && (
        <LeaveConfirm
          onStay={() => setIsLeaveOpen(false)}
          onLeave={() => {
            setIsLeaveOpen(false);
            navigate('/');
          }}
        />
      )}
    </main>
  );
};
