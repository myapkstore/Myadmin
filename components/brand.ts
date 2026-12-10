export type Brand = { name: string; tagline: string; logo: string };

// Change the app names here (and appName in capacitor*.config.ts) if you want different spelling.
export const ADMIN_BRAND: Brand = { name: 'DJM Services', tagline: 'Owner workspace', logo: '/logo-admin.png' };
export const SHARE_BRAND: Brand = { name: 'ShareLedger', tagline: 'Shareholder Management', logo: '/logo-shareholder.png' };

// Public GitHub repository whose Releases hold the APK files (shown on the APK Files page).
export const APK_REPO = 'myapkstore/Myadmin';
