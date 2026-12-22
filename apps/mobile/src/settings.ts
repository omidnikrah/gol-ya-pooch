import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ISettings {
  music: boolean;
  effects: boolean;
  vibration: boolean;
}

export const useSettings = create(
  persist<ISettings>(() => ({ music: true, effects: true, vibration: true }), {
    name: 'mobile-settings',
  }),
);

export const toggleSetting = (key: keyof ISettings) =>
  useSettings.setState((state) => ({ [key]: !state[key] }));

const playNativeHaptic = async (pattern: number | number[]) => {
  if (Array.isArray(pattern)) {
    const duration = Math.min(
      400,
      pattern.reduce((total, step) => total + step, 0),
    );
    await Haptics.vibrate({ duration });
    return;
  }

  await Haptics.impact({
    style: pattern >= 40 ? ImpactStyle.Medium : ImpactStyle.Light,
  });
};

export const vibrate = (pattern: number | number[]) => {
  if (!useSettings.getState().vibration) return;

  if (Capacitor.isNativePlatform()) {
    void playNativeHaptic(pattern).catch(() => {
      navigator.vibrate?.(pattern);
    });
    return;
  }

  navigator.vibrate?.(pattern);
};
