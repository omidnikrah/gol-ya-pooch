import { useToast } from '@gol-ya-pooch/frontend/components/Toast';
import { usePlayWithBot } from '@gol-ya-pooch/frontend/hooks/usePlayWithBot';
import { trackEvent } from '@gol-ya-pooch/frontend/utils';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { GameButton } from './GameButton';
import { useNumber } from '../hooks/useNumber';
import { copyText } from '../native/copyText';
import { shareInvite } from '../shareInvite';
import { inviteUrl } from '../utils/invite';
import { isShortCode } from '../utils/roomCode';

interface IInviteProps {
  roomId: string;
  roomCode?: string;
}

const formatCode = (code: string, formatNumber: (value: number) => string) =>
  [...code].map((digit) => formatNumber(Number(digit))).join('');

export const Invite = ({ roomId, roomCode }: IInviteProps) => {
  const { t } = useTranslation();
  const formatNumber = useNumber();
  const { showToast } = useToast();
  const { playWithBot, isLoading } = usePlayWithBot();
  const [copied, setCopied] = useState(false);
  const shortCode = roomCode && isShortCode(roomCode) ? roomCode : null;
  // The shared link stays the room UUID. The short code travels in the message.
  const url = inviteUrl(roomId);
  const displayCode = shortCode ? formatCode(shortCode, formatNumber) : null;
  // Keep the six digits left-to-right inside the Persian share sentence.
  const text = displayCode
    ? t('mobile.share_text_code', { code: `\u2066${displayCode}\u2069` })
    : t('mobile.share_text');

  const handleShare = async () => {
    trackEvent('share-link-copy');
    const result = await shareInvite(text, url).catch(() => 'failed' as const);
    if (result === 'copied') showToast(t('share_link.copied.toast_message'));
  };

  const handleCopy = async () => {
    if (!shortCode) return;
    try {
      await copyText(shortCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast(t('mobile.code_copy_failed'));
    }
  };

  return (
    <div className="plate rise relative z-10 mx-auto flex w-full max-w-xs -rotate-1 flex-col px-5 pb-7 pt-3 text-center">
      <h2 className="display text-2xl text-[--red]">{t('mobile.invite')}</h2>
      <div className="mt-1">
        <span className="block text-xs">{t('mobile.code_label')}</span>
        {displayCode ? (
          <>
            <span className="display block text-5xl leading-none tracking-[0.12em] direction-ltr">
              {displayCode}
            </span>
            <button
              type="button"
              className="mx-auto mt-1 min-h-11 px-3 text-sm font-bold text-[--red]"
              onClick={() => void handleCopy()}
            >
              {copied ? t('mobile.code_copied') : t('mobile.code_copy')}
            </button>
          </>
        ) : (
          // Servers older than room codes send none; say so instead of hiding the slot.
          <span className="mt-1 block text-sm font-bold">
            {t('mobile.code_unavailable')}
          </span>
        )}
      </div>
      <div className="mt-3 flex gap-1.5 [&>*]:flex-1 [&>*]:!px-1">
        <GameButton onClick={handleShare}>{t('mobile.share')}</GameButton>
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
