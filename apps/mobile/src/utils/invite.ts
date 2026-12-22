export const INVITE_HOST = 'gol-ya-pooch.apps.omid.toys';
export const INVITE_ORIGIN = `https://${INVITE_HOST}`;

// Inside a packaged app the address bar is not a link anyone else can open.
export const inviteOrigin = () =>
  import.meta.env.VITE_SHARE_URL || window.location.origin;

export const inviteUrl = (code: string) => `${inviteOrigin()}/game/${code}`;

export { claimInvite, roomIdFromInviteUrl } from './inviteLink';
