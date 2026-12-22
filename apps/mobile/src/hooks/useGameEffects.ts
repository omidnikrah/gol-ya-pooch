import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { Events } from '@gol-ya-pooch/shared';
import { useEffect, useState } from 'react';

import { playEffect } from '../audio';
import { IGuessResult, REVEAL_DURATION } from '../components/Reveal';
import { vibrate } from '../settings';

/** Turns server events into sound, vibration and the reveal scene. */
export const useGameEffects = () => {
  const [result, setResult] = useState<IGuessResult | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let revealEndsAt = 0;

    const handleEvent = (event: string, payload: unknown) => {
      switch (event) {
        case Events.PLAYER_JOINED:
        case Events.GAME_ROOM_JOINED:
          playEffect('join');
          break;
        case Events.PLAYER_READY_CONFIRMED:
          playEffect('ready');
          break;
        case Events.PLAYER_RECEIVE_OBJECT:
          // Would give the coin toss away.
          if (useGameStore.getState().phase === GamePhases.FLIPPING_COIN) break;
          timer = setTimeout(
            () => playEffect('receive'),
            Math.max(0, revealEndsAt - Date.now()),
          );
          break;
        case Events.REQUEST_EMPTY_PLAY:
          if (payload === usePlayerStore.getState().player?.id) {
            playEffect('alert');
            vibrate([60, 60, 60, 60, 60]);
          } else {
            playEffect('whoosh');
          }
          break;
        case Events.PLAYER_PLAYING:
          playEffect('shuffle');
          break;
        case Events.PLAYER_FILL_HAND:
          playEffect('whoosh');
          break;
        case Events.PLAYER_EMPTY_HAND:
          playEffect('openHand');
          break;
        case Events.REACH_EMPTY_PLAYS_LIMIT:
          playEffect('deny');
          break;
        case Events.GUESS_LOCATION_RESULT:
          revealEndsAt = Date.now() + REVEAL_DURATION;
          setResult(payload as IGuessResult);
          break;
        case Events.GAME_FINISHED:
          setResult(null);
          break;
      }
    };

    // The shared hooks remove every listener of an event when they clean up,
    // a catch-all listener is not affected by that.
    socket.onAny(handleEvent);
    return () => {
      clearTimeout(timer);
      socket.offAny(handleEvent);
    };
  }, []);

  return { result, clearResult: () => setResult(null) };
};
