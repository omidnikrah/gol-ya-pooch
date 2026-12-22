import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

import { copyText } from './native/copyText';

/** Opens the Android Sharesheet when packaged, otherwise the web share sheet. */
export const shareInvite = async (text: string, url: string) => {
  const payload = `${text}\n${url}`;

  if (Capacitor.isNativePlatform()) {
    try {
      // One message keeps the Persian line above the link. Passing url as well
      // makes Android append it on the same line.
      await Share.share({ title: text, text: payload, dialogTitle: text });
      return 'shared' as const;
    } catch (error) {
      // Closing the sheet is not a failure, so do not copy behind their back.
      if (/cancel/i.test(String(error))) return 'shared' as const;
      await copyText(payload);
      return 'copied' as const;
    }
  }

  if (navigator.share) {
    // Rejects when the user closes the share sheet, nothing to handle.
    await navigator.share({ text, url }).catch(() => undefined);
    return 'shared' as const;
  }

  await copyText(payload);
  return 'copied' as const;
};
