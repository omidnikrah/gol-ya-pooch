import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

import { changeLanguage } from '../language';
import { toggleSetting, useSettings } from '../settings';
import { GameButton } from './GameButton';
import { LeaveConfirm } from './LeaveConfirm';

const OPTIONS = ['music', 'effects', 'vibration'] as const;

interface ISettingsSheetProps {
  isLeaving?: boolean;
  onClose: () => void;
  onOpenRules: () => void;
}

export const SettingsSheet = ({
  isLeaving,
  onClose,
  onOpenRules,
}: ISettingsSheetProps) => {
  const settings = useSettings();
  const [location, navigate] = useLocation();
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const {
    t,
    i18n: { language },
  } = useTranslation();

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={t('mobile.settings')}
      className={clsx(
        'backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#211e1a]/80 p-5',
        isLeaving && 'leaving',
      )}
    >
      <div className="plate dialog flex w-full max-w-sm flex-col gap-2 px-6 pb-8 pt-5">
        <h2 className="display text-center text-4xl text-[--red]">
          {t('mobile.settings')}
        </h2>
        {OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            role="switch"
            aria-checked={settings[option]}
            className="display flex min-h-12 items-center gap-3 text-xl"
            onClick={() => toggleSetting(option)}
          >
            {t(`mobile.${option}`)}
            <span className="mt-2 flex-1 border-b-[3px] border-dotted border-[--ink] opacity-40" />
            {/* A matchbox: pushed open it is on. */}
            <span
              className={clsx(
                'flex h-8 w-16 border-[3px] border-[--ink] transition-colors direction-ltr',
                settings[option] ? 'bg-[--teal]' : 'bg-[#211e1a]/25',
              )}
            >
              <span
                className={clsx(
                  'block h-full w-1/2 border-x-[3px] border-[--ink] bg-[--saffron] transition-transform',
                  settings[option]
                    ? 'translate-x-full'
                    : 'translate-x-0 grayscale',
                )}
              />
            </span>
          </button>
        ))}
        <div className="display flex min-h-12 items-center gap-3 text-xl">
          {t('mobile.language')}
          <span className="mt-2 flex-1 border-b-[3px] border-dotted border-[--ink] opacity-40" />
          <GameButton
            color="cream"
            onClick={() => changeLanguage(language === 'fa' ? 'en' : 'fa')}
          >
            {language === 'fa' ? 'English' : 'فارسی'}
          </GameButton>
        </div>
        <GameButton color="cream" onClick={onOpenRules}>
          {t('mobile.rules_title')}
        </GameButton>
        <GameButton onClick={onClose}>{t('mobile.close')}</GameButton>
        {location !== '/' && (
          <GameButton color="red" onClick={() => setIsLeaveOpen(true)}>
            {t('mobile.leave')}
          </GameButton>
        )}
      </div>
      {isLeaveOpen && (
        <LeaveConfirm
          onStay={() => setIsLeaveOpen(false)}
          onLeave={() => {
            setIsLeaveOpen(false);
            onClose();
            navigate('/');
          }}
        />
      )}
    </div>
  );
};
