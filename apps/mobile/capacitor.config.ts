import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'toys.omid.golyapooch',
  appName: 'گل یا پوچ',
  webDir: '../../dist/apps/mobile',
  android: {
    // A local backend is reached through `adb reverse` on localhost, which the
    // WebView allows without mixed content.
    allowMixedContent: false,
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
