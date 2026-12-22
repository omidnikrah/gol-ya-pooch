import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'toys.omid.golyapooch',
  appName: 'گل یا پوچ',
  webDir: '../../dist/apps/mobile',
  android: {
    // Production uses the HTTPS API. Turn this on only for a debug build that
    // must reach a local HTTP backend from the https://localhost WebView.
    allowMixedContent: true,
    backgroundColor: '#A63232',
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      launchShowDuration: 0,
      // Android 12 ignores the hide() fade argument and uses this instead.
      // A fade would ghost the wordmark over the matching WebView frame.
      launchFadeOutDuration: 0,
      backgroundColor: '#A63232',
      androidSplashResourceName: 'splash_launch',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: true,
    },
    Keyboard: {
      resize: 'none',
      resizeOnFullScreen: false,
    },
  },
};

export default config;
