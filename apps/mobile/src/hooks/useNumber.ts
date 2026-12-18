import { convertToPersianNumbers } from '@gol-ya-pooch/frontend/utils';
import { useTranslation } from 'react-i18next';

export const useNumber = () => {
  const { i18n } = useTranslation();
  return (value: number) =>
    i18n.language === 'fa' ? convertToPersianNumbers(value) : String(value);
};
