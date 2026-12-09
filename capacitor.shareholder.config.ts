import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rentingapps.shareholder',
  appName: 'ShareLedger',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
