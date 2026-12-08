import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rentingapps.shareholder',
  appName: 'RentingApps Shareholder',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
