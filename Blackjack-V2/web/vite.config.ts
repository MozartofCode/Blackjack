import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '');
  if (env.VERCEL && !(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)) {
    // Without these the site would quietly go live with no leaderboard.
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the Vercel project settings (see web/.env.example).');
  }
  // Link previews need a full address. On Vercel it's known automatically.
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  process.env.VITE_SITE_URL = (env.VITE_SITE_URL || (host ? `https://${host}` : '')).replace(/\/$/, '');

  return {
    plugins: [react(), tailwind()],
    server: { port: 5173 },
    build: { target: 'es2022', chunkSizeWarningLimit: 3500 },
  };
});
