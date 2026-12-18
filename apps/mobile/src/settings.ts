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

export const vibrate = (pattern: number | number[]) => {
  // Missing on iOS.
  if (useSettings.getState().vibration) navigator.vibrate?.(pattern);
};
