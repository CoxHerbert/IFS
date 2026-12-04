import path from 'node:path'
import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

const apiProxy = {
  target: 'https://api.baozenan.online',
  changeOrigin: true,
  rewrite: (requestPath: string) => requestPath.replace(/^\/api/, '/admin-api'),
}

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      '@': path.join(process.cwd(), './src'),
      '@img': path.join(process.cwd(), './src/static/images'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: { quietDeps: true, silenceDeprecations: ['legacy-js-api', 'global-builtin', 'import'] },
      sass: { quietDeps: true, silenceDeprecations: ['legacy-js-api', 'global-builtin', 'import'] },
    },
  },
  server: {
    host: '0.0.0.0',
    proxy: {
      '/api': apiProxy,
    },
  },
})
