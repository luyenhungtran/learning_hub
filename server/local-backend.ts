import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Plugin, ViteDevServer } from 'vite';
import { SqlEngine, type SqlEngineOptions } from './sql-engine';
import { createDirectExecutor } from './direct-executor';
import { LocalAuth } from './local-auth';

/**
 * Vite plugin exposing the offline development backend under /__localdb.
 *
 * Dev-only (`apply: 'serve'`). A production build talks to Supabase directly
 * and contains none of this code.
 */

export interface LocalBackendOptions {
  root: string;
  dataDir: string;
  demoUserId: string;
  demoEmail: string;
  demoPassword: string;
  autoSeed: boolean;
}

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 12 * 1024 * 1024) throw new Error('Payload too large (max 12 MB)');
    chunks.push(chunk as Buffer);
  }
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
}

function bearer(req: IncomingMessage): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7);
}

export function localBackendPlugin(options: LocalBackendOptions): Plugin {
  let engine: SqlEngine | null = null;
  let auth: LocalAuth | null = null;
  let seedState: 'idle' | 'running' | 'done' | 'failed' = 'idle';
  let seedMessage = '';

  // PGlite needs an empty/valid PGDATA directory, while LocalAuth writes its
  // session secret next to it — keep the database files in a subdirectory.
  const engineOptions: SqlEngineOptions = {
    dataDir: path.join(options.dataDir, 'pgdata'),
    migrationsDir: path.resolve(options.root, 'supabase/migrations'),
    shimPath: path.resolve(options.root, 'server/pg-shim.sql'),
    demoUserId: options.demoUserId,
    demoUserEmail: options.demoEmail,
    logger: (message) => console.log(`[learnhub:db] ${message}`),
  };

  async function runSeed(server: ViteDevServer, force: boolean): Promise<void> {
    if (!engine) throw new Error('Database engine not ready');
    seedState = 'running';
    try {
      // Load application modules through Vite's SSR runner so the seed uses
      // the exact same repositories as the browser (single source of truth).
      const dbModule = (await server.ssrLoadModule('/src/lib/db/index.ts')) as {
        setDbClient: (client: unknown) => void;
        createDbClient: (executor: unknown) => unknown;
      };
      dbModule.setDbClient(
        dbModule.createDbClient(createDirectExecutor(engine, options.demoUserId)),
      );
      const seedModule = (await server.ssrLoadModule('/src/features/seed/index.ts')) as {
        seedWorkspace: (opts?: { force?: boolean }) => Promise<{ seeded: boolean; message: string }>;
      };
      const result = await seedModule.seedWorkspace({ force });
      seedState = 'done';
      seedMessage = result.message;
      console.log(`[learnhub:seed] ${result.message}`);
    } catch (error) {
      seedState = 'failed';
      seedMessage = error instanceof Error ? error.message : String(error);
      console.error('[learnhub:seed] failed:', error);
    }
  }

  return {
    name: 'learnhub-local-backend',
    apply: 'serve',
    async configureServer(server) {
      try {
        auth = new LocalAuth(
          options.dataDir,
          options.demoUserId,
          options.demoEmail,
          options.demoPassword,
        );
        engine = await SqlEngine.create(engineOptions);
      } catch (error) {
        console.error('[learnhub:db] engine startup failed:', error);
        throw error instanceof Error ? error : new Error(String(error));
      }
      console.log(
        `[learnhub:db] PostgreSQL 16 (PGlite) ready at ${options.dataDir} · RLS enforced · login ${options.demoEmail}`,
      );

      if (options.autoSeed) {
        // Fire and forget: the HTTP API is usable immediately.
        void runSeed(server, false);
      }

      server.middlewares.use('/__localdb', (req, res, next) => {
        const url = (req.url ?? '/').split('?')[0];
        const handle = async (): Promise<void> => {
          if (!engine || !auth) {
            sendJson(res, 503, { error: { message: 'Local database is still starting.' } });
            return;
          }

          if (url === '/status' && req.method === 'GET') {
            sendJson(res, 200, {
              mode: 'local',
              engine: 'PostgreSQL 16 (PGlite)',
              seedState,
              seedMessage,
              demoEmail: auth.demoEmail,
            });
            return;
          }

          if (url === '/auth/login' && req.method === 'POST') {
            const body = await readBody(req);
            const session = auth.signIn(String(body.email ?? ''), String(body.password ?? ''));
            if (!session) {
              sendJson(res, 401, { error: { message: 'Email hoặc mật khẩu không đúng.' } });
              return;
            }
            sendJson(res, 200, { data: session, error: null });
            return;
          }

          if (url === '/auth/session' && req.method === 'GET') {
            const user = auth.verify(bearer(req));
            sendJson(res, 200, { data: user ? { user } : null, error: null });
            return;
          }

          if (url.startsWith('/uploads/') && req.method === 'GET') {
            const relative = decodeURIComponent(url.slice('/uploads/'.length));
            const filePath = path.resolve(options.dataDir, 'uploads', relative);
            const uploadsRoot = path.resolve(options.dataDir, 'uploads');
            if (!filePath.startsWith(uploadsRoot) || !existsSync(filePath)) {
              sendJson(res, 404, { error: { message: 'File not found' } });
              return;
            }
            const data = await readFile(filePath);
            res.statusCode = 200;
            res.setHeader('Content-Type', MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream');
            res.setHeader('Cache-Control', 'public, max-age=31539000, immutable');
            res.end(data);
            return;
          }

          // Everything below requires a valid session.
          const user = auth.verify(bearer(req));
          if (!user) {
            sendJson(res, 401, { error: { message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' } });
            return;
          }

          if (url === '/query' && req.method === 'POST') {
            const descriptor = await readBody(req);
            const result = await engine.query(
              descriptor as unknown as Parameters<SqlEngine['query']>[0],
              user.id,
            );
            sendJson(res, 200, result);
            return;
          }

          if (url === '/rpc' && req.method === 'POST') {
            const body = await readBody(req);
            const result = await engine.rpc(
              String(body.fn),
              (body.args ?? {}) as Record<string, unknown>,
              user.id,
            );
            sendJson(res, 200, result);
            return;
          }

          if (url === '/storage' && req.method === 'POST') {
            const body = await readBody(req);
            const originalName = String(body.filename ?? 'upload.png');
            const ext = path.extname(originalName).toLowerCase();
            if (!MIME[ext]) {
              sendJson(res, 400, { error: { message: 'Định dạng ảnh không được hỗ trợ.' } });
              return;
            }
            const key = `${user.id}/${randomUUID()}${ext}`;
            const target = path.resolve(options.dataDir, 'uploads', key);
            await mkdir(path.dirname(target), { recursive: true });
            await writeFile(target, Buffer.from(String(body.base64 ?? ''), 'base64'));
            sendJson(res, 200, {
              data: { path: key, url: `/__localdb/uploads/${key}` },
              error: null,
            });
            return;
          }

          if (url === '/admin/reseed' && req.method === 'POST') {
            await runSeed(server, true);
            sendJson(res, 200, { data: { seedState, seedMessage }, error: null });
            return;
          }

          if (url === '/admin/reset' && req.method === 'POST') {
            await engine.reset(engineOptions);
            await runSeed(server, true);
            sendJson(res, 200, { data: { seedState, seedMessage }, error: null });
            return;
          }

          sendJson(res, 404, { error: { message: `Unknown local backend route: ${url}` } });
        };

        handle().catch((error: unknown) => {
          console.error('[learnhub:db] request failed', error);
          sendJson(res, 500, {
            error: { message: error instanceof Error ? error.message : 'Local backend error' },
          });
        });
        void next;
      });
    },
  };
}
