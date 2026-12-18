import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'local-api-book-slot',
        apply: 'serve',
        configureServer(server) {
          const attachJsonHandler = (route: string, loader: () => Promise<{ default: (req: any, res: any) => Promise<void> }>) => {
            server.middlewares.use(route, async (req, res, next) => {
              if (req.method !== 'POST') return next();
              Object.assign(process.env, env);
              const chunks: Buffer[] = [];
              req.on('data', (c: Buffer) => chunks.push(c));
              req.on('end', async () => {
                try {
                  const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
                  const { default: handler } = await loader();
                  await handler(
                    { method: 'POST', headers: req.headers, body },
                    {
                      setHeader: (name: string, val: string) => res.setHeader(name, val),
                      status: (code: number) => ({
                        json: (data: unknown) => {
                          res.statusCode = code;
                          res.setHeader('Content-Type', 'application/json');
                          res.end(JSON.stringify(data));
                        },
                      }),
                    }
                  );
                } catch (err) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Local API error' }));
                }
              });
            });
          };
          attachJsonHandler('/api/book-slot', () => import('./api/book-slot.ts'));
          attachJsonHandler('/api/booking-pass', () => import('./api/booking-pass.ts'));
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
