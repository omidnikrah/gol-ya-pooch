import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { usePlayWithBot } from '@gol-ya-pooch/frontend/hooks/usePlayWithBot';
import { useSocket } from '@gol-ya-pooch/frontend/hooks/useSocket';
import { newActionId, request, socket } from '@gol-ya-pooch/frontend/services';
import {
  leaveTable,
  useGameStore,
  usePlayerStore,
} from '@gol-ya-pooch/frontend/stores';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import {
  Events,
  gameSize,
  PrivatePlayerData,
  PublicGameState,
} from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { CSSProperties, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import cafeImage from '../assets/cafe.webp';
import ringImage from '../assets/ring.svg?url';
import { playEffect } from '../audio';
import { GameButton } from '../components/GameButton';
import { HandSprite } from '../components/HandSprite';
import { SettingsButton } from '../components/Hud';
import { JoinByCode } from '../components/JoinByCode';
import { Logo } from '../components/Splash';
import { useNumber } from '../hooks/useNumber';
import { usePresence } from '../hooks/usePresence';
import { QUICK } from '../motion';
import { pushBackHandler } from '../native/back';

const noticeFor = (type: string) =>
  type === 'offline'
    ? 'mobile.offline'
    : type === 'timeout'
      ? 'mobile.slow_network'
      : type === 'rate_limited'
        ? 'mobile.code_rate'
        : 'mobile.try_again';

interface IHomePageProps {
  onOpenSettings: () => void;
  onOpenRules: () => void;
}

export const HomePage = ({ onOpenSettings, onOpenRules }: IHomePageProps) => {
  const [selectedGameSize, setSelectedGameSize] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [isCodeOpen, setIsCodeOpen] = useState(false);
  const codeDialog = usePresence(isCodeOpen, QUICK);
  const [, navigate] = useLocation();
  const { isConnected } = useSocket();
  const [notice, setNotice] = useState<string | null>(null);
  const {
    playWithBot,
    isLoading: isBotLoading,
    error: botError,
  } = usePlayWithBot();
  const formatNumber = useNumber();
  const { t } = useTranslation();

  useEffect(() => {
    if (useGameStore.getState().gameState) leaveTable();

    const enterRoom = (room: PublicGameState) => {
      useGameStore.getState().setGameState(room);
      playEffect('join');
      navigate(`/game/${room.gameId}`);
    };
    const handleJoined = (player: PrivatePlayerData) => {
      usePlayerStore.getState().setPlayerData(player);
      useGameStore.getState().setGamePhase(GamePhases.WAITING_FOR_READY);
    };

    socket.on(Events.GAME_ROOM_CREATED, enterRoom);
    socket.on(Events.GAME_ROOM_JOINED, enterRoom);
    socket.on(Events.PLAYER_JOINED, handleJoined);

    return () => {
      socket.off(Events.GAME_ROOM_CREATED, enterRoom);
      socket.off(Events.GAME_ROOM_JOINED, enterRoom);
      socket.off(Events.PLAYER_JOINED, handleJoined);
    };
  }, []);

  useEffect(() => {
    if (botError) setNotice(noticeFor(botError));
  }, [botError]);

  useEffect(() => {
    if (!isCodeOpen) return;
    return pushBackHandler(() => {
      setIsCodeOpen(false);
      return true;
    });
  }, [isCodeOpen]);

  const isBusy = isLoading || isBotLoading;

  const start = async (event: string) => {
    setNotice(null);
    if (!isConnected) {
      setNotice('mobile.offline');
      return;
    }
    setIsLoading(true);
    const ack = await request(event, {
      gameSize: selectedGameSize,
      actionId: newActionId(),
    });
    setIsLoading(false);
    if (!ack.ok) setNotice(noticeFor(ack.error.type));
  };

  const handleJoinGame = () => {
    trackEvent('auto-join', { size: selectedGameSize });
    void start(Events.JOIN_GAME_ROOM);
  };

  const handleCreateGame = () => {
    trackEvent('create-game', { size: selectedGameSize });
    void start(Events.CREATE_GAME_ROOM);
  };

  return (
    <main className="screen overflow-hidden">
      <div className="cafe">
        <img src={cafeImage} alt="" className="size-full" />
        <div className="absolute left-1/2 top-[45.5%] flex w-[56%] -translate-x-1/2 justify-between direction-ltr">
          {(['right', 'left'] as const).map((hand) => (
            <span
              key={hand}
              className="hand-idle w-[47%]"
              style={
                {
                  '--side': hand === 'right' ? 1 : -1,
                  animationDelay: hand === 'right' ? '-1.9s' : '0s',
                } as CSSProperties
              }
            >
              <HandSprite
                team="teamA"
                position="top"
                hand={hand}
                isOpen={false}
              />
            </span>
          ))}
        </div>
      </div>
      <div className="relative mx-auto flex h-full max-w-md flex-col">
        <h1 className="flex justify-center">
          <Logo className="h-[15.5vh] -rotate-3" />
        </h1>
        <div className="absolute -right-2 top-0">
          <SettingsButton onOpenSettings={onOpenSettings} />
        </div>
        <div className="absolute -left-2 top-0">
          <button
            type="button"
            aria-label={t('mobile.rules_title')}
            className="display stroke flex size-11 items-center justify-center pt-1 text-4xl leading-none"
            onClick={() => {
              playEffect('tap');
              onOpenRules();
            }}
          >
            {t('mobile.question_mark')}
          </button>
        </div>
        <div className="mt-auto flex flex-col gap-2">
          <p
            role="status"
            className="display stroke stroke-red -rotate-2 self-center text-2xl"
          >
            {t(isConnected ? 'mobile.tagline' : 'mobile.connecting')}
          </p>
          <div className="flex justify-center gap-5">
            {gameSize.map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={selectedGameSize === size}
                className={clsx(
                  'display relative flex h-12 min-w-16 items-center justify-center gap-1 pt-1 text-sm transition-opacity',
                  selectedGameSize !== size && 'opacity-80',
                )}
                onClick={() => {
                  playEffect('tap');
                  setSelectedGameSize(size);
                }}
              >
                {selectedGameSize === size && (
                  <img
                    src={ringImage}
                    alt=""
                    className="mark absolute -inset-x-2 -inset-y-0.5 h-[3.4rem] w-[calc(100%+1rem)] max-w-none"
                  />
                )}
                <span className="text-3xl leading-none">
                  {formatNumber(size)}
                </span>
                {t('game_size.term')}
              </button>
            ))}
          </div>
          <GameButton
            className="!min-h-[4.6rem]"
            onClick={handleJoinGame}
            disabled={isBusy}
          >
            <span className="block text-[2rem] leading-none">
              {t(isBusy ? 'mobile.searching' : 'mobile.quick_match')}
            </span>
            {!isBusy && (
              <span className="block text-sm leading-tight">
                {t('mobile.quick_match_hint')}
              </span>
            )}
          </GameButton>
          <div className="flex gap-1.5 [&>*]:flex-1 [&>*]:!px-1">
            <GameButton
              color="red"
              onClick={handleCreateGame}
              disabled={isBusy}
            >
              {t('mobile.create_room')}
            </GameButton>
            <GameButton
              color="cream"
              onClick={() => setIsCodeOpen(true)}
              disabled={isBusy}
            >
              {t('mobile.join_code')}
            </GameButton>
            <GameButton
              color="teal"
              onClick={() => {
                setNotice(null);
                if (isConnected) playWithBot('home');
                else setNotice('mobile.offline');
              }}
              disabled={isBusy}
            >
              {t('mobile.bot')}
            </GameButton>
          </div>
          {notice && (
            <p
              role="alert"
              className="display stroke self-center text-center text-lg"
            >
              {t(notice)}
            </p>
          )}
        </div>
      </div>
      {codeDialog.isMounted && (
        <JoinByCode
          isLeaving={codeDialog.isLeaving}
          onClose={() => setIsCodeOpen(false)}
        />
      )}
    </main>
  );
};
