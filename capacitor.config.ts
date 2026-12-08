import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rentingapps.admin',
  appName: 'RentingApps Admin',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
