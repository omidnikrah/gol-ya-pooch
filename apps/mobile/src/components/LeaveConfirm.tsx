import { useTranslation } from 'react-i18next';

import { GameButton } from './GameButton';

interface ILeaveConfirmProps {
  onStay: () => void;
  onLeave: () => void;
}

export const LeaveConfirm = ({ onStay, onLeave }: ILeaveConfirmProps) => {
  const { t } = useTranslation();

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={t('mobile.leave_confirm')}
      className="backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#211e1a]/80 p-5"
    >
      <div className="plate dialog flex w-full max-w-sm flex-col gap-4 px-6 pb-8 pt-6 text-center">
        <h2 className="display text-4xl text-[--red]">
          {t('mobile.leave_confirm')}
        </h2>
        <p>{t('mobile.leave_hint')}</p>
        <GameButton onClick={onStay}>{t('mobile.stay')}</GameButton>
        <GameButton color="red" onClick={onLeave}>
          {t('mobile.leave')}
        </GameButton>
      </div>
    </div>
  );
};
