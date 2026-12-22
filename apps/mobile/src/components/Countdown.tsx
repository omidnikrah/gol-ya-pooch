import clsx from 'clsx';
import { CSSProperties, useMemo } from 'react';

import { useNumber } from '../hooks/useNumber';

interface ICountdownProps {
  seconds: number;
  endsAt: number;
  className?: string;
  label: string;
}

export const Countdown = ({
  seconds,
  endsAt,
  className,
  label,
}: ICountdownProps) => {
  const formatNumber = useNumber();
  const duration = useMemo(() => Math.max(0, endsAt - Date.now()), [endsAt]);

  return (
    <span
      role="timer"
      aria-label={label}
      className={clsx(
        'countdown relative inline-flex size-11 shrink-0',
        className,
      )}
    >
      <svg
        viewBox="0 0 44 44"
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        <circle
          cx="22"
          cy="22"
          r="18"
          fill="var(--cream)"
          stroke="var(--ink)"
          strokeWidth="5"
        />
        <circle
          key={endsAt}
          cx="22"
          cy="22"
          r="18"
          fill="none"
          stroke="var(--red)"
          strokeWidth="4"
          pathLength={100}
          className="countdown-ring"
          style={{ '--countdown': `${duration}ms` } as CSSProperties}
        />
      </svg>
      <span className="display relative m-auto pt-1 text-lg leading-none text-[--ink]">
        {formatNumber(seconds)}
      </span>
    </span>
  );
};
