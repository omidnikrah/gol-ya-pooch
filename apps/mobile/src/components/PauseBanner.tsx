import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { useTranslation } from 'react-i18next';

import { Countdown } from './Countdown';
import { useDeadline } from '../hooks/useDeadline';

export const PauseBanner = () => {
  const { gameState } = useGameStore();
  const { player } = usePlayerStore();
  const clock = useDeadline('reconnect');
  const { t } = useTranslation();

  if (!clock || !gameState || !player) return null;

  const isMate = gameState.teams[player.team].members.some(
    (m) => m.id !== player.id && m.isConnected === false,
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-[calc(var(--rival-top,5rem)+0.5rem)] z-30 flex justify-center"
    >
      <div className="plate slam flex max-w-sm items-center gap-3 px-4 pb-3 pt-2.5">
        <Countdown
          seconds={clock.seconds}
          endsAt={clock.endsAt}
          label={t('mobile.paused_hint')}
        />
        <p className="text-start text-sm leading-snug">
          <span className="display block text-lg text-[--red]">
            {t(isMate ? 'mobile.paused_mate' : 'mobile.paused_rival')}
          </span>
          {t('mobile.paused_hint')}
        </p>
      </div>
    </div>
  );
};
