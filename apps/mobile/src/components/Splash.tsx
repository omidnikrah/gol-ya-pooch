import { Capacitor } from '@capacitor/core';
import { useEffect, type Ref } from 'react';
import { useTranslation } from 'react-i18next';

import logo from '../assets/logo.svg?url';
import { hideNativeSplash } from '../native';
import { launchRouted } from './InviteLinks';

export const Logo = ({
  className,
  onLoad,
  imgRef,
}: {
  className?: string;
  onLoad?: () => void;
  imgRef?: Ref<HTMLImageElement>;
}) => (
  <img
    ref={imgRef}
    src={logo}
    alt="گل یا پوچ"
    className={className}
    draggable={false}
    onLoad={onLoad}
  />
);

/** Resolves with the first page once React has mounted one. */
const firstScreen = () =>
  new Promise<HTMLElement>((resolve) => {
    const root = document.getElementById('root') ?? document.body;
    const find = () => root.querySelector<HTMLElement>('main');
    const found = find();
    if (found) {
      resolve(found);
      return;
    }
    const observer = new MutationObserver(() => {
      const main = find();
      if (!main) return;
      observer.disconnect();
      resolve(main);
    });
    observer.observe(root, { childList: true, subtree: true });
  });

const waitFrames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => {
      if (left <= 0) {
        resolve();
        return;
      }
      requestAnimationFrame(() => step(left - 1));
    };
    step(count);
  });

/** The launch page is laid out, its pictures decoded and its lettering loaded. */
const whenFirstScreenPainted = async () => {
  // An invite opens on its table, not on the menu it passes through.
  await launchRouted;
  await waitFrames(1);
  const main = await firstScreen();
  await Promise.all([
    document.fonts.ready,
    ...Array.from(main.querySelectorAll('img'), (image) =>
      image.decode().catch(() => undefined),
    ),
  ]);
  await waitFrames(2);
};

/**
 * Covers the first paint in the browser, then goes up like the shutter of a
 * shop. On Android the native poster covers startup instead, and this only
 * tells it when the first screen is ready underneath.
 */
export const Splash = () => {
  // Suspending here would show nothing at all while the texts load.
  const { t, ready } = useTranslation(undefined, { useSuspense: false });
  const native = Capacitor.isNativePlatform();

  useEffect(() => {
    if (!native) return;
    let cancelled = false;
    void whenFirstScreenPainted().then(() => {
      if (!cancelled) void hideNativeSplash();
    });
    return () => {
      cancelled = true;
    };
  }, [native]);

  if (native) return null;

  return (
    <div className="splash poster poster-red pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-8">
      <Logo className="slam w-72 -rotate-3" />
      <p className="display stroke min-h-10 text-xl">
        {ready && t('mobile.splash')}
      </p>
    </div>
  );
};
