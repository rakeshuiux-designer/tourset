import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android app for customers.
 * The app loads the deployed customer site. Update MOBILE_APP_URL (or the
 * fallback below) after deploying, then run: npx cap sync android
 */
const config: CapacitorConfig = {
  appId: "com.tourismapp.customer",
  appName: "Travel App",
  webDir: "mobile/www",
  server: {
    url: process.env.MOBILE_APP_URL ?? "https://tourset-dun.vercel.app",
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
