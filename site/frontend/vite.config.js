import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the site runs on port 5173 and passes /api to the backend on 8000.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8000' } },
});
