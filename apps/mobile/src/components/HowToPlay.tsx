import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { playEffect } from '../audio';
import { GameButton } from './GameButton';
import { HandSprite } from './HandSprite';
import { TEAMS } from './teams';

const SEEN_KEY = 'mobile-rules-seen';

export const hasSeenRules = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
};

export const markRulesSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Private mode: it just shows again next time.
  }
};

const CARDS = [
  { key: 'hide', color: 'teal', open: [false, false] },
  { key: 'guess', color: 'saffron', open: [true, false] },
  { key: 'empty', color: 'red', open: [false, false] },
] as const;

interface IHowToPlayProps {
  isLeaving?: boolean;
  onClose: () => void;
}

export const HowToPlay = ({ isLeaving, onClose }: IHowToPlayProps) => {
  const [index, setIndex] = useState(0);
  const { t } = useTranslation();
  const card = CARDS[index];
  const isLast = index === CARDS.length - 1;

  const go = (next: number) => {
    playEffect('tap');
    setIndex(next);
  };

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={t('mobile.rules_title')}
      className={clsx(
        'backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#211e1a]/80 p-5',
        isLeaving && 'leaving',
      )}
    >
      <div
        key={card.key}
        className={`dialog poster poster-${card.color} relative flex w-full max-w-sm flex-col items-center gap-3 overflow-hidden border-[3px] border-[--ink] px-6 pb-7 pt-5 text-center`}
      >
        <p className="display stroke text-lg" aria-hidden>
          {t('mobile.rules_title')}
        </p>
        <div className="relative flex w-48 justify-center direction-ltr">
          {(['right', 'left'] as const).map((hand, i) => (
            <span key={hand} className="hand-idle w-1/2">
              <HandSprite
                team="teamA"
                position="top"
                hand={hand}
                isOpen={card.open[i]}
                hasGol={card.key === 'guess' && hand === 'right'}
              />
            </span>
          ))}
          {card.key === 'empty' && (
            <img
              src={TEAMS.teamB.emblem}
              alt=""
              className="slam absolute -right-6 -top-2 w-14 -scale-x-100"
            />
          )}
        </div>
        <h2 className="slam sign -rotate-2 text-5xl !leading-[1.15]">
          {t(`mobile.rules_${card.key}_title`)}
        </h2>
        <p className="plate px-4 pb-3 pt-2.5 text-start text-[0.95rem] leading-relaxed text-[--ink]">
          {t(`mobile.rules_${card.key}`)}
        </p>
        <div className="flex gap-2" aria-hidden>
          {CARDS.map((c, i) => (
            <span
              key={c.key}
              className={clsx(
                'size-3 rounded-full border-[3px] border-[--ink]',
                i === index ? 'bg-[--cream]' : 'bg-transparent',
              )}
            />
          ))}
        </div>
        <div className="flex w-full gap-2 [&>*]:flex-1">
          {index > 0 && (
            <GameButton color="wood" onClick={() => go(index - 1)}>
              {t('mobile.rules_back')}
            </GameButton>
          )}
          <GameButton
            color={isLast ? 'red' : 'cream'}
            onClick={isLast ? onClose : () => go(index + 1)}
          >
            {t(isLast ? 'mobile.rules_done' : 'mobile.rules_next')}
          </GameButton>
        </div>
        {!isLast && (
          <button
            type="button"
            className="display min-h-11 px-4 text-base underline decoration-dotted underline-offset-4"
            onClick={onClose}
          >
            {t('mobile.rules_skip')}
          </button>
        )}
      </div>
    </div>
  );
};
