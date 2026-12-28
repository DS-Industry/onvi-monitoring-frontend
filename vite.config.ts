import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';
import viteImagemin from 'vite-plugin-imagemin';
import viteCompression from 'vite-plugin-compression';
import babel from 'vite-plugin-babel';
import { cspPlugin } from './csp';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    base: '/',
    build: {
      outDir: 'dist',
    },
    plugins: [
      react(),
      babel({
        babelConfig: {
          plugins: [
            [
              'import',
              {
                libraryName: 'antd',
                libraryDirectory: 'es',
                style: true,
              },
              'antd',
            ],
            [
              'import',
              {
                libraryName: '@ant-design/icons',
                libraryDirectory: 'es/icons',
                camel2DashComponentName: false,
              },
              'ant-design-icons',
            ],
          ],
        },
      }),
      svgr(),
      cspPlugin(env),
      viteImagemin({
        gifsicle: { optimizationLevel: 7, interlaced: false },
        optipng: { optimizationLevel: 7 },
        mozjpeg: { quality: 75 },
        pngquant: { quality: [0.65, 0.8], speed: 4 },
        svgo: {
          plugins: [
            { name: 'removeViewBox', active: false },
            { name: 'removeEmptyAttrs', active: false },
          ],
        },
      }),
      viteCompression({ algorithm: 'gzip' }),
    ],
    server: {
      // Browser talks to Vite; Vite forwards to staging, or to the API set in
      // ONVI_API_PROXY_TARGET. Direct calls from localhost are blocked by the
      // API's CORS policy.
      proxy: {
        '/onvi-api': {
          target: process.env.ONVI_API_PROXY_TARGET || 'https://st.api.onvione.ru',
          changeOrigin: true,
          secure: !process.env.ONVI_API_PROXY_TARGET,
          rewrite: (requestPath) => requestPath.replace(/^\/onvi-api/, ''),
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              const cookies = proxyRes.headers['set-cookie'];
              if (!cookies) return;
              proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
                cookie
                  .replace(/;\s*secure/gi, '')
                  .replace(/;\s*domain=[^;]*/gi, '')
                  .replace(/;\s*samesite=none/gi, '; SameSite=Lax')
              );
            });
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@ui': path.resolve(__dirname, 'src/components/ui'),
        '@icons': path.resolve(__dirname, 'src/assets/icons'),
        '@routes': path.resolve(__dirname, 'src/routes'),
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: true,
      globals: true,
    },
  };
});
