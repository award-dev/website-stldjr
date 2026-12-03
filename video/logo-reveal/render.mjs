// Renders the logo reveal to MP4.  Usage: node render.mjs [out.mp4]   |   node render.mjs --stills 1.2,5,9
// Needs Playwright (with Chromium) and ffmpeg on the machine.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');

// keep the video's facts in step with the site's single source of truth
const b = JSON.parse(await readFile(join(here, '../../config/business.json'), 'utf8'));
await writeFile(join(here, 'facts.json'), JSON.stringify({
  name: b.name, tagline: b.tagline, slogan: b.slogan, phoneDisplay: b.phoneDisplay, siteUrl: b.siteUrl,
  trust: { foundedYear: b.trust.foundedYear, insuranceDetails: b.trust.insuranceDetails, completedJobs: b.trust.completedJobs },
}, null, 1) + '\n');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = join(here, path === '/' ? 'index.html' : path);
    if (!file.startsWith(here)) throw new Error('outside');
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(await readFile(file));
  } catch { res.writeHead(404).end(); }
}).listen(0);
const port = await new Promise(r => server.on('listening', () => r(server.address().port)));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1; });
await page.goto(`http://localhost:${port}/?render`);
await page.evaluate(() => window.STL.ready);
const { DURATION, FPS } = await page.evaluate(() => ({ DURATION: STL.DURATION, FPS: STL.FPS }));
const shot = async t => { await page.evaluate(t => STL.draw(t), t); return page.screenshot({ type: 'jpeg', quality: 96 }); };

const args = process.argv.slice(2);
await mkdir(join(here, 'out'), { recursive: true });
if (args[0] === '--stills') {
  for (const t of args[1].split(',').map(Number)) await writeFile(join(here, 'out', `still-${t.toFixed(2)}.jpg`), await shot(t));
} else {
  const out = args[0] || join(here, 'out', 'stl-logo-reveal.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-preset', 'slow', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(DURATION * FPS);
  for (let f = 0; f < total; f++) {
    if (!ff.stdin.write(await shot(f / FPS))) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 90 === 0) console.log(`frame ${f}/${total}`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('wrote', out);
}
await browser.close(); server.close();
