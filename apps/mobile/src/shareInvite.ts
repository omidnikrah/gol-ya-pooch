import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

const copyText = async (value: string) => {
  await navigator.clipboard.writeText(value);
};

/** Opens the Android Sharesheet when packaged, otherwise the web share sheet. */
export const shareInvite = async (text: string, url: string) => {
  const payload = `${text}\n${url}`;

  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({ text, url, dialogTitle: text });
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
