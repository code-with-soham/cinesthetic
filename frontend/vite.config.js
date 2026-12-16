import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, '');
  const apiTarget = env.VITE_PROXY_TARGET || env.VITE_API_BASE_URL || 'http://localhost:5000';

  // Before a Render API is connected, publish only the public catalogue on Vercel.
  // Local development and the same-origin nginx deployment keep using /api.
  const sessionProxy = mode === 'development' || (process.env.VERCEL === '1' &&
    env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') === 'https://cinesthetic-api.onrender.com');
  const preview = process.env.VERCEL === '1' && !env.VITE_API_BASE_URL?.trim();
  return {
    define: {
      'import.meta.env.CATALOG_PREVIEW': JSON.stringify(preview),
      // Vercel rewrites and the local Vite proxy keep the session cookie first-party.
      'import.meta.env.SESSION_PROXY': JSON.stringify(sessionProxy),
    },
    plugins: [react(), preview && {
      name: 'public-catalogue',
      apply: 'build',
      generateBundle() {
        const source = readFileSync(path.resolve(__dirname, '../backend/src/seed/india.json'), 'utf8');
        this.emitFile({ type: 'asset', fileName: 'catalog/preview.json', source });
      },
    }],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            'qr-vendor': ['qrcode'],
            'react-vendor': ['react', 'react-dom'],
            'motion-vendor': ['motion'],
            'icons-vendor': ['lucide-react'],
          },
        },
      },
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          configure(proxy) {
            proxy.on('error', (err, _req, res) => {
              if (!res || res.headersSent || typeof res.writeHead !== 'function') {
                return;
              }
              res.writeHead(503, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({
                  success: false,
                  code: 'BACKEND_UNAVAILABLE',
                  message: `Backend API server is unreachable (${err?.code || 'connection error'}). Ensure the backend server is running.`,
                })
              );
            });
          },
        },
      },
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
