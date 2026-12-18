import clsx from 'clsx';
import { ButtonHTMLAttributes, PointerEvent, useEffect, useRef } from 'react';

import { playEffect } from '../audio';
import { vibrate } from '../settings';

// A tap is often shorter than a frame or two, the press must still show.
const MIN_PRESS = 110;

interface IGameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  color?: 'saffron' | 'red' | 'teal' | 'cream' | 'wood';
}

const feedback = () => {
  playEffect('tap');
  vibrate(12);
};

export const GameButton = ({
  color = 'saffron',
  className,
  onClick,
  ...props
}: IGameButtonProps) => {
  const pressedAt = useRef(0);
  const releaseTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(releaseTimer.current), []);

  // Straight on the element, a press must not render the whole dock again.
  const press = ({ currentTarget }: PointerEvent<HTMLButtonElement>) => {
    if (currentTarget.disabled) return;
    clearTimeout(releaseTimer.current);
    pressedAt.current = performance.now();
    currentTarget.dataset.pressed = '';
    feedback();
  };

  const release = ({ currentTarget }: PointerEvent<HTMLButtonElement>) => {
    if (currentTarget.dataset.pressed === undefined) return;
    const heldFor = performance.now() - pressedAt.current;
    releaseTimer.current = setTimeout(
      () => delete currentTarget.dataset.pressed,
      Math.max(0, MIN_PRESS - heldFor),
    );
  };

  return (
    <button
      type="button"
      className={clsx('plate game-button', `plate-${color}`, className)}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onClick={(event) => {
        // Keyboards and screen readers click without a pointer.
        if (event.detail === 0) feedback();
        onClick?.(event);
      }}
      {...props}
    />
  );
};
