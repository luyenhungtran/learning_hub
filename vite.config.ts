import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { localBackendPlugin } from './server/local-backend';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, rootDir, '');
  const backend = (env.VITE_BACKEND || 'local').toLowerCase();
  const isLocal = backend !== 'supabase';

  return {
    plugins: [
      react(),
      ...(isLocal
        ? [
            localBackendPlugin({
              root: rootDir,
              dataDir: path.resolve(rootDir, env.LOCAL_DB_DIR || '.localdb'),
              demoUserId: env.LOCAL_DEMO_USER_ID || '00000000-0000-4000-8000-000000000001',
              demoEmail: env.LOCAL_DEMO_EMAIL || 'learner@local.dev',
              demoPassword: env.LOCAL_DEMO_PASSWORD || 'learnhub',
              autoSeed: env.LOCAL_AUTO_SEED !== 'false',
            }),
          ]
        : []),
    ],
    resolve: {
      alias: { '@': path.resolve(rootDir, 'src') },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      allowedHosts: true,
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1400,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            markdown: ['react-markdown', 'remark-gfm', 'remark-math', 'remark-directive', 'rehype-katex', 'rehype-highlight'],
            katex: ['katex'],
          },
        },
      },
    },
  };
});
