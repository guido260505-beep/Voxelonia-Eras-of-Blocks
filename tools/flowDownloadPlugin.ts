import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import type { Plugin } from 'vite';

/**
 * Dev-only receiver for images generated in Google Flow.
 *
 * The Flow page (already signed in, in the built-in browser) reads an image it shows and
 * POSTs it here; the file is written to art/downloads/ inside the project. No browser
 * download dialog and no cookies leave the browser.
 *
 * Page side:
 *   const blob = await (await fetch(img.currentSrc)).blob();
 *   await fetch('http://localhost:3000/__flow-download?name=unit-villager-male.jpg',
 *     { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
 *
 * Safety: loopback clients only, Origin must be https://flow.google.com, images only,
 * a clean file name, max 25 MB, and existing files are never overwritten.
 */
const ROUTE = '/__flow-download';
const ALLOWED_ORIGIN = 'https://flow.google.com';
const MAX_BYTES = 25 * 1024 * 1024;
const NAME_RE = /^[a-z0-9][a-z0-9._-]{0,79}$/i;
const EXT_BY_TYPE: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const isLoopback = (addr: string | undefined) => addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';

function send(res: ServerResponse, status: number, body: object) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(body));
}

/** First free path: name.jpg, name-1.jpg, name-2.jpg… */
function freePath(dir: string, base: string, ext: string): string {
  let candidate = path.join(dir, base + ext);
  for (let i = 1; fs.existsSync(candidate); i++) candidate = path.join(dir, `${base}-${i}${ext}`);
  return candidate;
}

export function flowDownloadPlugin(projectRoot: string): Plugin {
  const outDir = path.join(projectRoot, 'art', 'downloads');
  return {
    name: 'flow-download-receiver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(ROUTE, (req: IncomingMessage, res: ServerResponse) => {
        if (!isLoopback(req.socket.remoteAddress)) return send(res, 403, { error: 'local requests only' });
        if (req.headers.origin !== ALLOWED_ORIGIN) return send(res, 403, { error: 'origin not allowed' });

        // CORS + Private Network Access: lets the https Flow page talk to localhost.
        res.setHeader('access-control-allow-origin', ALLOWED_ORIGIN);
        res.setHeader('access-control-allow-methods', 'POST');
        res.setHeader('access-control-allow-headers', 'content-type');
        res.setHeader('access-control-allow-private-network', 'true');
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          return res.end();
        }
        if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });

        const type = (req.headers['content-type'] ?? '').split(';')[0].trim();
        const ext = EXT_BY_TYPE[type];
        if (!ext) return send(res, 415, { error: `not an image: ${type}` });
        const name = new URL(req.url ?? '', 'http://localhost').searchParams.get('name') ?? '';
        if (!NAME_RE.test(name)) return send(res, 400, { error: 'bad file name' });
        const base = name.replace(/\.(jpe?g|png|webp)$/i, '');

        const chunks: Buffer[] = [];
        let size = 0;
        let aborted = false;
        req.on('data', (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            aborted = true;
            send(res, 413, { error: 'too large' });
            req.destroy();
            return;
          }
          chunks.push(c);
        });
        req.on('end', () => {
          if (aborted) return;
          fs.mkdirSync(outDir, { recursive: true });
          const file = freePath(outDir, base, ext);
          fs.writeFileSync(file, Buffer.concat(chunks));
          send(res, 200, { saved: path.relative(projectRoot, file).replace(/\\/g, '/'), bytes: size });
        });
      });
    },
  };
}
