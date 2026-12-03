import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // `@/…` → `src/…` (root-relative; mirrors the tsconfig `paths` entry)
    alias: [{ find: /^@\//, replacement: '/src/' }],
  },
});
