# Logo reveal video

25-second, 1920x1080 brand video: the logo builds, drives off, and becomes our truck on a highway, then the four services and an end card.

- `anim.js` draws every frame from a time value. Open `index.html` through any local web server to watch it loop.
- `node render.mjs` writes `out/stl-logo-reveal.mp4` (needs Playwright with Chromium, and ffmpeg). `node render.mjs --stills 2,8,12` writes single frames.
- Tagline, slogan, phone, site address and the trust numbers are read from `config/business.json` at render time. Service names match `config/services.json`.
- The truck is cut out of the owner's own photos; the job photos come from `src/assets/jobs`. The sky, road and skyline are drawn graphics. There is no stock or AI imagery, and no music.
