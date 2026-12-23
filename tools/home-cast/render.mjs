// Renders the landing page's characters (apps/web/public/home/cast) from the studio's CC0 models.
//   node tools/home-cast/render.mjs <studio checkout> <frames folder> [cast id ...]
//   python3 tools/home-cast/encode.py <frames folder> apps/web/public/home/cast
// Needs the studio's node_modules (three) and Playwright with Chromium.
import { mkdirSync, readFile, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const [studioArg, out, ...only] = process.argv.slice(2);
if (!studioArg || !out) throw new Error('usage: render.mjs <studio> <frames folder> [cast id ...]');
const studio = resolve(studioArg);
const PAGE = fileURLToPath(new URL('./render.html', import.meta.url));

const MINI = 'kenney/mini-characters/models/gltf_format';
const CAST = {
  hero: { model: 'quaternius/ultimate-platformer-pack/hero', idle: 'Idle', greet: 'Wave' },
  panda: {
    model: 'quaternius/space-kit/astronauts',
    idle: 'Idle',
    greet: 'Wave',
    only: ['a-panda'],
  },
  skater: {
    model: 'kenney/mini-skate-2/models/gltf_format/character-skate-boy',
    idle: 'idle',
    greet: 'emote-yes',
    yaw: 0.3,
    repeat: 2,
  },
  frog: {
    model: 'quaternius/monsters/frog',
    clips: 'quaternius/monsters/clips-a',
    idle: 'Idle',
    greet: 'Wave',
  },
  neon: {
    model: 'quaternius/cyberpunk-kit/hero',
    idle: 'Idle_Neutral',
    greet: 'Wave',
    only: ['body'],
  },
  adventurer: {
    model: `${MINI}/character-male-g`,
    idle: 'idle',
    greet: 'emote-yes',
    yaw: 0.15,
    repeat: 2,
  },
  worker: {
    model: `${MINI}/character-worker`,
    idle: 'idle',
    greet: 'emote-yes',
    yaw: 0.25,
    repeat: 2,
  },
};

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const server = createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = path === '/' ? PAGE : join(studio, path);
  if (file !== PAGE && !file.startsWith(studio + sep)) return response.writeHead(403).end();
  readFile(file, (error, body) => {
    if (error) return response.writeHead(404).end();
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    response.writeHead(200, { 'content-type': type }).end(body);
  });
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const { chromium } = createRequire(join(studio, 'package.json'))('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 1000 } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.ready);
for (const [id, options] of Object.entries(CAST)) {
  if (only.length > 0 && !only.includes(id)) continue;
  const frames = await page.evaluate((o) => window.renderLoop(o), options);
  const folder = join(out, id);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  frames.forEach((frame, i) => {
    const name = `${String(i).padStart(3, '0')}.png`;
    writeFileSync(join(folder, name), Buffer.from(frame.split(',')[1], 'base64'));
  });
  console.log(`${id}: ${frames.length} frames`);
}
await browser.close();
server.close();
