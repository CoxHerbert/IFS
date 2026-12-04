import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import path from "node:path";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": path.join(process.cwd(), "./src"),
      "@img": path.join(process.cwd(), "./src/static/images"),
    },
  },
  server: {
    host: "0.0.0.0",
    proxy: {
      "/api": {
        target: "https://api.baozenan.online",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, "/admin-api"),
      },
    },
  },
});
