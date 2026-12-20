import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'toys.omid.golyapooch',
  appName: 'گل یا پوچ',
  webDir: '../../dist/apps/mobile',
  android: {
    // Production uses the HTTPS API. Turn this on only for a debug build that
    // must reach a local HTTP backend from the https://localhost WebView.
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
