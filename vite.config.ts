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
    port: 5173,
    strictPort: true,
  },
});
