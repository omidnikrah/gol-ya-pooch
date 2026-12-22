import { registerPlugin } from '@capacitor/core';

export interface GameNativePlugin {
  setKeepAwake(options: { enabled: boolean }): Promise<void>;
  hideSplashOverlay(): Promise<void>;
  setLanguage(options: { language: 'fa' | 'en' }): Promise<void>;
  copyText(options: { text: string }): Promise<void>;
}

export const GameNative = registerPlugin<GameNativePlugin>('GameNative');
