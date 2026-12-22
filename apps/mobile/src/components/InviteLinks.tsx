import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { socket } from '@gol-ya-pooch/frontend/services';
import { useGameStore, usePlayerStore } from '@gol-ya-pooch/frontend/stores';
import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';

import { claimInvite, roomIdFromInviteUrl } from '../utils/invite';

const SESSION_WAIT_MS = 8000;

const waitForSession = () =>
  new Promise<void>((resolve) => {
    if (socket.connected) {
      resolve();
      return;
    }

    const timer = window.setTimeout(() => {
      socket.off('connect', onConnect);
      resolve();
    }, SESSION_WAIT_MS);

    const onConnect = () => {
      window.clearTimeout(timer);
      resolve();
    };

    socket.once('connect', onConnect);
  });

let settleLaunch: () => void;

/** Resolves once a cold-start invite has been routed, or there was none. */
export const launchRouted = new Promise<void>((resolve) => {
  settleLaunch = resolve;
});

const leaveCurrentRoom = () => {
  if (!useGameStore.getState().gameState && !usePlayerStore.getState().player) {
    return;
  }

  socket.disconnect().connect();
  useGameStore.setState(useGameStore.getInitialState(), true);
  usePlayerStore.setState({ player: null });
};

/** Opens the existing /game/:id join flow from a cold or warm App Link. */
export const InviteLinks = () => {
  const [location, navigate] = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let cancelled = false;

    const openInvite = async (url?: string) => {
      if (!url || cancelled) return;

      const roomId = roomIdFromInviteUrl(url);
      if (!roomId || !claimInvite(url)) return;

      await waitForSession();
      if (cancelled) return;

      const target = `/game/${roomId}`;
      const current = useGameStore.getState().gameState;
      if (
        current &&
        (locationRef.current === target ||
          current.gameId === roomId ||
          current.roomCode === roomId)
      ) {
        return;
      }

      leaveCurrentRoom();
      await waitForSession();
      if (cancelled) return;

      navigate(target);
    };

    App.getLaunchUrl()
      .then((launch) => openInvite(launch?.url))
      .finally(() => settleLaunch());
    const listener = App.addListener('appUrlOpen', ({ url }) => {
      void openInvite(url);
    });

    return () => {
      cancelled = true;
      void listener.then((handle) => handle.remove());
    };
  }, [navigate]);

  return null;
};
