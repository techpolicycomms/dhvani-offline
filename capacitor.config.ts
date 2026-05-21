import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "org.itu.dhvanioffline",
  appName: "Dhvani Offline",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
