import { Events, GameAck, SessionPayload } from '@gol-ya-pooch/shared';
import { io, Socket } from 'socket.io-client';

const TOKEN_KEY = 'gyp-session';
const ACK_TIMEOUT = 8000;

// The app keeps its seat across restarts; each browser tab is its own player.
const tokenStorage = (): Storage | null => {
  try {
    const isNative = (
      window as { Capacitor?: { isNativePlatform?: () => boolean } }
    ).Capacitor?.isNativePlatform?.();
    return isNative ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
};

export const socket: Socket = io(import.meta.env.VITE_SOCKET_SERVER_URL!, {
  withCredentials: true,
  transports: ['websocket'],
  auth: (callback) =>
    callback({ token: tokenStorage()?.getItem(TOKEN_KEY) ?? undefined }),
});

socket.on(Events.SESSION, ({ token }: SessionPayload) => {
  tokenStorage()?.setItem(TOKEN_KEY, token);
});

// Offline taps are dropped, so they never fire out of context on reconnect.
export const send = (event: string, data?: unknown) => {
  if (!socket.connected) return false;
  socket.emit(event, data);
  return true;
};

export const request = async (
  event: string,
  data?: unknown,
): Promise<
  | GameAck
  | { ok: false; error: { type: 'offline' | 'timeout'; message: string } }
> => {
  if (!socket.connected) {
    return { ok: false, error: { type: 'offline', message: 'offline' } };
  }
  try {
    return await socket.timeout(ACK_TIMEOUT).emitWithAck(event, data);
  } catch {
    return { ok: false, error: { type: 'timeout', message: 'timeout' } };
  }
};

export const newActionId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
