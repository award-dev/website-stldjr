// Renders the logo reveal (vertical, 1080x1920) to MP4.  Usage: node render.mjs [out.mp4]   |   node render.mjs --stills 1.2,5,9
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

// split the highway clips (clips/*.mp4) into frames the page can step through
import { readdirSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
// the clips are not kept in git; fetch any that are missing from where OpenArt stores them
const sources = JSON.parse(await readFile(join(here, 'clips', 'sources.json'), 'utf8'));
for (const [name, url] of Object.entries(sources)) {
  const file = join(here, 'clips', `${name}.mp4`);
  if (!existsSync(file)) await writeFile(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
}
const manifest = {};
for (const f of readdirSync(join(here, 'clips')).filter(f => f.endsWith('.mp4'))) {
  const name = f.replace(/\.mp4$/, ''), dir = join(here, 'clips', name);
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(here, 'clips', f), '-q:v', '2', join(dir, '%04d.jpg')]);
  }
  const [rate] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', join(here, 'clips', f)]).toString().trim().split(',');
  const [n, d] = rate.split('/').map(Number);
  manifest[name] = { fps: n / (d || 1), frames: readdirSync(dir).length };
}
await writeFile(join(here, 'clips', 'manifest.json'), JSON.stringify(manifest) + '\n');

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
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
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
