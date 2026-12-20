/** Pulls the room id out of the existing /game/:id invite path. */
export const roomIdFromInviteUrl = (raw: string) => {
  try {
    const url = new URL(raw);
    const match = url.pathname.match(/^\/game\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
};

const recentInvites = new Map<string, number>();
const DEDUPE_MS = 2500;

/** Drops a second delivery of the same tap, cold start plus resume included. */
export const claimInvite = (url: string) => {
  const now = Date.now();
  const previous = recentInvites.get(url);
  if (previous && now - previous < DEDUPE_MS) return false;
  recentInvites.set(url, now);
  return true;
};
