import { usePlayWithBot } from '@gol-ya-pooch/frontend/hooks';
import { useTranslation } from 'react-i18next';

export const PlayWithBotOption = () => {
  const { playWithBot, isLoading } = usePlayWithBot();
  const { t } = useTranslation();

  return (
    <>
      <div className="flex items-center gap-3 my-6 text-sm text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        {t('join_game.modal.or')}
        <span className="h-px flex-1 bg-gray-200" />
      </div>
      <button
        className="px-8 py-2 border-2 border-secondary text-secondary rounded-full hover:bg-secondary hover:text-white transition-colors disabled:opacity-50 disabled:cursor-progress"
        type="button"
        onClick={() => playWithBot('home')}
        disabled={isLoading}
      >
        {t('join_game.modal.play_with_bot_btn')}
      </button>
    </>
  );
};
