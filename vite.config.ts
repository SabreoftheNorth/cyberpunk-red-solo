import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

import { sourceAliases } from './build.config.ts';

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: sourceAliases,
  },

  server: {
    host: '127.0.0.1',
    // Retain Vite's default exclusions and keep private local material
    // outside the dev server's file-serving surface.
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        '**/.local-data/**',
        '**/references/**',
        '**/backups/**',
      ],
    },
    port: 5173,
    strictPort: true,
  },
});
