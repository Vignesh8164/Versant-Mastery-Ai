import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor configuration for the Android wrapper.
 *
 * This Next.js app uses server-side rendering, API routes, Prisma and SQLite,
 * so it is NOT a static export. The Android app therefore loads the running
 * Next.js server via `server.url`. Set CAP_SERVER_URL before `npm run android:sync`:
 *
 *   • Emulator → host machine:  http://10.0.2.2:3000
 *   • Physical device on LAN:   http://<your-PC-LAN-IP>:3000
 *   • Hosted deployment:        https://your-domain
 *
 * When CAP_SERVER_URL is unset, the app loads the local shell in `www/`
 * (a loading/instructions screen).
 */
const serverUrl = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "com.versant.mastery",
  appName: "Versant Mastery AI",
  webDir: "www",
  android: {
    allowMixedContent: true,
  },
  server: {
    androidScheme: "https",
    ...(serverUrl
      ? {
          url: serverUrl,
          // Allow http:// for local dev servers (emulator / LAN).
          cleartext: serverUrl.startsWith("http://"),
        }
      : {}),
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#0b1120",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#6366f1",
    },
  },
};

export default config;
