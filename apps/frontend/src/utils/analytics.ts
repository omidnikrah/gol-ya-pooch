import { BOT_ID_PREFIX, PublicGameState } from '@gol-ya-pooch/shared';

type EventData = Record<string, string | number | boolean>;
type UmamiPayload = Record<string, unknown>;

interface Umami {
  track: (payload: (props: UmamiPayload) => UmamiPayload) => void;
}

const withUmami = (callback: (umami: Umami) => void) => {
  const run = () => {
    const { umami } = window as unknown as { umami?: Umami };
    if (umami) callback(umami);
  };

  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run, { once: true });
};

let currentUrl = '';

export const trackPageView = (path: string) => {
  const referrer = currentUrl;
  const url = path.startsWith('/game/') ? '/game' : path;
  currentUrl = url;

  withUmami((umami) =>
    umami.track((props) => ({
      ...props,
      url,
      ...(referrer && { referrer }),
    })),
  );
};

export const trackEvent = (name: string, data?: EventData) => {
  const url = currentUrl;
  withUmami((umami) => umami.track((props) => ({ ...props, url, name, data })));
};

export const isBotGame = (gameState: PublicGameState | null) =>
  !!gameState?.teams.teamB.members.some((member) =>
    member.id.startsWith(BOT_ID_PREFIX),
  );
