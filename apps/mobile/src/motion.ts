import { HandPosition, Player } from '@gol-ya-pooch/shared';
import { CSSProperties } from 'react';

import { TablePosition } from './components/HandSprite';

// Same as --quick and --scene in styles.css.
export const QUICK = 180;
export const SCENE_OUT = 420;
// An animation starts on the frame after its timer, the unmount does not wait.
const FRAME_SLACK = 50;

/** When a scene that is unmounted at `endsAt` has to start leaving. */
export const leaveAt = (endsAt: number) => endsAt - SCENE_OUT - FRAME_SLACK;

export const findRow = (row: TablePosition) =>
  document.querySelector(`[data-row="${row}"]`);

export const findHand = (playerId: Player['id'], hand: HandPosition) =>
  document.querySelector(`[data-hand="${playerId}:${hand}"]`);

/** Centres .poster-in and .iris-out on an element, or a bit above the middle. */
export const irisAt = (element?: Element | null): CSSProperties => {
  const { innerWidth: width, innerHeight: height } = window;
  const rect = element?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : width / 2;
  const y = rect ? rect.top + rect.height / 2 : height * 0.4;

  return {
    '--origin': `${x}px ${y}px`,
    '--reach': `${Math.hypot(Math.max(x, width - x), Math.max(y, height - y))}px`,
  } as CSSProperties;
};
