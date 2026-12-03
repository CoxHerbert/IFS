import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
export default defineConfig({
  plugins: [uni()],
  css: {
    preprocessorOptions: {
      scss: { quietDeps: true, silenceDeprecations: ['legacy-js-api', 'global-builtin', 'import'] },
      sass: { quietDeps: true, silenceDeprecations: ['legacy-js-api', 'global-builtin', 'import'] }
    }
  },
  server: { host: '0.0.0.0', proxy: { '/api': { target: 'https://api.baozenan.online', changeOrigin: true, rewrite: path => path.replace(/^\/api/, '/admin-api') } } }
})
