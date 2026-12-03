import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
export default defineConfig({
  plugins: [vue()],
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
