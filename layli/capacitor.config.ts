import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.layli.babysleep',
  appName: 'Layli',
  webDir: 'dist',
  // Layli native shell: bundled dist + remote API (layli-baby-sleep preview worker).
  // server.url is OFF by default — the app runs fully bundled/offline-capable.
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#0d1430',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0d1430',
    },
  },
};

export default config;
