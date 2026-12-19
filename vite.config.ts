import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite publicar la app en GitHub Pages sin importar el nombre del repo.
export default defineConfig({
  base: './',
  plugins: [react()],
});
