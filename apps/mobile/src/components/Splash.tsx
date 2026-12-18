import { useTranslation } from 'react-i18next';

import logo from '../assets/logo.svg?url';

export const Logo = ({ className }: { className?: string }) => (
  <img src={logo} alt="گل یا پوچ" className={className} draggable={false} />
);

/** Covers the first paint, then goes up like the shutter of a shop. */
export const Splash = () => {
  // Suspending here would show nothing at all while the texts load.
  const { t, ready } = useTranslation(undefined, { useSuspense: false });

  return (
    <div className="splash poster poster-red pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center gap-8">
      <Logo className="slam w-72 -rotate-3" />
      <p className="display stroke min-h-10 text-xl">
        {ready && t('mobile.splash')}
      </p>
    </div>
  );
};
