import i18n from '@gol-ya-pooch/frontend/utils/i18n';

import { saveNativeLanguage } from './native';

// Same key and JSON format as the web app.
const STORAGE_KEY = 'lang';

// The web app decorates its texts with emoji, they do not fit printed posters.
i18n.use({
  type: 'postProcessor',
  name: 'withoutEmoji',
  process: (text: string) =>
    text
      .replace(
        /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200D|\uFE0F/gu,
        '',
      )
      .trim(),
});
i18n.options.postProcess = ['withoutEmoji'];

export const changeLanguage = (language: 'fa' | 'en') => {
  i18n.changeLanguage(language);
  document.documentElement.lang = language;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(language));
  saveNativeLanguage(language);
};

export const restoreLanguage = () =>
  changeLanguage(localStorage.getItem(STORAGE_KEY) === '"en"' ? 'en' : 'fa');
