import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { DeadlineType } from '@gol-ya-pooch/shared';
import { useEffect, useState } from 'react';

export const useDeadline = (type: DeadlineType) => {
  const { gameState } = useGameStore();
  const deadline = gameState?.deadline;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    setEndsAt(deadline?.type === type ? Date.now() + deadline.endsInMs : null);
  }, [deadline, type]);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (endsAt === null) return null;
  return {
    seconds: Math.max(0, Math.ceil((endsAt - now) / 1000)),
    total: deadline?.endsInMs ?? 0,
    endsAt,
  };
};
