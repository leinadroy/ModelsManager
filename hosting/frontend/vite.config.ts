import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// `npm run build` writes the app into ../public_html/app/ (assets in ../public_html/assets/),
// next to the PHP API and the landing page, so public_html is the whole site to upload.
export default defineConfig({
  plugins: [svelte()],
  base: './', // works in the domain root or in a subfolder
  build: {
    outDir: '../public_html',
    emptyOutDir: false, // public_html also holds api/ — never wipe it
    assetsDir: 'assets',
    // The staff app lives at /app/; public_html/index.html is the landing page.
    rollupOptions: { input: 'app/index.html' },
  },
  server: {
    // `npm run dev`: the PHP API runs on php -S 127.0.0.1:8080 (see README).
    // Open http://localhost:5173/app/
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
})
