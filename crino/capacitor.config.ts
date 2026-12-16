import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.crino.match',
  appName: 'Crino',
  webDir: 'dist',
  // Crino native shell: bundled dist + remote API (https://crino.dpdns.org).
  // server.url is OFF by default — the app runs fully bundled/offline-capable.
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#2b0a12',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#2b0a12',
    },
  },
};

export default config;
