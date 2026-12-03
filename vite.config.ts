import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Served from https://aslanvaida.github.io/pzonetrading-website/
  base: '/pzonetrading-website/',
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/…` → `src/…` (root-relative; mirrors the tsconfig `paths` entry)
    alias: [{ find: /^@\//, replacement: '/src/' }],
  },
});
