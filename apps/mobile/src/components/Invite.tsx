import { useToast } from '@gol-ya-pooch/frontend/components/Toast';
import { usePlayWithBot } from '@gol-ya-pooch/frontend/hooks/usePlayWithBot';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

import { GameButton } from './GameButton';
import { useNumber } from '../hooks/useNumber';
import { isShortCode } from '../utils/roomCode';

// Inside a packaged app the address bar is not a link anyone else can open.
const SHARE_ORIGIN = import.meta.env.VITE_SHARE_URL || window.location.origin;

interface IInviteProps {
  code: string;
}

export const Invite = ({ code }: IInviteProps) => {
  const { t } = useTranslation();
  const formatNumber = useNumber();
  const { showToast } = useToast();
  const { playWithBot, isLoading } = usePlayWithBot();
  const url = `${SHARE_ORIGIN}/game/${code}`;
  const text = t('mobile.share_text', { code });

  const handleShare = async () => {
    trackEvent('share-link-copy');

    if (navigator.share) {
      // Rejects when the user closes the share sheet, nothing to handle.
      await navigator.share({ text, url }).catch(() => undefined);
      return;
    }

    await navigator.clipboard.writeText(`${text}\n${url}`);
    showToast(t('share_link.copied.toast_message'));
  };

  // Both APIs are missing on plain http, the code still works there.
  const canShare = !!navigator.share || !!navigator.clipboard;

  return (
    <div className="plate rise relative z-10 mx-auto flex w-full max-w-xs -rotate-1 flex-col px-5 pb-7 pt-3 text-center">
      <h2 className="display text-2xl text-[--red]">{t('mobile.invite')}</h2>
      <p>
        <span className="block text-xs">{t('mobile.code_label')}</span>
        <span
          className={clsx('block select-all direction-ltr', {
            'display text-5xl leading-none tracking-[0.12em]':
              isShortCode(code),
            // Rooms of an older server have a long id.
            'truncate text-xs': !isShortCode(code),
          })}
        >
          {isShortCode(code)
            ? [...code].map((digit) => formatNumber(Number(digit))).join('')
            : code}
        </span>
      </p>
      <div className="mt-1 flex gap-1.5 [&>*]:flex-1 [&>*]:!px-1">
        {canShare && (
          <GameButton onClick={handleShare}>{t('mobile.share')}</GameButton>
        )}
        <GameButton
          color="teal"
          disabled={isLoading}
          onClick={() => playWithBot('waiting-room')}
        >
          {t('mobile.bot')}
        </GameButton>
      </div>
    </div>
  );
};
