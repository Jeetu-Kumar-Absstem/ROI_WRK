import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_ASSET_BASE_PATH is read from process.env at build time.
// import.meta.env is NOT available in vite.config.ts — process.env must be used.
//
// Example WordPress asset build:
//   $env:VITE_ASSET_BASE_PATH="/wp-content/plugins/absstem-roi/assets/"
//   $env:VITE_APP_BASE_PATH="/calculators/"
//   npm run build
//
// VITE_BASE_PATH remains a compatibility fallback for older build commands.
const rawAssetBase = process.env.VITE_ASSET_BASE_PATH ?? process.env.VITE_BASE_PATH ?? '/';
// Ensure the base path is a non-empty string; fall back safely to '/'.
const assetBase = typeof rawAssetBase === 'string' && rawAssetBase.length > 0 ? rawAssetBase : '/';

// https://vitejs.dev/config/
export default defineConfig({
  base: assetBase,
  plugins: [
    react(),
  ],
  build: {
    manifest: true,
    // The plugin asset directory is the Vite base. Keep generated files at
    // that directory's root so BASE_URL also resolves public fonts/images.
    assetsDir: '',
  },
  optimizeDeps: {
    include: ['lucide-react'],
  },
});
