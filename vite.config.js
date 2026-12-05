import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handle } from './server/handler.js';

// Serves /api/ai during `npm run dev` and `npm run preview`, just like Vercel does in production.
function localAi(env) {
  const serve = (req, res) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 6e6) req.destroy(); else chunks.push(c); });
    req.on('end', async () => {
      const out = await handle({ method: req.method, headers: req.headers, body: Buffer.concat(chunks).toString() }, env, { dev: true });
      res.statusCode = out.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(out.json));
    });
  };
  // The hooks must return nothing: Vite treats a returned function as a "run later" hook.
  const mount = (server) => { server.middlewares.use('/api/ai', serve); };
  return { name: 'local-ai', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localAi(loadEnv(mode, process.cwd(), ''))],
  build: {
    rollupOptions: { output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'] } } },
    chunkSizeWarningLimit: 800,
  },
}));
