import { useToast } from '@gol-ya-pooch/frontend/components';
import { usePlayWithBot } from '@gol-ya-pooch/frontend/hooks';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import { XMarkIcon } from '@heroicons/react/24/solid';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const BOT_OFFER_DELAY = 15000;

export const ShareGameLinkAlert = () => {
  const [isShowing, setIsShowing] = useState(true);
  const { showToast } = useToast();
  const { t } = useTranslation();
  const [isBotOfferShown, setIsBotOfferShown] = useState(false);
  const { playWithBot, isLoading: isBotGameLoading } = usePlayWithBot();

  useEffect(() => {
    const timer = setTimeout(() => setIsBotOfferShown(true), BOT_OFFER_DELAY);
    return () => clearTimeout(timer);
  }, []);

  const handleCopyGameRoomLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    trackEvent('share-link-copy');
    showToast(t('share_link.copied.toast_message'));
  };

  if (!isShowing) return null;

  return (
    <div className="fixed bottom-5 bg-white rounded-2xl p-6 flex flex-col gap-8 ltr-dir:direction-ltr ltr-dir:left-5 rtl-dir:direction-rtl rtl-dir:right-5">
      <div className="flex flex-row justify-between items-center">
        <span>{t('share_link.title')}</span>
        <button
          type="button"
          onClick={() => {
            setIsShowing(false);
          }}
        >
          <XMarkIcon width={24} height={24} />
        </button>
      </div>
      <div className="relative rounded-full bg-gray-200 flex items-center overflow-hidden">
        <span className="px-4 py-2 flex text-sm font-light">
          {window.location.href}
        </span>
        <div className="absolute ltr-dir:justify-end right-1 bg-[linear-gradient(90deg,_rgba(229,231,235,0)_0%,_rgba(229,231,235,1)_100%)] h-full w-full flex items-center">
          <button
            className="bg-white text-purple-80 px-[8px] py-[4px] rounded-full text-sm font-medium"
            type="button"
            onClick={handleCopyGameRoomLink}
          >
            {t('share_link.copy_btn')}
          </button>
        </div>
      </div>
      {isBotOfferShown && (
        <button
          className="bg-purple-80 text-white px-4 py-2 rounded-full text-sm disabled:opacity-50 disabled:cursor-progress"
          type="button"
          onClick={() => playWithBot('waiting-room')}
          disabled={isBotGameLoading}
        >
          {t('share_link.play_with_bot')}
        </button>
      )}
    </div>
  );
};
