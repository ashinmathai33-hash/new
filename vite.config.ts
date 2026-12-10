import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function precacheManifestPlugin(): Plugin {
  return {
    name: 'levelup-precache-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle)
        .filter(fileName => fileName.startsWith('assets/') && /\.(js|css|woff2?|svg|png)$/.test(fileName))
        .map(fileName => `/${fileName}`);

      this.emitFile({
        type: 'asset',
        fileName: 'precache-manifest.json',
        source: JSON.stringify({ version: Date.now(), assets }, null, 2)
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    precacheManifestPlugin(),
  ],
})
