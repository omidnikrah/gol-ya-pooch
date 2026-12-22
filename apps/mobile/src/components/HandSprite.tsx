import { HandPosition, TeamNames } from '@gol-ya-pooch/shared';
import clsx from 'clsx';
import { useRef } from 'react';

import golImage from '../assets/gol.svg?url';
import blueBottomClosed from '../assets/hands/blue-bottom-closed.webp';
import blueBottomOpen from '../assets/hands/blue-bottom-open.webp';
import blueTopClosed from '../assets/hands/blue-top-closed.webp';
import blueTopOpen from '../assets/hands/blue-top-open.webp';
import redBottomClosed from '../assets/hands/red-bottom-closed.webp';
import redBottomOpen from '../assets/hands/red-bottom-open.webp';
import redTopClosed from '../assets/hands/red-top-closed.webp';
import redTopOpen from '../assets/hands/red-top-open.webp';

export type TablePosition = 'top' | 'bottom';

const SPRITES = {
  teamA: {
    top: { closed: blueTopClosed, open: blueTopOpen },
    bottom: { closed: blueBottomClosed, open: blueBottomOpen },
  },
  teamB: {
    top: { closed: redTopClosed, open: redTopOpen },
    bottom: { closed: redBottomClosed, open: redBottomOpen },
  },
};

// A fist shown for the first time mid-game would stall a frame to decode.
Object.values(SPRITES)
  .flatMap((team) => Object.values(team))
  .flatMap((pose) => Object.values(pose))
  .forEach((src) => {
    const image = new Image();
    image.src = src;
    image.decode().catch(() => undefined);
  });

interface IHandSpriteProps {
  team: TeamNames;
  position: TablePosition;
  hand: HandPosition;
  isOpen: boolean;
  hasGol?: boolean;
}

/** Opponents sit across the table, so their left hand is on our right. */
export const isOnScreenLeft = (hand: HandPosition, position: TablePosition) =>
  (hand === 'left') === (position === 'bottom');

export const HandSprite = ({
  team,
  position,
  hand,
  isOpen,
  hasGol,
}: IHandSpriteProps) => {
  const sprites = SPRITES[team][position];
  // Only a change is animated, not how the hand first sits on the table.
  const lastIsOpen = useRef(isOpen);
  const hasMoved = useRef(false);
  if (lastIsOpen.current !== isOpen) {
    lastIsOpen.current = isOpen;
    hasMoved.current = true;
  }

  return (
    <span
      className={clsx('relative block aspect-[240/290] w-full', {
        'hand-opens': hasMoved.current && isOpen,
        'hand-closes': hasMoved.current && !isOpen,
      })}
    >
      <span
        className={clsx('hand-shadow absolute inset-x-[16%] h-[24%]', {
          'bottom-[-3%]': position === 'bottom',
          'top-[56%]': position === 'top' && !isOpen,
          'top-[74%]': position === 'top' && isOpen,
        })}
      />
      {/* The sprites are the hand on the left side of the screen. */}
      <span
        className={clsx('absolute inset-0', {
          '-scale-x-100': !isOnScreenLeft(hand, position),
        })}
      >
        <img
          src={sprites.closed}
          alt=""
          draggable={false}
          className={clsx('absolute inset-0 h-full w-full', {
            'opacity-0': isOpen,
          })}
        />
        <img
          src={sprites.open}
          alt=""
          draggable={false}
          className={clsx('absolute inset-0 h-full w-full', {
            'opacity-0': !isOpen,
          })}
        />
      </span>
      {hasGol && (
        <img
          src={golImage}
          alt=""
          draggable={false}
          className={clsx('gol-in absolute left-[39%] w-[22%]', {
            'top-[46%]': position === 'bottom',
            'top-[44%]': position === 'top',
          })}
        />
      )}
    </span>
  );
};
