import type { CapacitorConfig } from '@capacitor/cli';
// Proposed appId — must match the IDs registered in App Store Connect and
// Google Play Console; change BEFORE first upload if Islam prefers another.
const config: CapacitorConfig = {
  appId: 'com.islamturky.sfraa',
  appName: 'سفرة',
  webDir: 'www',
  server: {
    // The Next.js app (SSR + API routes + Supabase) runs on Vercel; the
    // native shell loads it and adds native plugins (share, camera,
    // local notifications, offline preferences, splash, status bar).
    url: 'https://sfraa-full-islamturky.vercel.app',
    cleartext: false,
  },
  plugins: {
    SplashScreen: { launchShowDuration: 1200, backgroundColor: '#6d28d9' },
  },
};
export default config;
