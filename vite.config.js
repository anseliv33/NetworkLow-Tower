import { defineConfig } from 'vite';

// base: './' genera rutas relativas en el build, así la carpeta dist/
// funciona servida desde cualquier subcarpeta o servidor estático.
export default defineConfig({
  base: './',
  server: { port: 5173, open: false },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
});
