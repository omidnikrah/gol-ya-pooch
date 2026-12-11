import { useLocalStorage } from '@gol-ya-pooch/frontend/hooks';
import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import clsx from 'clsx';
import Realistic from 'react-canvas-confetti/dist/presets/realistic';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'wouter';

export const FinishGameResultModal = () => {
  const { finishGameResult } = useGameStore();
  const { t } = useTranslation();
  const [hasClickedStar, setHasClickedStar] = useLocalStorage<boolean>(
    'github_star_clicked',
    false,
  );

  if (!finishGameResult) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#351351] bg-opacity-60 backdrop-blur-sm z-20">
      <Realistic
        autorun={{ speed: 2, duration: 5000 }}
        className="z-10 absolute inset-0 w-full h-full"
      />
      <div className="w-[450px] px-8 py-16 bg-white rounded-2xl text-center z-20 relative">
        <h3 className="font-black text-2xl text-purple-80">
          <Trans
            i18nKey="game_result.winner_team"
            values={{
              teamColor: t(
                finishGameResult?.winnerTeam === 'teamA'
                  ? 'teamAColor'
                  : 'teamBColor',
              ),
            }}
            components={{
              teamColor: (
                <span
                  className={clsx({
                    'text-blue-team': finishGameResult?.winnerTeam === 'teamA',
                    'text-red-team': finishGameResult?.winnerTeam === 'teamB',
                  })}
                />
              ),
            }}
          />
        </h3>
        {!hasClickedStar && (
          <a
            className="block mt-6 text-sm text-purple-80 underline"
            href="https://github.com/omidnikrah/gol-ya-pooch"
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              setHasClickedStar(true);
              trackEvent('github-star-click');
            }}
          >
            {t('game_result.star_github')}
          </a>
        )}
        <Link
          className="bg-gray-400 text-white px-4 py-2 inline-flex rounded-full text-sm mt-8 font-light cursor-pointer"
          to="/"
        >
          {t('game_result.back_home')}
        </Link>
      </div>
    </div>
  );
};
