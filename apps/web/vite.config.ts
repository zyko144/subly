import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Custom service worker (src/sw.ts) so it can receive push notifications.
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "Subly",
        short_name: "Subly",
        description: "Suivez vos abonnements et ne ratez plus aucun prélèvement",
        theme_color: "#04070f",
        background_color: "#04070f",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      },
      devOptions: { enabled: true, type: "module" },
    }),
  ],
  server: {
    port: 5173,
    // Same-origin in dev so httpOnly cookies just work.
    proxy: { "/api": "http://localhost:4000" },
  },
});
