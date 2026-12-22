import { isIP } from 'net';

const strip = (ip: string) => ip.trim().replace(/^::ffff:/, '');

// X-Forwarded-For is only believed from a trusted proxy, and then only its
// first untrusted hop from the right, so a client cannot pick its own bucket.
export const resolveClientIp = (
  remoteAddress: string | undefined,
  forwardedFor: string | string[] | undefined,
  trustedProxies: Set<string>,
): string => {
  const remote = strip(remoteAddress ?? '');
  if (!trustedProxies.has(remote) || !forwardedFor) return remote || 'unknown';

  const hops = (
    Array.isArray(forwardedFor) ? forwardedFor.join(',') : forwardedFor
  )
    .split(',')
    .map(strip)
    .filter(Boolean);

  for (let i = hops.length - 1; i >= 0; i--) {
    if (!isIP(hops[i])) return remote;
    if (!trustedProxies.has(hops[i])) return hops[i];
  }
  return hops[0] ?? remote;
};
