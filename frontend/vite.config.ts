import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// При разработке запросы уходят в запущенный Docker.
const target = 'http://localhost:8080';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') } },
  server: { proxy: { '/api': target, '/media': target } },
  build: { chunkSizeWarningLimit: 1500 },
});
