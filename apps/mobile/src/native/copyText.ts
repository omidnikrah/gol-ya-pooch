import { Capacitor } from '@capacitor/core';

import { GameNative } from './gameNative';

/** Copies a room code. The Android WebView often blocks the clipboard API. */
export const copyText = async (value: string) => {
  if (Capacitor.isNativePlatform()) {
    await GameNative.copyText({ text: value });
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('copy failed');
  }
};
