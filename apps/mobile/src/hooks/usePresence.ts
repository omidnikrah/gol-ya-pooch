import { useEffect, useState } from 'react';

/** Keeps something on screen for `exitMs` after it is hidden, to animate out. */
export const usePresence = (isShown: boolean, exitMs: number) => {
  const [isMounted, setIsMounted] = useState(isShown);

  useEffect(() => {
    if (isShown) {
      setIsMounted(true);
      return;
    }
    const timer = setTimeout(() => setIsMounted(false), exitMs);
    return () => clearTimeout(timer);
  }, [isShown, exitMs]);

  return {
    isMounted: isShown || isMounted,
    isLeaving: !isShown && isMounted,
  };
};
