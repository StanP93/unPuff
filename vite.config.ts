import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules\/(react|react-dom|scheduler)\//,
            },
            { name: "database", test: /node_modules\/(dexie|zod)\// },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{html,js,css,woff2,svg,png}"] },
      manifest: {
        name: "unPuff — дневник кальянов",
        short_name: "unPuff",
        lang: "ru",
        theme_color: "#eeeaf9",
        background_color: "#f8f8fb",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
});
