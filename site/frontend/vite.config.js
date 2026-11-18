import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the site runs on port 5173 and passes /api to the backend on 8000.
// Pages are built with src/jsx, which adds the Arabic translation (see src/i18n.js).
export default defineConfig({
  plugins: [react({ jsxImportSource: 'taskmasr-jsx' })],
  resolve: { alias: { 'taskmasr-jsx': fileURLToPath(new URL('./src/jsx', import.meta.url)) } },
  server: { proxy: { '/api': 'http://localhost:8000' } },
});
