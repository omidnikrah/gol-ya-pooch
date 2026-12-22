import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { StatusBar } from '@capacitor/status-bar';
import { GamePhases } from '@gol-ya-pooch/frontend/enums';
import { send, socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore } from '@gol-ya-pooch/frontend/stores';
import { Events } from '@gol-ya-pooch/shared';

import { pauseAudio, resumeAudio } from '../audio';
import { runBackHandlers } from './back';
import { GameNative } from './gameNative';

let started = false;
let splashHidden = false;

const hideSystemUi = async () => {
  try {
    await StatusBar.hide();
  } catch {
    // Status bar plugin is unavailable in the browser.
  }
};

export const hideNativeSplash = async () => {
  if (splashHidden || !Capacitor.isNativePlatform()) return;
  splashHidden = true;
  try {
    await GameNative.hideSplashOverlay();
  } catch {
    // The poster overlay is only present in the Android shell.
  }
};

/** Lets the native splash greet in the app's language on the next launch. */
export const saveNativeLanguage = (language: 'fa' | 'en') => {
  if (!Capacitor.isNativePlatform()) return;
  GameNative.setLanguage({ language }).catch(() => {
    // Older shells keep the Persian splash.
  });
};

export const setMatchAwake = async (enabled: boolean) => {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await GameNative.setKeepAwake({ enabled });
  } catch {
    // Keep-awake is best-effort.
  }
};

/** Native Android shell only. The browser build stays unchanged. */
export const setupNative = () => {
  if (started || !Capacitor.isNativePlatform()) return;
  started = true;

  document.documentElement.classList.add('native-android');
  void hideSystemUi();

  void App.addListener('backButton', () => {
    if (runBackHandlers()) return;
    void App.exitApp();
  });

  void App.addListener('appStateChange', ({ isActive }) => {
    send(Events.PLAYER_PRESENCE, { away: !isActive });

    if (!isActive) {
      pauseAudio();
      void setMatchAwake(false);
      return;
    }

    void hideSystemUi();
    resumeAudio();
    if (!socket.connected) socket.connect();
    const { gameState, phase } = useGameStore.getState();
    if (gameState && phase !== GamePhases.GAME_FINISHED)
      void setMatchAwake(true);
  });

  void Keyboard.addListener('keyboardWillShow', () => {
    document.documentElement.classList.add('keyboard-open');
  });
  void Keyboard.addListener('keyboardWillHide', () => {
    document.documentElement.classList.remove('keyboard-open');
    void hideSystemUi();
  });
};
