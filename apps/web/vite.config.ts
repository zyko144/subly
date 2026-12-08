import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "Subly",
        short_name: "Subly",
        description: "Suivez vos abonnements et ne ratez plus aucun prélèvement",
        theme_color: "#0b0b12",
        background_color: "#0b0b12",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/v1/subscriptions") || url.pathname.startsWith("/api/v1/stats"),
            handler: "NetworkFirst",
            options: { cacheName: "api-data", networkTimeoutSeconds: 4 },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    // Same-origin in dev so httpOnly cookies just work.
    proxy: { "/api": "http://localhost:4000" },
  },
});
