import clsx from 'clsx';
import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import { GameButton } from './GameButton';
import { useNumber } from '../hooks/useNumber';
import { isShortCode, normalizeCode } from '../utils/roomCode';

const focusInput = (input: HTMLInputElement | null) => input?.focus();

interface IJoinByCodeProps {
  isLeaving?: boolean;
  onClose: () => void;
}

export const JoinByCode = ({ isLeaving, onClose }: IJoinByCodeProps) => {
  const [code, setCode] = useState('');
  const [, navigate] = useLocation();
  const { t } = useTranslation();
  const formatNumber = useNumber();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isShortCode(code)) navigate(`/game/${code}`);
  };

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={t('mobile.code_title')}
      className={clsx(
        'backdrop fixed inset-0 z-40 flex items-start justify-center bg-[#211e1a]/80 p-5 pt-[9vh]',
        isLeaving && 'leaving',
      )}
    >
      <form
        onSubmit={handleSubmit}
        className="plate dialog flex w-full max-w-sm flex-col gap-3 px-5 pb-8 pt-5 text-center"
      >
        <h2 className="display text-4xl text-[--red]">
          {t('mobile.code_title')}
        </h2>
        <p className="text-sm">{t('mobile.code_hint')}</p>
        {/* One real input, the six cards only show what is in it. */}
        <div className="relative flex gap-1.5 py-2 direction-ltr focus-within:[&>.next]:border-[--red]">
          {Array.from({ length: 6 }).map((_, index) => (
            <span
              key={index}
              aria-hidden
              className={clsx(
                'display flex h-14 flex-1 items-center justify-center border-[3px] border-[--ink] bg-white/60 pt-1 text-4xl',
                index === code.length && 'next',
              )}
            >
              {code[index] && formatNumber(Number(code[index]))}
            </span>
          ))}
          <input
            ref={focusInput}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            enterKeyHint="go"
            aria-label={t('mobile.code_label')}
            value={code}
            onChange={(event) => setCode(normalizeCode(event.target.value))}
            onPaste={(event) => {
              event.preventDefault();
              setCode(normalizeCode(event.clipboardData.getData('text')));
            }}
            className="absolute inset-0 size-full opacity-0"
          />
        </div>
        <GameButton type="submit" disabled={!isShortCode(code)}>
          {t('mobile.code_join')}
        </GameButton>
        <GameButton color="wood" onClick={onClose}>
          {t('mobile.close')}
        </GameButton>
      </form>
    </div>
  );
};
